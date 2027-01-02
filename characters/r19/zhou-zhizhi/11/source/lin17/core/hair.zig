// Copyright (C) 2026 David Dalcu. Part of super-real, AGPL-3.0 with a credit clause, see NOTICE.
//! Hair strands: brows traced from the front photo, lashes, stubble and fuzz. Each strand is rigid and rides
//! on one skin edge.
const std = @import("std");
const types = @import("types.zig");
const fit = @import("fit.zig");
const camera = @import("camera.zig");
const base = @import("mesh_base.zig");
const gnm = @import("gnm.zig");
const V = base.V;
const dot = base.dot;
const unit = base.unit;
const splat = base.splat;
const float = base.float;

const point_count = types.strand_points;
const Vec4 = @Vector(4, f32);

/// Strand kinds, as read by shaders/hair.wgsl.
const Kind = enum(u8) { fuzz, brow, lash, stubble, shut_lash };
/// From one skin vertex to another, and the vertex whose normal counts.
const Edge = [3]u32;
/// Points are in the Frame of a skin edge, w as in pack(). The first lies straight below the second, inside the skin, which gives the
/// shader the skin normal.
// Storage layout for the optional WebGPU pass in fibres.wgsl.
const Rooted = struct {
    look: Vec4,
    points: [point_count]Vec4,
    edge: Edge,
    _pad: u32 = 0,
};
comptime {
    if (types.studio and (@sizeOf(Rooted) != 144 or @offsetOf(Rooted, "look") != 0 or
        @offsetOf(Rooted, "points") != 16 or @offsetOf(Rooted, "edge") != 128))
        @compileError("Unexpected facial hair layout");
}

pub const Hair = struct {
    /// In drawing order. They are blended, so what lies on top comes last.
    strands: []const Rooted,

    /// Writes strands.len strands that follow the deformed skin.
    pub fn update(self: *const Hair, noalias vertices: []const types.Vertex, noalias out: []types.Strand) void {
        @setFloatMode(.optimized); // lets native builds fuse multiply and add, which WASM cannot
        for (self.strands, out[0..self.strands.len]) |*s, *strand| {
            const frame: Frame = .on(vertices, s.edge);
            const x = wide(frame.x);
            const y = wide(frame.y);
            const z = wide(frame.z);
            const origin = wide(frame.origin);
            const o: *align(4) [1 + point_count][4]f32 = @ptrCast(strand);
            o[0] = s.look;
            inline for (&s.points, o[1..]) |p, *to| {
                to.* = @shuffle(f32, origin + x * lane(p, 0) + y * lane(p, 1) + z * lane(p, 2), p, [4]i32{ 0, 1, 2, ~@as(i32, 3) });
            }
        }
    }
};

inline fn wide(v: V) Vec4 {
    return @shuffle(f32, v, V{ 0, 0, 0 }, [4]i32{ 0, 1, 2, ~@as(i32, 0) });
}
inline fn lane(v: Vec4, comptime k: i32) Vec4 {
    return @shuffle(f32, v, undefined, @as([4]i32, @splat(k)));
}

/// Orthonormal frame at the start of an edge: x along the edge, z along the normal.
const Frame = struct {
    origin: V,
    x: V,
    y: V,
    z: V,

    inline fn on(vertices: []const types.Vertex, edge: Edge) Frame {
        const origin: V = vertices[edge[0]].pos;
        const n: V = vertices[edge[2]].normal; // not quite of unit length
        const along = vertices[edge[1]].pos - origin;
        const square = dot(n, n);
        const flat = along * splat(square) - n * splat(dot(along, n));
        const scale = @as(@Vector(2, f32), @splat(1)) / @sqrt(@Vector(2, f32){ square, dot(flat, flat) });
        const z = n * splat(scale[0]);
        const x = flat * splat(scale[1]);
        return .{ .origin = origin, .x = x, .y = base.cross(z, x), .z = z };
    }
};

// Everything below runs once, in build().

