// Recorded GNM performance, retargeted to Claudia with the studio face evaluator.
const std = @import("std");
const camera = @import("camera.zig");
const types = @import("types.zig");
const deform = @import("deform.zig");
const Affine = camera.Affine;
const Vec = camera.Vec;
const Reader = @import("root").Reader;
const Allocator = std.mem.Allocator;

const count = 240;
const rank = 36;
const Joint = extern struct { q: [4]f32, position: [3]f32 };
const Key = extern struct {
    joints: [4]Joint, // chest, neck_01, neck_02, head
    eyes: [2][2]f32,
    blink: [2]f32,
    up: [2]f32,
    hair: [2]f32,
    modes: [rank]f32,
};
const Binding = extern struct { vertex: u32, weights: [3]f32 };

fn biteWeight(pose: *const deform.Pose) f32 {
    const roll = @min(pose.weights[@backingInt(types.Channel.lip_suck_lb)], pose.weights[@backingInt(types.Channel.lip_suck_rb)]);
    return std.math.clamp((roll - 1) / 0.67, 0, 1);
}

fn stretchWeight(pose: *const deform.Pose, closed: f32) f32 {
    // When the closed lips stretch laterally, the dry lip rolls outward.
    const stretch = (pose.weights[@backingInt(types.Channel.lip_stretcher_r)] + pose.weights[@backingInt(types.Channel.lip_stretcher_l)]) * 0.5;
    const t = std.math.clamp((stretch - 0.16) / 0.46, 0, 1);
    return t * t * (3 - 2 * t) * std.math.clamp(closed / 0.55, 0, 1);
}

fn oval(x: f32, y: f32, w: f32, h: f32) f32 {
    return @exp(-(x * x / (w * w) + y * y / (h * h)));
}

fn mix(a: f32, b: f32, t: f32) f32 {
    return a + t * (b - a);
}

// The offline bake prepares all four coefficients for every parameter.
// Playback only evaluates the requested time, even on a seek.
fn sample(comptime T: type, keys: []align(1) const [4]T, frame: f32) T {
    const f = std.math.clamp(frame, 0, @as(f32, @floatFromInt(keys.len - 1)));
    const i: usize = @intFromFloat(f);
    const t = f - @floor(f);
    if (t == 0) return keys[i][0];
    const Values = [@sizeOf(T) / @sizeOf(f32)]f32;
    const c = std.mem.bytesToValue([4]Values, std.mem.asBytes(&keys[i]));
    var result: Values = undefined;
    for (&result, 0..) |*x, k| x.* = c[0][k] + t * (c[1][k] + t * (c[2][k] + t * c[3][k]));
    return std.mem.bytesToValue(T, std.mem.asBytes(&result));
}

// The recorded quaternions share a hemisphere. Renormalize after sampling.
fn joint(key: Joint, pivot: Vec) Affine {
    const Q = @Vector(4, f32);
    const v: Q = key.q;
    const q = v / @as(Q, @splat(@sqrt(@reduce(.Add, v * v))));
    const x, const y, const z, const w = .{ q[0], q[1], q[2], q[3] };
    const rot = Affine{
        .x = .{ 1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w) },
        .y = .{ 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w) },
        .z = .{ 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y) },
    };
    return rot.carrying(pivot, key.position);
}

// Interpolate the joint centre and re-orthogonalize the axes. This keeps
// the skull rigid as the final lean eases back into the live motion.
fn transition(a: Affine, b: Affine, pivot: Vec, t: f32) Affine {
    const z = camera.normalize(a.z + camera.scale(b.z - a.z, t));
    const x = camera.normalize(camera.cross(a.y + camera.scale(b.y - a.y, t), z));
    const start = a.apply(pivot);
    return (Affine{ .x = x, .y = camera.cross(z, x), .z = z }).carrying(pivot, start + camera.scale(b.apply(pivot) - start, t));
}

// Secondary skinning in ribcage space. The face collar and the body have
// different UVs but use the same arm pivots and motion at their shared edge.
const ArmKey = [2][4]f32;
const Q4 = @Vector(4, f32);

fn blendArms(a: ArmKey, b: ArmKey, t: f32) ArmKey {
    var out: ArmKey = undefined;
    for (&out, a, b) |*v, start, end| {
        const q = @as(Q4, start) + (@as(Q4, end) - @as(Q4, start)) * @as(Q4, @splat(t));
        v.* = q / @as(Q4, @splat(@sqrt(@reduce(.Add, q * q))));
    }
    return out;
}

const LiveBase = struct {
    bones: [4]Affine,
    arms: ArmKey,
    mouth: [5]f32 = @splat(0),
    tracked: bool = false,
    compression: f32 = 0,
    lip_release: f32 = 0,
    corners: [4]f32 = @splat(0),
    elevation: [2]f32 = .{ 0, 0 },
};

const IdleKey = extern struct { delta: Joint, arms: ArmKey };