/// One brow hair, root to tip. A long one takes two strands to draw, which share the point in the middle.
const Traced = extern struct {
    const len = 2 * shown - 1;
    at: [len][2]u16, // photo pixels * 32
    shade: [len]u8, // brightness along the hair, 255 = color
    color: [3]u8, // 150 * square root of the linear color, which exceeds 1 where the photo has more light than the sky model
    radius: u8, // mm * 400
    height: u8, // mm * 32 above the skin, at the highest point
};
const brows: []align(1) const Traced = std.mem.bytesAsSlice(Traced, @embedFile("brows.bin"));

const fuzz_count = 2200;
const stubble_count = 1200;
const upper_lashes = 40;
const lower_lashes = 26;
const shut_lashes = 64;

/// Points above the skin.
const shown = point_count - 1;
fn step(k: usize) f32 {
    return float(k) / (shown - 1);
}

/// A strand in head space.
const Strand = struct {
    edge: Edge,
    /// Skin normal at the root.
    up: V,
    points: [shown]V,
    radius: [shown]f32,
    shade: [shown]f32 = .{ 0.55, 0.8, 1, 1, 1, 1 },
    color: V,
    kind: Kind,

    /// Moves the strand from head space to its skin edge.
    fn fix(s: Strand, skin: types.Part) Rooted {
        const frame: Frame = .on(skin.vertices, s.edge);
        var out: Rooted = .{ .look = .{ s.color[0], s.color[1], s.color[2], @floatFromInt(@backingInt(s.kind)) }, .points = undefined, .edge = s.edge };
        for (&out.points, 0..) |*to, k| {
            const i = k -| 1;
            const d = (if (k == 0) s.points[0] - s.up * splat(0.4) else s.points[i]) - frame.origin;
            to.* = .{ dot(d, frame.x), dot(d, frame.y), dot(d, frame.z), pack(s.radius[i], s.shade[i]) };
        }
        return out;
    }
};
/// A hair is a little thinner at the root, and pointed.
fn taper(radius: f32, t: f32) f32 {
    return radius * @min(1, 0.7 + 3 * t) * (1 - 0.8 * t * t * t);
}
fn tapered(radius: f32) [shown]f32 {
    var out: [shown]f32 = undefined;
    for (&out, 0..) |*r, k| r.* = taper(radius, step(k));
    return out;
}
/// Radius in whole micrometers, with the shade 0..1 as the fraction.
fn pack(radius: f32, shade: f32) f32 {
    return @floor(radius * 1000) + @min(shade, 0.999);
}

/// `eyes` are the skin vertices around the eyes.
pub fn build(gpa: std.mem.Allocator, skin: types.Part, eyes: *const gnm.Eyes) !Hair {
    var scratch: std.heap.ArenaAllocator = .init(gpa);
    defer scratch.deinit();
    const arena = scratch.allocator();
    var prng: std.Random.DefaultPrng = .init(5);
    const random = prng.random();
    var strands: std.ArrayList(Strand) = try .initCapacity(arena, 2 * brows.len + 2 * (upper_lashes + lower_lashes + shut_lashes) + fuzz_count + stubble_count);

    // Brow hairs hold on to skin that a blink neither pulls far down nor turns, but which swells with the skin around it.
    const pull = try arena.alloc(V, skin.vertices.len);
    @memset(pull, splat(0));
    const turn = try arena.alloc(f32, skin.vertices.len); // how much the skin around a vertex tilts and stretches
    @memset(turn, 0);
    for (skin.morphs) |morph| switch (morph.channel) {
        .eyes_closed_l, .eyes_closed_r, .lid_tightener_l, .lid_tightener_r => for (morph.delta, pull[morph.first..][0..morph.delta.len]) |d, *sum| {
            sum.* += d;
        },
        else => {},
    };
    var firm: std.ArrayList(Edge) = .empty;
    const linked = try arena.alloc(bool, skin.vertices.len);
    @memset(linked, false);
    for (skin.indices, 0..) |a, at| {
        const b = skin.indices[if (at % 3 == 2) at - 2 else at + 1];
        const p: V = skin.vertices[a].pos;
        const long = base.length(skin.vertices[b].pos - p);
        if (p[2] < -45 or @abs(p[1]) > 35 or long < 0.03) continue;
        turn[a] = @max(turn[a], base.length(pull[b] - pull[a]) / long);
        // A long edge and a sound normal, so that small movements do not turn the hair.
        if (linked[a] or p[1] < 2 or long < 0.4 or base.length(skin.vertices[a].normal) < 0.9 or base.length(pull[a]) >= 2.5) continue;
        linked[a] = true;
        try firm.append(arena, .{ a, b, a });
    }
    var kept: usize = 0;
    for (firm.items) |edge| if (turn[edge[0]] < 0.45) {
        firm.items[kept] = edge;
        kept += 1;
    };
    firm.items.len = kept;

    const view: View = try .init(arena, skin);
    for (brows) |*hair| brow(skin, &view, firm.items, hair, &strands);
    for ([2][6][3]f32{ fit.landmarks.eyeL, fit.landmarks.eyeR }, types.eye_center, eyes) |marks, center, *lids| {
        for (0..upper_lashes) |_| strands.appendAssumeCapacity(lash(random, skin, LidEdge.at(skin, &lids[1], random.float(f32))[0], center, true));
        for (0..lower_lashes) |_| {
            // The landmarks are right in the front photo but not in depth: slide them along that camera's ray to the lid.
            const ray = spline(.{ marks[3], marks[4], marks[5], marks[0] }, 0.05 + 0.9 * random.float(f32)) - view.lens;
            const edge = LidEdge.nearest(skin, &lids[0], view.lens + unit(ray) * splat(base.length(center - view.lens) - 14));
            strands.appendAssumeCapacity(lash(random, skin, edge, center, false));
        }
    }
    try scatter(arena, skin, random, &strands, fuzz_count, fuzz);
    try scatter(arena, skin, random, &strands, stubble_count, stubble);
    for (eyes, 0..) |*lids, eye| for (0..shut_lashes) |n| strands.appendAssumeCapacity(shutLash(random, skin, eye, &lids[1], n));

    const rooted = try gpa.alloc(Rooted, strands.items.len);
    for (strands.items, rooted) |s, *out| out.* = s.fix(skin);
    return .{ .strands = rooted };
}