const BakedMotion = struct {
    const Clavicle = struct { vertex: u32, side: u1, weight: f32 };
    const Link = struct {
        vertex: u32,
        side: u1,
        lever: Vec,
        normal: Vec,
        shape: [4]Vec,
    };
    recorded: []align(1) const [4]Key,
    idle: []align(1) const [4]IdleKey,
    arms: []align(1) const [4]ArmKey,
    links: []const Link,
    collar: []const Clavicle,

    fn fade(x: f32) f32 {
        const a = std.math.clamp(x, 0, 1);
        return a * a * (3 - 2 * a);
    }

    fn init(gpa: Allocator, parts: []const types.Part) !BakedMotion {
        var reader = Reader{ .data = @embedFile("arms.bin") };
        if (!std.mem.eql(u8, reader.take(u8, 4), "ARM3") or reader.word() != count) return error.InvalidShoulders;
        const split = parts[0].vertices.len;
        if (reader.word() != split or reader.word() != parts[1].vertices.len) return error.WrongTakeTopology;
        const size = reader.word();
        const pivots = reader.take([3]f32, 2)[0..2].*;
        const motion = reader.take([4]Key, count);
        const arms = reader.take([4]ArmKey, count);
        const idle = reader.take([4]IdleKey, 181);
        const Record = extern struct { vertex: u32, weight: f32, shape: [4][3]f32 };
        const links = try gpa.alloc(Link, size);
        for (links, reader.take(Record, size)) |*link, record| {
            const id = record.vertex;
            if (id >= split + parts[1].vertices.len) return error.InvalidBinding;
            const rest = if (id < split) parts[0].vertices[id] else parts[1].vertices[id - split];
            const side: u1 = @intFromBool(rest.pos[0] < 0);
            link.* = .{
                .vertex = id,
                .side = side,
                .lever = camera.scale(@as(Vec, rest.pos) - @as(Vec, pivots[side]), record.weight),
                .normal = camera.scale(rest.normal, record.weight),
                .shape = undefined,
            };
            for (&link.shape, record.shape) |*offset, value| offset.* = value;
        }
        if (reader.data.len != 0) return error.TrailingTakeData;
        var collar: std.ArrayList(Clavicle) = .empty;
        var offset: u32 = 0;
        for (parts) |part| {
            defer offset += @intCast(part.vertices.len);
            if (part.material != .skin and part.material != .shirt) continue;
            for (part.vertices, 0..) |v, j| {
                const x = @abs(v.pos[0]);
                const y = v.pos[1];
                const w = fade((x - 37) / 74) * fade((-y - 108) / 39) * fade((y + 343) / 126);
                if (w > 0) try collar.append(gpa, .{ .vertex = offset + @as(u32, @intCast(j)), .side = @intFromBool(v.pos[0] < 0), .weight = w });
            }
        }
        return .{ .collar = collar.items, .recorded = motion, .arms = arms, .idle = idle, .links = links };
    }

    // The collar, exposed skin and shirt share the clavicle weights. Apply
    // these turns after the humerus in chest space so each arm rides up
    // with its shoulder without displacing the base of the neck.
    fn raiseShoulders(self: BakedMotion, chest: Affine, angles: [2]f32, amount: f32, vertices: []types.Vertex) void {
        if (amount <= 0 or (angles[0] == 0 and angles[1] == 0)) return;
        var turns: [2]Affine = undefined;
        for (&turns, angles, 0..) |*turn, a, i| {
            const pivot = Vec{ if (i == 0) 16 else -16, -162, -65 };
            turn.* = Affine.euler(0, 0, a * amount).carrying(pivot, pivot);
        }
        for (self.collar) |link| {
            const v = &vertices[link.vertex];
            const turn = turns[link.side];
            const p = chest.unrotate(@as(Vec, v.pos) - chest.t);
            const n = chest.unrotate(v.normal);
            v.pos = @as(Vec, v.pos) + chest.rotate(camera.scale(turn.apply(p) - p, link.weight));
            v.normal = camera.normalize(@as(Vec, v.normal) + chest.rotate(camera.scale(turn.rotate(n) - n, link.weight)));
        }
    }

    fn apply(self: BakedMotion, chest: Affine, key: ArmKey, vertices: []types.Vertex) void {
        var turns: [2]Affine = undefined;
        var basis: [2][4]f32 = undefined;
        for (key, 0..) |unit, i| {
            turns[i] = joint(.{ .q = unit, .position = @splat(0) }, @splat(0));
            basis[i] = .{ unit[0], unit[1], unit[2], unit[0] * unit[0] };
        }
        // The deformer already applied the full chest transform. Replace
        // just the arm's share with its joint rotation plus deltoid shapes.
        for (self.links) |*link| {
            const v = &vertices[link.vertex];
            const turn = turns[link.side];
            var delta = turn.rotate(link.lever) - link.lever;
            inline for (0..4) |j| delta += camera.scale(link.shape[j], basis[link.side][j]);
            v.pos = @as(Vec, v.pos) + chest.rotate(delta);
            v.normal = @as(Vec, v.normal) + chest.rotate(turn.rotate(link.normal) - link.normal);
        }
    }
};