/// The skin around the brows as the front photo sees it.
const View = struct {
    const left = 340;
    const top = 330;
    const cell = 2; // px
    const cols = 216;
    const rows = 60;
    const none = std.math.maxInt(u32);

    skin: types.Part,
    lens: V,
    turn: camera.Affine,
    /// First index of the triangle seen in each cell.
    seen: *[rows][cols]u32,

    fn init(arena: std.mem.Allocator, skin: types.Part) !View {
        const v = fit.views[0];
        const self: View = .{ .skin = skin, .lens = camera.restPosition(), .turn = .euler(v[0], v[1], v[2]), .seen = try arena.create([rows][cols]u32) };
        const depth = try arena.create([rows][cols]f32);
        self.seen.* = @splat(@splat(none));
        depth.* = @splat(@splat(std.math.inf(f32)));
        var i: u32 = 0;
        while (i < skin.indices.len) : (i += 3) {
            var c: [3]V = undefined; // cell column, cell row, mm in front of the lens
            for (&c, corners(skin, skin.indices[i..][0..3].*)) |*to, p| {
                const q = self.turn.rotate(p - self.lens);
                to.* = .{ (fit.image_size[0] / 2 - q[0] / q[2] * fit.focal - left) / cell, (fit.image_size[1] / 2 + q[1] / q[2] * fit.focal - top) / cell, -q[2] };
            }
            const lo = @max(@min(c[0], c[1], c[2]), splat(0));
            const hi = @min(@max(c[0], c[1], c[2]), V{ cols, rows, 1e9 });
            const area = side(c[0], c[1], c[2]);
            if (lo[0] >= hi[0] or lo[1] >= hi[1] or area == 0) continue;
            for (@as(usize, @trunc(lo[1]))..@as(usize, @trunc(@ceil(hi[1])))) |y| for (@as(usize, @trunc(lo[0]))..@as(usize, @trunc(@ceil(hi[0])))) |x| {
                const at = V{ float(x) + 0.5, float(y) + 0.5, 0 };
                const w = V{ side(c[1], c[2], at), side(c[2], c[0], at), side(c[0], c[1], at) } / splat(area);
                const far = w[0] * c[0][2] + w[1] * c[1][2] + w[2] * c[2][2];
                if (@reduce(.Min, w) < 0 or far >= depth[y][x]) continue;
                depth[y][x] = far;
                self.seen[y][x] = i;
            };
        }
        return self;
    }
    fn side(a: V, b: V, p: V) f32 {
        return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    }

    const Hit = struct { ray: V, far: f32, normal: V };
    fn hit(self: *const View, x: f32, y: f32) ?Hit {
        const col: usize = @trunc(std.math.clamp((x - left) / cell, 0, cols - 1));
        const row: usize = @trunc(std.math.clamp((y - top) / cell, 0, rows - 1));
        const first = self.seen[row][col];
        if (first == none) return null;
        const tri = self.skin.indices[first..][0..3].*;
        const a, const b, const c = corners(self.skin, tri);
        const flat = base.cross(b - a, c - a);
        const ray = unit(self.turn.unrotate(.{ (x - fit.image_size[0] / 2) / fit.focal, (fit.image_size[1] / 2 - y) / fit.focal, -1 }));
        const far = dot(a - self.lens, flat) / dot(ray, flat);
        const p = self.lens + ray * splat(far);
        var normal = splat(0);
        for ([3][2]V{ .{ b, c }, .{ c, a }, .{ a, b } }, tri) |e, v|
            normal += @as(V, self.skin.vertices[v].normal) * splat(@max(0, dot(base.cross(e[0] - p, e[1] - p), flat)));
        return .{ .ray = ray, .far = far, .normal = unit(normal) };
    }
};

/// Lifts a hair off the skin along the line of sight of the front photo, so that it keeps its place in that picture.
fn brow(skin: types.Part, view: *const View, firm: []const Edge, hair: *align(1) const Traced, strands: *std.ArrayList(Strand)) void {
    var hits: [Traced.len]View.Hit = undefined;
    var ground: [Traced.len]f32 = undefined;
    var far: [Traced.len]f32 = undefined;
    const height = float(hair.height) / 32;
    for (&hits, &ground, &far, hair.at, 0..) |*h, *g, *f, at, k| {
        h.* = view.hit(float(at[0]) / 32, float(at[1]) / 32) orelse return;
        const t = float(k) / (Traced.len - 1);
        const slant = @max(0.45, -dot(h.normal, h.ray));
        g.* = h.far;
        for ([2]usize{ k -| 1, @min(k + 1, Traced.len - 1) }) |next| {
            const between = view.hit((float(at[0]) + float(hair.at[next][0])) / 64, (float(at[1]) + float(hair.at[next][1])) / 64) orelse return;
            g.* = @min(g.*, between.far);
        }
        g.* -= 0.1 / slant;
        f.* = h.far - height * t * (2.2 - 1.3 * t) / slant;
    }
    // Hair does not dip into the folds that it crosses.
    far[0] = @min(far[0], ground[0]);
    for (0..24) |_| {
        const f = far;
        for (1..f.len) |k| far[k] = @min(ground[k], (f[k - 1] + 2 * f[k] + (if (k + 1 < f.len) f[k + 1] else 2 * f[k] - f[k - 1])) / 4);
    }
    // Where the face turns away from the camera, a short line in the photo covers much skin. Hair stands off there instead of stretching,
    // and where that is not enough, the skin texture has to show it.
    var flat: f32 = 0;
    for (1..far.len) |k| {
        const across = base.length((hits[k].ray - hits[k - 1].ray) * splat(far[k]));
        const highest = hits[k].far - 4 / @max(0.45, -dot(hits[k].normal, hits[k].ray));
        far[k] = @max(@min(far[k], far[k - 1] + 0.8 * across), highest);
        flat += across;
    }
    if (@abs(far[far.len - 1] - far[0]) > 1.5 * flat) return;
    const root = V{ float(hair.color[0]), float(hair.color[1]), float(hair.color[2]) } / splat(150);
    const edge = nearestOf(skin, firm, view.lens + hits[0].ray * splat(far[0]));
    const parts: usize = if (flat < 6) 1 else 2;
    for (0..parts) |part| {
        const s = strands.addOneAssumeCapacity();
        s.* = .{ .edge = edge, .up = hits[0].normal, .points = undefined, .radius = undefined, .shade = undefined, .color = root * root, .kind = .brow };
        for (&s.points, &s.radius, &s.shade, 0..) |*p, *radius, *shade, i| {
            const k = part * (shown - 1) + i * 2 / parts;
            p.* = view.lens + hits[k].ray * splat(far[k]);
            radius.* = taper(float(hair.radius) / 400, float(k) / (Traced.len - 1));
            shade.* = float(hair.shade[k]) / 255;
        }
    }
}

/// The edge of a lid, from left to right.
const LidEdge = struct {
    const Lid = [gnm.eye_columns][gnm.eye_rows]u32;

    /// The normal comes from the row beyond, because that of the edge itself jumps where the inside of the lid folds.
    fn piece(lid: *const Lid, i: usize) Edge {
        return .{ lid[i][gnm.lid_edge], lid[i + 1][gnm.lid_edge], lid[i][gnm.lid_edge - 1] };
    }
    /// The piece at a share of the way across, and how far along it that is.
    fn at(skin: types.Part, lid: *const Lid, share: f32) struct { Edge, f32 } {
        const from = skin.vertices[lid[0][gnm.lid_edge]].pos[0];
        const to = skin.vertices[lid[lid.len - 1][gnm.lid_edge]].pos[0];
        const x = base.mix(from, to, share);
        var i: usize = 0;
        while (i + 2 < lid.len and skin.vertices[lid[i + 1][gnm.lid_edge]].pos[0] < x) i += 1;
        const edge = piece(lid, i);
        const a = skin.vertices[edge[0]].pos[0];
        const b = skin.vertices[edge[1]].pos[0];
        return .{ edge, base.clamp01((x - a) / (b - a)) };
    }
    fn nearest(skin: types.Part, lid: *const Lid, p: V) Edge {
        var pieces: [lid.len - 1]Edge = undefined;
        for (&pieces, 0..) |*e, i| e.* = piece(lid, i);
        return nearestOf(skin, &pieces, p);
    }
};

/// A lash on the edge of a lid, which it follows when he blinks.
fn lash(random: std.Random, skin: types.Part, edge: Edge, center: V, upper: bool) Strand {
    const start = base.mix(@as(V, skin.vertices[edge[0]].pos), @as(V, skin.vertices[edge[1]].pos), random.float(f32));
    const outward = unit(start - center);
    const length = @as(f32, if (upper) 3.6 else 1.8) * (0.5 + 0.6 * random.float(f32));
    const lean = V{ outward[0] * 0.5 + random.floatNorm(f32) * 0.22, -0.55, 0.2 };
    const curl: f32 = if (upper) 0.75 else -0.1;
    var points: [shown]V = undefined;
    for (&points, 0..) |*p, k| {
        const t = step(k);
        p.* = start + (outward + lean + V{ 0, curl * t, 0 }) * splat(length * t);
    }
    return .{ .edge = edge, .up = outward, .points = points, .radius = tapered(0.032), .color = V{ 0.42, 0.33, 0.26 } * splat(0.6 + 0.6 * random.float(f32)), .kind = .lash };
}