// Reserve four private channels after the recorded modes and mouth poses.
// Upper and lower folds follow the skin UVs, clear of the lash roots and tear film.
const fold_start = rank + 9;
const FoldDriver = struct {
    lift: [2]f32 = @splat(0),
    cheek: [2][rank]f32 = @splat(@splat(0)),

    fn smooth(t: f32) f32 {
        const a = std.math.clamp(t, 0, 1);
        return a * a * (3 - 2 * a);
    }

    fn init(temp: Allocator, skin: types.Part, shapes: *std.ArrayList(types.Morph)) !FoldDriver {
        var driver = FoldDriver{};
        for (0..2) |side| {
            const upper = try temp.alloc([3]f32, skin.vertices.len);
            const lower = try temp.alloc([3]f32, skin.vertices.len);
            @memset(upper, @splat(0));
            @memset(lower, @splat(0));
            // The two folds project differently on the reference. Offsets in mm,
            // ordered screen left to right, with masks on the 2048 skin atlas.
            const scale: f32 = if (side == 0) -2048 else 2048;
            const drop: f32 = if (side == 0) 0.98 else 1.27;
            const depth: f32 = if (side == 0) 2.56 else 1.68;
            var samples: f32 = 0;
            for (skin.statics, 0..) |attr, j| {
                const u = (attr.uv[0] - 0.5) * scale;
                const v = 2048 * attr.uv[1];
                if (u < 132 or u > 397 or v < 644 or v > 958) continue;
                // Mean vertical cheek travel for each mode in the V10 recording.
                if (u >= 239 and u < 308 and v > 852 and v < 892) {
                    samples += 1;
                    for (shapes.items) |shape| {
                        const k = @backingInt(shape.channel);
                        if (k >= rank) break;
                        if (j >= shape.first and j - shape.first < shape.delta.len)
                            driver.cheek[side][k] += shape.delta[j - shape.first][1];
                    }
                }
                const across = smooth((u - 143) / 55) * smooth((357 - u) / 65);
                // The return surface of the fold is tucked under the upper lid.
                // Keep it together and spread the taper across the exposed lid.
                const lid = std.math.clamp((760 - v) / 39, 0, 1);
                const fold = across * smooth((v - 645) / 45) * lid;
                upper[j] = .{ 0, -drop * fold, 0.24 * fold };

                // Extend the soft roll as the cheeks rise, with a shallow trough
                // that returns to the skin on both sides of the iris.
                const t = (u - 277) / 104;
                const offset = v - 848 + 34 * t * t - 4 * t;
                const width = smooth((u - 139) / 52) * smooth((375 - u) / 89);
                const support = width * smooth((v - 797) / 31) * smooth((958 - v) / 58);
                const pad = oval(t, offset + 19, 1.4, 20);
                const line = oval(t, offset - 6, 1.55, 13);
                lower[j] = .{ 0, -depth * support * oval(t, offset, 1.11, 67), support * (0.35 * pad - 0.19 * line) };
            }
            for (&driver.cheek[side]) |*c| c.* /= @max(samples, 1);
            try shapes.append(temp, .{ .channel = @fromBackingInt(@intCast(fold_start + 2 * side)), .first = 0, .delta = upper });
            try shapes.append(temp, .{ .channel = @fromBackingInt(@intCast(fold_start + 2 * side + 1)), .first = 0, .delta = lower });
        }
        return driver;
    }

    fn drive(self: *FoldDriver, out: *deform.Pose, live: *const deform.Pose, key: ?*const Key, amount: f32) void {
        inline for (.{ types.Channel.cheek_raiser_r, types.Channel.cheek_raiser_l }, .{ types.Channel.eyes_closed_r, types.Channel.eyes_closed_l }, 0..) |raiser, blink, i| {
            var lift = smooth(live.weights[@backingInt(raiser)] / 0.90);
            self.lift[i] = lift;
            var shut = live.weights[@backingInt(blink)];
            if (key) |record| {
                var rise: f32 = 0;
                for (self.cheek[i], record.modes) |y, w| rise += y * w;
                // The captured performance already includes some of the roll.
                const recorded_lift = smooth(rise / 4.1);
                self.lift[i] = mix(lift, recorded_lift, amount);
                lift = mix(lift, 0.68 * recorded_lift, amount);
                shut = mix(shut, record.blink[i], amount);
            }
            const open = 1 - smooth((shut - 0.24) / 0.59);
            out.weights[fold_start + 2 * i] = open * (0.30 + 0.70 * lift);
            out.weights[fold_start + 2 * i + 1] = (0.12 + 0.88 * lift) * (0.69 + 0.31 * open);
        }
    }
};

// Per-side inward and upward travel in mm. Each side follows the curved
// surface of the dental arch. The lip centre and the teeth stay fixed.
const corner_start = fold_start + 4;
const recorded_smile = corner_start + 5;