/// One of the lashes that hang from the closed upper lid. The shader fades them in as the lid comes down; on the open eye the fold hides
/// them, as in the photos.
fn shutLash(random: std.Random, skin: types.Part, eye: usize, lid: *const LidEdge.Lid, n: usize) Strand {
    const inward = 0.06 + 0.72 * (float(n) + random.float(f32)) / shut_lashes; // 0 at the outer corner, 1 at the inner one
    const edge, const along = LidEdge.at(skin, lid, if (eye == 0) inward else 1 - inward);
    // z points out of the lid and y up along it.
    const frame: Frame = .on(skin.vertices, edge);
    const start = base.mix(frame.origin, @as(V, skin.vertices[edge[1]].pos), along);
    const length = 5 * base.step(-0.3, 0.3, inward) * base.step(1.3, 0.5, inward) * (0.65 + 0.35 * random.float(f32));
    const aside = random.floatNorm(f32) * 0.16;
    var points: [shown]V = undefined;
    for (&points, 0..) |*p, k| {
        const t = step(k);
        p.* = start + (frame.x * splat(aside * t) + frame.y * splat(0.25 - 0.55 * t) + frame.z * splat(0.85 + 0.05 * t)) * splat(length * t);
    }
    const grey = random.float(f32);
    const color = base.mix(V{ 0.012, 0.009, 0.007 }, V{ 0.38, 0.28, 0.2 }, grey * grey);
    return .{ .edge = edge, .up = frame.z, .points = points, .radius = tapered(0.055), .color = color, .kind = .shut_lash };
}

/// Spreads strands over the skin in proportion to area * groom.share(). None grow in hollows or on the shaded neck below the jaw.
fn scatter(arena: std.mem.Allocator, skin: types.Part, random: std.Random, strands: *std.ArrayList(Strand), count: usize, comptime groom: type) !void {
    const sums = try arena.alloc(f32, skin.indices.len / 3);
    var total: f32 = 0;
    for (sums, 0..) |*sum, i| {
        const tri = skin.indices[i * 3 ..][0..3].*;
        const a, const b, const c = corners(skin, tri);
        const area = base.length(base.cross(b - a, c - a));
        const static = skin.statics[tri[0]];
        if (area > 1e-3 and static.ao >= 0.7) total += area * groom.share(a, skin.vertices[tri[0]].normal, gnm.isEar(static));
        sum.* = total;
    }
    var i: usize = 0;
    for (0..count) |n| {
        const target = (float(n) + random.float(f32)) / float(count) * total;
        while (i + 1 < sums.len and sums[i] <= target) i += 1;
        const tri = skin.indices[i * 3 ..][0..3].*;
        const a, const b, const c = corners(skin, tri);
        const u = @sqrt(random.float(f32));
        const start = a + (b - a) * splat(u) + (c - b) * splat(u * random.float(f32));
        const up: V = skin.vertices[tri[0]].normal;
        const flow: V, const length: f32, const stand: f32 = groom.shape(random, start, gnm.isEar(skin.statics[tri[0]]));
        const along = unit(flow - up * splat(dot(flow, up)));
        var points: [shown]V = undefined;
        for (&points, 0..) |*p, k| {
            const t = step(k);
            p.* = start + (up * splat(stand * t * (2 - t)) + along * splat((1 - stand * 0.5) * t * t)) * splat(length);
        }
        strands.appendAssumeCapacity(.{ .edge = .{ tri[0], tri[1], tri[0] }, .up = up, .points = points, .radius = tapered(groom.radius), .color = groom.color * splat(skin.statics[tri[0]].ao), .kind = groom.kind });
    }
}