fn addCornerShapes(temp: Allocator, skin: types.Part, shapes: *std.ArrayList(types.Morph)) !void {
    for (0..2) |side| {
        const sign: f32 = if (side == 0) -1 else 1;
        const inward = try temp.alloc([3]f32, skin.vertices.len);
        const lift = try temp.alloc([3]f32, skin.vertices.len);
        for (skin.vertices, inward, lift) |v, *dx, *dy| {
            const x = sign * (v.pos[0] - 0.8);
            const y = @abs(v.pos[1] + 68);
            const mask = FoldDriver.smooth((47 - x) / 21) * FoldDriver.smooth((22 - y) / 17) *
                FoldDriver.smooth((v.pos[2] + 21) / 17);
            const w = mask * FoldDriver.smooth((x - 2) / 21);
            dx.* = .{ -sign * w, 0, 0.48 * w };
            dy.* = .{ 0, mask * FoldDriver.smooth((x - 8) / 15), 0 };
        }
        const start = corner_start + 2 * side;
        try shapes.append(temp, .{ .channel = @fromBackingInt(@intCast(start)), .first = 0, .delta = inward });
        try shapes.append(temp, .{ .channel = @fromBackingInt(@intCast(start + 1)), .first = 0, .delta = lift });
    }
    // The parted lips round into contact. Keep a short pocket beside the
    // last visible tooth, then taper both rims back to the same corner.
    const pocket = try temp.alloc([3]f32, skin.vertices.len);
    for (skin.vertices, skin.statics, pocket) |v, st, *d| {
        const x = @abs(v.pos[0] - 0.8);
        const y = v.pos[1] + 68;
        d.* = @splat(0);
        if (x < 7 or x > 40 or @abs(y) > 16 or v.pos[2] < -12 or st.uv[1] < 0.5) continue;
        const rim = oval(x - 18.0, y, 4.4, 3.8) * FoldDriver.smooth((23 - x) / 3.5);
        const edge = oval(x - 23.8, y + 1, 4.5, 5);
        const side = std.math.clamp((0.586 - st.uv[1]) / 0.0045, -1, 1);
        const front = FoldDriver.smooth((v.pos[2] + 12) / 10);
        d.* = .{ 0, front * (0.47 * side * rim - 0.64 * edge), front * (0.42 * rim - 0.34 * edge) };
    }
    try shapes.append(temp, .{ .channel = @fromBackingInt(corner_start + 4), .first = 0, .delta = pocket });
}

fn cornerContact(base: *const LiveBase) f32 {
    return FoldDriver.smooth(base.mouth[2] / 0.78) * FoldDriver.smooth((base.corners[0] + base.corners[2]) / 9);
}

// The recorded modes include speech and smiles. Measure the lip junctions
// in the local rig so only the smiling poses use the new shape.
const SmileDriver = struct {
    rest_span: f32,
    span: [rank]f32 = @splat(0),
    lift: [rank]f32 = @splat(0),

    fn init(skin: types.Part, shapes: []const types.Morph) SmileDriver {
        const corners = [_]usize{ 8029, 9271 };
        var driver = SmileDriver{ .rest_span = skin.vertices[corners[1]].pos[0] - skin.vertices[corners[0]].pos[0] };
        for (shapes) |shape| {
            const c = @backingInt(shape.channel);
            if (c >= rank) break;
            for (corners, 0..) |k, side| {
                if (k < shape.first or k - shape.first >= shape.delta.len) continue;
                const d = shape.delta[k - shape.first];
                driver.span[c] += if (side == 0) -d[0] else d[0];
                driver.lift[c] += 0.5 * d[1];
            }
        }
        return driver;
    }

    fn drive(self: *const SmileDriver, pose: *deform.Pose, key: *const Key, amount: f32) void {
        var width = self.rest_span;
        var rise: f32 = 0;
        for (self.span, self.lift, key.modes) |x, y, w| {
            width += x * w;
            rise += y * w;
        }
        pose.weights[recorded_smile] = amount * FoldDriver.smooth((rise - 2) / 10);
        // Use the two existing dental-arch controls to ease the widest
        // grins into the same range as the calibrated idle smiles.
        const extra = @max(0, width - 68);
        const inset = amount * 0.5 * extra * extra / (extra + 3);
        pose.weights[corner_start] = inset;
        pose.weights[corner_start + 2] = inset;
    }
};