/// Down that lights up along the outline in low sun. The shader hides it everywhere else.
const fuzz = struct {
    const kind: Kind = .fuzz;
    const radius = 0.03;
    const color = V{ 0.85, 0.72, 0.55 };
    fn share(p: V, up: V, ear: bool) f32 {
        const lips = @abs(p[0]) < 27 and @abs(p[1] + 72) < 6 and p[2] > 5;
        const eyes = for (types.eye_center) |center| {
            if (base.length(p - center) < 17) break true;
        } else false;
        if (lips or eyes or p[1] < -170 or dot(up, camera.sun_dir) < -0.15) return 0;
        return if (ear) 1.6 else 1;
    }
    /// Lies down and back over the head, and stands off the ears.
    fn shape(random: std.Random, p: V, ear: bool) struct { V, f32, f32 } {
        const length = (0.4 + 0.6 * random.float(f32)) * @as(f32, if (ear) 1.4 else if (p[1] > 45) 0.7 else 1);
        return .{ .{ random.floatNorm(f32) * 0.35, -1, if (ear) -0.2 else -0.6 }, length, 0.45 + 0.4 * random.float(f32) };
    }
};

/// White stubble some hours after shaving, visible only from close by.
const stubble = struct {
    const kind: Kind = .stubble;
    const radius = 0.035;
    const color = V{ 0.45, 0.34, 0.23 };
    fn share(p: V, _: V, ear: bool) f32 {
        const down = base.step(-140, -122, p[1]);
        const lip = base.step(-50, -56, p[1]) * base.step(-68, -64, p[1]) * base.step(30, 22, @abs(p[0]));
        const chin = base.step(-79, -88, p[1]) * down;
        const cheek = base.step(38, 50, @abs(p[0])) * base.step(-45, -62, p[1]) * down;
        return if (ear or p[2] < -70) 0 else @max(lip, chin, 0.7 * cheek);
    }
    fn shape(random: std.Random, p: V, _: bool) struct { V, f32, f32 } {
        return .{ .{ random.floatNorm(f32) * 0.4 + p[0] * 0.01, -1, 0 }, 0.25 + 0.4 * random.float(f32), 0.5 + 0.3 * random.float(f32) };
    }
};

fn corners(skin: types.Part, tri: [3]u32) [3]V {
    return .{ skin.vertices[tri[0]].pos, skin.vertices[tri[1]].pos, skin.vertices[tri[2]].pos };
}

// Not inlined: JavaScript engines keep the caller in slow baseline code until it returns.
noinline fn nearestOf(skin: types.Part, edges: []const Edge, p: V) Edge {
    var best = edges[0];
    var least = std.math.inf(f32);
    for (edges) |edge| {
        const d = skin.vertices[edge[0]].pos - p;
        if (edge[0] == edge[1] or dot(d, d) >= least) continue;
        least = dot(d, d);
        best = edge;
    }
    return best;
}

/// Smooth curve through four points, t = 0..1 over all of them.
fn spline(p: [4]V, t: f32) V {
    const i: usize = @min(2, @as(usize, @trunc(t * 3)));
    const before = if (i > 0) p[i - 1] else p[0] + p[0] - p[1];
    const after = if (i < 2) p[i + 2] else p[3] + p[3] - p[2];
    return base.catmull(V, before, p[i], p[i + 1], after, t * 3 - float(i));
}