pub const Take = struct {
    folds: FoldDriver,
    smile: SmileDriver,
    motion: BakedMotion,
    bank: deform.Deform,
    pivots: [4][3]f32,
    neck: []align(1) const Binding,
    opening: [4]Affine,
    hair: Affine = .{},

    pub fn init(gpa: Allocator, temp: Allocator, parts: []const types.Part) !Take {
        var reader = Reader{ .data = @embedFile("performance.bin") };
        if (!std.mem.eql(u8, reader.take(u8, 4), "GNM1") or reader.word() != count or reader.word() != 24 or reader.word() != rank) return error.InvalidTake;
        const pivots = reader.take([4][3]f32, 1)[0];
        _ = reader.take(Key, count); // Raw input to the offline shoulder and curve bake.
        const motion = try BakedMotion.init(gpa, parts);
        const neck = try gpa.alloc(Binding, reader.word());
        @memcpy(neck, reader.take(Binding, neck.len));
        // Carry the fitted neck on the portrait's two cervical joints, keeping
        // their local split and every rigid head / shoulder boundary intact.
        const fit = @import("root").Collar.weights();
        var cursor: usize = 0;
        for (neck) |*bind| {
            if (bind.vertex >= parts[0].vertices.len) return error.InvalidBinding;
            while (cursor < fit.len and fit[cursor].vertex < bind.vertex) cursor += 1;
            if (cursor >= fit.len or fit[cursor].vertex != bind.vertex) continue;
            const row = fit[cursor];
            const w = &bind.weights;
            const sum = w[1] + w[2];
            if (sum < 0.0001) continue;
            const cervical = @as(f32, @floatFromInt(row.cervical)) / 65535;
            const skull = @as(f32, @floatFromInt(row.head)) / 65535;
            const blend = 0.65 * @as(f32, @floatFromInt(row.blend)) / 65535;
            const scale = mix(1, cervical / sum, blend);
            w[0] = mix(w[0], @max(0, 1 - cervical - skull), blend);
            w[1] *= scale;
            w[2] *= scale;
        }

        // Separate bank in the same SIMD kernel. Recorded shape coefficients
        // never replace the live OpenXR channels or the microphone guide.
        var folds: FoldDriver = undefined;
        var smile: SmileDriver = undefined;
        const recorded = try temp.dupe(types.Part, parts);
        for (recorded, 0..) |*part, i| {
            part.morphs = &.{};
            if (i != 0 and part.material != .mouth and part.material != .tear) continue;
            if (reader.word() != part.vertices.len) return error.WrongTakeTopology;
            var shapes: std.ArrayList(types.Morph) = .empty;
            for (0..rank) |c| {
                const records = reader.take(extern struct { vertex: u16, xyz: [3]i16 }, reader.word());
                if (records.len == 0) continue;
                const first = records[0].vertex;
                const last = records[records.len - 1].vertex;
                if (last >= part.vertices.len) return error.WrongTakeTopology;
                const delta = try temp.alloc([3]f32, last - first + 1);
                @memset(delta, @splat(0));
                for (records) |rec| {
                    for (&delta[rec.vertex - first], rec.xyz) |*d, value| d.* = @as(f32, @floatFromInt(value)) / 1024;
                }
                try shapes.append(temp, .{ .channel = @fromBackingInt(@intCast(c)), .first = first, .delta = delta });
            }
            // Five lower-face poses from the actual nonlinear studio rig.
            // Mask below the eyes so a blink or gaze cannot leak from a smile.
            if (i == 0 or part.material == .mouth) {
                for ([_]usize{ 0, 34, 218, 87, 195 }, 0..) |frame, j| {
                    const delta = try temp.alloc([3]f32, part.vertices.len);
                    @memset(delta, @splat(0));
                    for (shapes.items) |shape| {
                        const c = @backingInt(shape.channel);
                        if (c >= rank) break;
                        const w = motion.recorded[frame][0].modes[c];
                        for (shape.delta, shape.first..) |d, k| {
                            const a = std.math.clamp((-part.vertices[k].pos[1] - 12) / 23, 0, 1);
                            const mask = if (i == 0) a * a * (3 - 2 * a) else 1;
                            delta[k] = @as(Vec, delta[k]) + camera.scale(d, w * mask);
                        }
                    }
                    // The live GNM controls already lift the cheek. The two
                    // captured mouth shapes include that motion as well. Fade
                    // their overlap on the cheek before adding the local folds.
                    if (i == 0 and (j == 1 or j == 2)) {
                        // Reuse the change to the broad smile as a corrective in the
                        // recorded rig. Keep the original basis intact for speech.
                        const original = if (j == 2) try temp.dupe([3]f32, delta) else null;
                        @import("root").fitSmile(part.vertices, part.statics, 0, delta);
                        if (original) |change| {
                            for (change, delta) |*old, fitted| old.* = @as(Vec, fitted) - old.*;
                            try shapes.append(temp, .{ .channel = @fromBackingInt(recorded_smile), .first = 0, .delta = change });
                        }
                        for (part.vertices, part.statics, delta) |v, st, *d| {
                            const x = @abs(v.pos[0]);
                            const y = v.pos[1];
                            const overlap = @import("root").cheekWeight(v.pos);
                            d[0] *= 1 - 0.96 * overlap;
                            d[1] *= 1 - 0.72 * overlap;
                            d[2] -= overlap * @max(0, d[2]);
                            if (x > 64 or y < -90 or y > -22 or v.pos[2] < -32) continue;
                            const front = std.math.clamp((v.pos[2] + 32) / 22, 0, 1);
                            const strength = @as(f32, if (j == 1) 1.0 else 0.54) * front;
                            const sign: f32 = if (v.pos[0] < 0) -1 else 1;
                            const corner = oval(x - 24, y + 66, 7, 7);
                            const cheek = oval(x - 37, y + 47, 15, 14);
                            // The cheek bunches against a nasolabial fold, which
                            // curves into a short hollow OUTSIDE the lip corner.
                            const crease_x = x - 30 + 0.57 * (y + 60) + 0.024 * (y + 60) * (y + 60);
                            const fold = oval(crease_x, y + 56, 3.6, 11.5);
                            const dimple = oval(x - 31 + 0.21 * (y + 66), y + 66, 3.1, 5.8);
                            const outer = oval(x - 39 - 0.34 * (y + 66), y + 65, 3.4, 8);
                            const pad = oval(x - 28, y + 75, 12.8, 10.1);
                            const mound = oval(x - 35, y + 61, 6, 9);
                            const spread: f32 = if (j == 1) -0.86 else 1.38;
                            d[0] += sign * strength * (spread * corner + 0.50 * cheek - 0.94 * dimple - 0.86 * outer + 0.60 * pad);
                            d[1] += strength * (0.33 * corner + 1.65 * cheek + 0.80 * fold + 1.1 * dimple);
                            d[2] += strength * (-1.42 * fold - 2.1 * dimple - 1.70 * outer + 1.25 * mound + 3.92 * pad);
                            // Keep the wet line together. Redistribute the
                            // volume on either side as the lips stretch.
                            const lip = strength * std.math.clamp((v.pos[2] + 1) / 8, 0, 1);
                            const top = oval(x, y + 61, 16.0, 4.8);
                            const bottom = oval(x, y + 74, 15.0, 5.1);
                            const closed: f32 = if (j == 1) 1 else 0.32;
                            d[1] += lip * closed * (3.17 * top - 4.82 * bottom);
                            d[2] += lip * (1.75 * top + 3.36 * bottom);
                            // Retain tissue between the lower wet margin and the enamel
                            // when the closed and parted smiles overlap.
                            const margin = oval(x, y + 67.7, 21, 4.2);
                            d[2] += 1.04 * lip * margin;
                            if (j == 2) {
                                // A grin exposes the centre incisors before the sides.
                                // Support the lower wet margin at the canines.
                                const lower = st.uv[1] > 0.585;
                                const bow = oval(x - 9, y + 61.0, 9.5, 6);
                                d[2] += lip * 1.25 * bow;
                                d[1] += lip * 0.80 * bow;
                                const rim = oval(x - 15, y + 67, 7.5, 5);
                                const centre = oval(x, y + 66, 12, 4);
                                d[1] += lip * (if (lower) 2.4 * rim else 1.14 * centre - 0.08 * rim);
                            }
                        }
                    }
                    try shapes.append(temp, .{ .channel = @fromBackingInt(@intCast(rank + j)), .first = 0, .delta = delta });
                }
                if (i == 0) {
                    // Lower lip compression under the incisors. The inner
                    // rim stays tucked while the visible red lip rolls in.
                    const bite = try temp.alloc([3]f32, part.vertices.len);
                    for (part.vertices, bite) |v, *d| {
                        const x = @abs(v.pos[0]);
                        const y = v.pos[1];
                        const w = oval(x, y + 77, 19, 5.5) * std.math.clamp((v.pos[2] - 3) / 8, 0, 1);
                        d.* = .{ 0, 3.35 * w, -2.1 * w };
                    }
                    try shapes.append(temp, .{ .channel = @fromBackingInt(rank + 5), .first = 0, .delta = bite });
                    const roll = try temp.alloc([3]f32, part.vertices.len);
                    for (part.vertices, roll) |v, *d| {
                        const x = v.pos[0];
                        const y = v.pos[1];
                        const w = std.math.clamp((v.pos[2] + 1) / 10, 0, 1) *
                            std.math.clamp((@abs(y + 67) - 0.9) / 4.5, 0, 1);
                        const lower = oval(x, y + 75, 15, 5.9);
                        const upper = oval(x, y + 61.5, 14, 4.5);
                        d.* = .{ 0, w * (0.90 * upper - 1.94 * lower), w * (0.58 * upper + 1.12 * lower) };
                    }
                    try shapes.append(temp, .{ .channel = @fromBackingInt(rank + 6), .first = 0, .delta = roll });
                    // When a closed smile meets raised cheeks the corners tuck
                    // back. The two folds run on either side of the cheek pad.
                    const tuck = try temp.alloc([3]f32, part.vertices.len);
                    for (part.vertices, tuck) |v, *d| {
                        const x = @abs(v.pos[0]);
                        const y = v.pos[1];
                        const w = std.math.clamp((v.pos[2] + 35) / 22, 0, 1);
                        d.* = @splat(0);
                        if (w == 0 or x > 69 or y < -97 or y > -12) continue;
                        const sign: f32 = if (v.pos[0] < 0) -1 else 1;
                        const outer = oval(x - 44.5 - 0.48 * (y + 64), y + 64, 2.7, 9.2);
                        const inner = oval(x - 31 + 0.25 * (y + 65), y + 65, 2.4, 5.4);
                        const pad = oval(x - 36, y + 65, 5.5, 9.6);
                        const cheek = oval(x - 38, y + 46, 16, 13);
                        const fold = oval(x - 25 + 0.73 * (y + 53), y + 53, 3.2, 10);
                        const wing = oval(x - 17, y + 44, 7.5, 7.2);
                        const corner = oval(x - 23, y + 66, 9, 7);
                        const lip = oval(x, y + 67, 25, 10);
                        const lower = oval(x, y + 74, 13, 4);
                        d[0] = sign * w * (0.51 * cheek + 1.17 * wing - 0.82 * outer - 0.47 * inner - 1.36 * corner);
                        d[1] = w * (0.76 * cheek + 1.45 * wing + 1.50 * pad + 1.75 * corner + 1.80 * lip - 0.27 * oval(x, y + 67, 5.3, 5));
                        d[2] = w * (1.03 * pad - 1.19 * fold - 0.73 * inner - 1.54 * outer - 1.0 * corner - 0.28 * lip + 0.99 * lower);
                    }
                    try shapes.append(temp, .{ .channel = @fromBackingInt(rank + 7), .first = 0, .delta = tuck });
                    // Release the added tuck locally, so the cheeks can still
                    // bunch while the lip seam and corners retain their shape.
                    const release = try temp.alloc([3]f32, part.vertices.len);
                    for (part.vertices, tuck, release) |v, delta, *d| {
                        const border = @max((@abs(v.pos[0]) - 24) / 8, (@abs(v.pos[1] + 67) - 12) / 9);
                        const t = std.math.clamp(border, 0, 1);
                        d.* = camera.scale(delta, t * t * (3 - 2 * t) - 1);
                    }
                    try shapes.append(temp, .{ .channel = @fromBackingInt(rank + 8), .first = 0, .delta = release });
                }
            }
            if (i == 0) {
                smile = .init(part.*, shapes.items);
                folds = try FoldDriver.init(temp, part.*, &shapes);
                try addCornerShapes(temp, part.*, &shapes);
            }
            part.morphs = shapes.items;
        }
        if (reader.data.len != 0) return error.TrailingTakeData;
        var opening: [4]Affine = undefined;
        for (&opening, pivots, motion.recorded[0][0].joints) |*bone, p, k| bone.* = joint(k, p);
        return .{ .folds = folds, .smile = smile, .motion = motion, .opening = opening, .bank = try .init(gpa, temp, recorded), .pivots = pivots, .neck = neck };
    }

    // Reuse the quiet weight shifts before the closing lean. The slowed
    // loop eases to the opening pose at both ends. Drive the ribcage,
    // arms and shirt together, under the independent listening motion.
    pub fn liveBase(self: *const Take, stage: bool, idle: bool, seconds: f64, guide: *const types.Guide) LiveBase {
        if (!stage) return .{ .bones = @splat(.{}), .arms = @splat(.{ 0, 0, 0, 1 }) };
        var base = LiveBase{ .bones = self.opening, .arms = self.motion.arms[0][0] };
        if (!idle) return base;
        const d = &guide.idle_detail;
        if (d[2] > 0.5) {
            for (&base.bones, self.pivots, 0..) |*b, pivot, i| {
                const k = 3 + 7 * i;
                // Reattach the sampled rotation to its parent's bind link
                // even between the baked frames. The root stays planted.
                const point = if (i == 0) d[k + 4 ..][0..3].* else blk: {
                    const prev = self.pivots[i - 1];
                    const link = self.opening[i - 1].unrotate(self.opening[i].apply(pivot) - self.opening[i - 1].apply(prev));
                    break :blk base.bones[i - 1].apply(prev) + base.bones[i - 1].rotate(link);
                };
                b.* = joint(.{ .q = d[k..][0..4].*, .position = point }, pivot);
            }
            base.arms = .{ d[31..35].*, d[35..39].* };
            base.mouth = d[39..44].*;
            base.elevation = d[46..48].*;
            const weights = guide.weights;
            const cheeks = (weights[@backingInt(types.Channel.cheek_raiser_l)] + weights[@backingInt(types.Channel.cheek_raiser_r)]) * 0.5;
            const stretch = (weights[@backingInt(types.Channel.lip_stretcher_l)] + weights[@backingInt(types.Channel.lip_stretcher_r)]) * 0.5;
            const press = std.math.clamp((cheeks - 0.50) * 2.65, 0, 1) * std.math.clamp((base.mouth[1] - 0.26) * 4, 0, 1);
            base.compression = press * (1 - std.math.clamp((stretch - 0.29) * 3, 0, 1));
            base.lip_release = base.compression * std.math.clamp(d[48], 0, 1);
            base.corners = d[49..53].*;
            base.tracked = true;
            return base;
        }
        const frame = @as(f32, @floatCast(@mod(seconds, 10.0))) * 18;
        const key = sample(IdleKey, self.motion.idle, frame);
        const delta = joint(key.delta, @splat(0));
        for (&base.bones) |*b| b.* = delta.after(b.*);
        base.arms = key.arms;
        return base;
    }

    fn liveBones(base: *const LiveBase, pose: *deform.Pose, gaze: *[2]Vec) [4]Affine {
        var neck = pose.body;
        inline for (.{ "x", "y", "z", "t" }) |field| {
            @field(neck, field) = camera.scale(@field(pose.body, field) + @field(pose.head, field), 0.5);
        }
        var bones = [4]Affine{ pose.body, pose.body, neck, pose.head };
        for (&bones, base.bones) |*bone, anchor| bone.* = anchor.after(bone.*);
        pose.body = bones[0];
        pose.head = bones[3];
        for (&pose.eyes, gaze) |*eye, *ray| {
            eye.* = base.bones[3].after(eye.*);
            ray.* = base.bones[3].rotate(ray.*);
        }
        return bones;
    }

    pub fn enamel(frame: f32) [2]f32 {
        const keys = std.mem.bytesAsSlice([2]f32, @as([]const u8, @embedFile("enamel.bin")));
        const f = std.math.clamp(frame, 0, count - 1);
        const i: usize = @intFromFloat(f);
        const a = keys[i];
        const b = keys[@min(count - 1, i + 1)];
        return .{ mix(a[0], b[0], f - @floor(f)), mix(a[1], b[1], f - @floor(f)) };
    }

    pub fn solve(self: *Take, frame: f32, amount: f32, base_pose: *const LiveBase, bank: *const deform.Deform, live: *deform.Pose, gaze: *[2]Vec, vertices: []types.Vertex) void {
        const active = amount < 1;
        const idle = if (active) liveBones(base_pose, live, gaze) else undefined;
        if (amount <= 0) {
            var face = live.*;
            face.weights = @splat(0);
            if (base_pose.tracked) {
                face.weights[rank..][0..5].* = base_pose.mouth;
                face.weights[rank + 5] = biteWeight(live);
                face.weights[rank + 6] = stretchWeight(live, base_pose.mouth[1]);
                face.weights[rank + 7] = base_pose.compression;
                face.weights[rank + 8] = base_pose.lip_release;
                face.weights[corner_start..][0..4].* = base_pose.corners;
                face.weights[corner_start + 4] = cornerContact(base_pose);
            }
            self.folds.drive(&face, live, null, 0);
            self.bank.blend(&face, bank, live, 1, vertices);
            self.skinNeck(idle, vertices);
            self.motion.apply(idle[0], base_pose.arms, vertices);
            self.motion.raiseShoulders(idle[0], base_pose.elevation, 1, vertices);
            self.hair = live.head;
            return;
        }
        const key = sample(Key, self.motion.recorded, frame);
        var bones: [4]Affine = undefined;
        for (&bones, self.pivots, key.joints) |*bone, p, k| bone.* = joint(k, p);
        if (active) {
            for (&bones, idle, self.pivots) |*bone, base, pivot| bone.* = transition(base, bone.*, pivot, amount);
        }
        const head = bones[3];
        var pose = deform.Pose{ .head = head, .body = bones[0] };
        for (types.eye_center, 0..) |centre, i| {
            const yaw = key.eyes[i][0];
            const pitch = key.eyes[i][1];
            const eye = head.after(Affine.euler(yaw, 0, 0).after(Affine.euler(0, -pitch, 0)));
            const world = eye.carrying(centre, head.apply(centre));
            pose.eyes[i] = if (active)
                transition(live.eyes[i], world, centre, amount).carrying(centre, head.apply(centre))
            else
                world;
            gaze[i] = pose.eyes[i].z;
        }
        const swing = Affine.euler(-key.hair[0], 0, key.hair[1]);
        const crown: Vec = .{ -1, 62, -100 };
        const sway = if (active) transition(.{}, swing, crown, amount) else swing;
        self.hair = head.after(sway.carrying(crown, crown));
        for (0..rank) |i| pose.weights[i] = key.modes[i];
        self.folds.drive(&pose, live, &key, amount);
        self.smile.drive(&pose, &key, amount);
        if (active) {
            for (pose.weights[0..rank]) |*w| w.* *= amount;
            for (base_pose.mouth, rank..) |w, i| pose.weights[i] = w * (1 - amount);
            pose.weights[rank + 5] = biteWeight(live) * (1 - amount);
            pose.weights[rank + 6] = stretchWeight(live, base_pose.mouth[1]) * (1 - amount);
            pose.weights[rank + 7] = base_pose.compression * (1 - amount);
            pose.weights[rank + 8] = base_pose.lip_release * (1 - amount);
            for (base_pose.corners, corner_start..) |w, i| pose.weights[i] += w * (1 - amount);
            pose.weights[corner_start + 4] = cornerContact(base_pose) * (1 - amount);
            self.bank.blend(&pose, bank, live, 1 - amount, vertices);
        } else self.bank.run(&pose, vertices);
        self.skinNeck(bones, vertices);
        const arms = blendArms(base_pose.arms, sample(ArmKey, self.motion.arms, frame), amount);
        self.motion.apply(bones[0], arms, vertices);
        self.motion.raiseShoulders(bones[0], base_pose.elevation, 1 - amount, vertices);
        pose.weights = @splat(0);
        inline for (.{ types.Channel.eyes_closed_r, types.Channel.eyes_closed_l }, .{ types.Channel.eyes_look_up_r, types.Channel.eyes_look_up_l }, 0..) |blink, up, i| {
            pose.weights[@backingInt(blink)] = key.blink[i];
            pose.weights[@backingInt(up)] = key.up[i];
        }
        if (active) {
            for (&pose.weights, live.weights) |*w, source| w.* = mix(source, w.*, amount);
        }
        live.* = pose;
    }

    fn skinNeck(self: *const Take, bones: [4]Affine, vertices: []types.Vertex) void {
        const head = bones[3];
        // Only neck and shoulder vertices have non-head influences in the
        // face mesh. Recover their posed local coordinates and apply the
        // original spine and neck skin weights about their anatomical pivots.
        for (self.neck) |bind| {
            const v = &vertices[bind.vertex];
            const base: Vec = v.pos;
            const normal: Vec = v.normal;
            const local = head.unrotate(base - head.t);
            const n = head.unrotate(normal);
            var position = base;
            var direction = normal;
            for (bind.weights, 0..) |weight, j| {
                position += camera.scale(bones[j].apply(local) - base, weight);
                direction += camera.scale(bones[j].rotate(n) - normal, weight);
            }
            v.pos = position;
            v.normal = direction;
        }
    }
};