test "closed lids carry a row of lashes that hangs down, and leave the brows in place" {
    const deform = @import("deform.zig");
    var arena: std.heap.ArenaAllocator = .init(std.testing.allocator);
    defer arena.deinit();
    const gpa = arena.allocator();
    const built = try @import("mesh.zig").build(gpa);
    const head = built.parts[0..1];
    const hair = try build(gpa, head[0], &built.eyes);
    const kernel = try deform.Deform.init(gpa, gpa, head);
    const vertices = try gpa.alloc(types.Vertex, std.mem.alignForward(usize, head[0].vertices.len, deform.lanes));
    const open = try gpa.alloc(types.Strand, hair.strands.len);
    const shut = try gpa.alloc(types.Strand, hair.strands.len);
    hair.update(head[0].vertices, open);
    try std.testing.expect(hair.strands.len <= 8000);
    for ([_]@import("rig.zig").Lids{ .shut, .{ .blink = 1, .squint = 0 } }) |lids| {
        var pose = deform.Pose{};
        for ([_]types.Channel{ .eyes_closed_l, .eyes_closed_r }) |c| pose.weights[@backingInt(c)] = lids.blink;
        for ([_]types.Channel{ .lid_tightener_l, .lid_tightener_r }) |c| pose.weights[@backingInt(c)] = lids.squint;
        kernel.run(&pose, vertices);
        hair.update(vertices, shut);
        var count: std.EnumArray(Kind, usize) = .initFill(0);
        var swinging: usize = 0;
        for (open, shut) |a, b| {
            const root: V = b.points[1][0..3].*;
            const tip: V = b.points[shown][0..3].*;
            const kind: Kind = @fromBackingInt(@as(u8, @trunc(a.kind)));
            count.getPtr(kind).* += 1;
            switch (kind) {
                .brow => swinging += @intFromBool(base.length(tip - @as(V, a.points[shown][0..3].*)) > 3),
                .shut_lash => {
                    try std.testing.expect(root[1] < a.points[1][1] - 1); // came down with the lid
                    try std.testing.expect(tip[1] < root[1] - 0.3 and tip[2] > root[2] + 0.3);
                },
                else => {},
            }
        }
        try std.testing.expect(swinging < brows.len / 100);
        try std.testing.expect(count.get(.brow) > brows.len and count.get(.shut_lash) == 2 * shut_lashes);
    }
}

/// Six world-space samples from a groom, anchored to a local skin edge.
pub const Curve = extern struct {
    root: u32,
    next: u32,
    kind: u32,
    points: [shown][3]f32,
    radii: [shown]f32,
};

pub fn bind(gpa: std.mem.Allocator, skin: types.Part, curves: []align(1) const Curve) !Hair {
    const rooted = try gpa.alloc(Rooted, curves.len);
    var seeds: std.Random.DefaultPrng = .init(183);
    const rand = seeds.random();
    for (curves, rooted) |curve, *out| {
        var strand = Strand{
            .edge = .{ curve.root, curve.next, curve.root },
            .up = skin.vertices[curve.root].normal,
            .points = undefined,
            .radius = curve.radii,
            .color = switch (curve.kind) {
                0 => .{ 0.58, 0.39, 0.25 },
                1 => .{ 0.029, 0.027, 0.024 },
                else => .{ 0.012, 0.012, 0.011 },
            },
            .kind = @fromBackingInt(@intCast(curve.kind)),
        };
        for (&strand.points, curve.points) |*p, xyz| p.* = xyz;
        if (strand.kind == .brow) {
            // Fixed per hair, in the bind pose. Keep each follicle and its
            // facial attachment while breaking up parallel, coplanar tips.
            const across = unit(camera.cross(strand.up, strand.points[shown - 1] - strand.points[0]));
            const tail = std.math.clamp((@abs(strand.points[0][0]) - 40) / 12, 0, 1);
            const skew = (rand.float(f32) - 0.5) * (0.82 + 0.49 * tail);
            const arch = 0.09 + 0.46 * rand.float(f32);
            const reach = 0.83 + 0.23 * rand.float(f32) - 0.18 * tail;
            const pigment = rand.float(f32);
            strand.color *= splat(0.58 + 1.25 * pigment * pigment);
            const width = (0.66 + 0.39 * rand.float(f32)) * (1 - 0.16 * tail);
            const base_point = strand.points[0];
            for (&strand.points, &strand.radius, 0..) |*p, *r, i| {
                const f = step(i);
                p.* += (p.* - base_point) * splat((reach - 1) * f) + across * splat(f * f * skew) + strand.up * splat(arch * f * (2.4 - 1.65 * f));
                r.* *= width * (1 - 0.16 * f * f);
            }
        }
        out.* = strand.fix(skin);
    }
    return .{ .strands = rooted };
}
