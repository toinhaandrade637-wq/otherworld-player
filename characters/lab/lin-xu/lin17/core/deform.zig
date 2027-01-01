// Copyright (C) 2026 David Dalcu. Part of super-real, AGPL-3.0 with a credit clause, see NOTICE.
//! Turns the rest pose into this frame's vertices: facial morphs, then the blend between body and head motion, then the eyeballs.
//!
//! Vertices are processed four at a time as Groups, [x, y, z, normal x, normal y, normal z] of four lanes each. A morph also
//! carries the change of the rebuilt normals, so posing never walks the triangles and normals cost the same as positions. They
//! leave here with any length, because the shaders normalize them per pixel anyway.
const std = @import("std");
const types = @import("types.zig");
const camera = @import("camera.zig");
const Affine = camera.Affine;
const Vec = camera.Vec;

pub const lanes = 4;
const Lane = @Vector(lanes, f32);
const Group = [6]Lane;
const channel_count = @typeInfo(types.Channel).@"enum".field_names.len;

pub const Pose = struct {
    weights: [channel_count]f32 = @splat(0),
    head: Affine = .{},
    body: Affine = .{},
    /// Turns each eyeball about its center, from the rest pose straight to the world.
    eyes: [2]Affine = @splat(.{}),
};

/// Groups first .. first + delta.len of the vertex stream.
const Run = struct { first: u32, delta: []const Group };
const Range = struct { first: u32, len: u32 };
/// Groups that all have the same head weight, or null where it differs from vertex to vertex.
const Span = struct { first: u32, len: u32 = 0, weight: ?f32 };
const Eyeballs = struct { first: u32, rest: []const types.Vertex };

pub const Deform = struct {
    /// Rest pose, kept intact in the groups that no morph touches.
    posed: []Group,
    head_weight: []const Lane,
    spans: []const Span,
    channels: [channel_count][]const Run,
    touched: []const Range,
    /// Rest pose of the touched ranges, back to back.
    rest: []const Group,
    eyeballs: []const Eyeballs,

    /// `parts` in vertex stream order. Everything allocated here lives as long as the Deform; `scratch` can go afterwards.
    pub fn init(gpa: std.mem.Allocator, scratch: std.mem.Allocator, parts: []const types.Part) !Deform {
        var count: usize = 0;
        for (parts) |part| count += part.vertices.len;
        const groups = std.math.divCeil(usize, count, lanes) catch unreachable;
        const posed = try gpa.alloc(Group, groups);
        const head_weight = try gpa.alloc(Lane, groups);
        @memset(posed, @splat(@splat(0)));
        @memset(head_weight, @splat(0));

        var runs: [channel_count]std.ArrayList(Run) = @splat(.empty);
        var eyeballs: std.ArrayList(Eyeballs) = .empty;
        const touched = try scratch.alloc(bool, groups);
        @memset(touched, false);
        var first: u32 = 0;
        for (parts) |part| {
            for (part.vertices, part.head_weight, first..) |v, w, i| {
                put(&posed[i / lanes], i % lanes, v.pos ++ v.normal);
                laneOf(&head_weight[i / lanes])[i % lanes] = w;
            }
            if (part.material == .eyeball) try eyeballs.append(gpa, .{ .first = first, .rest = try gpa.dupe(types.Vertex, part.vertices) });
            if (part.morphs.len > 0) {
                const surface = try Surface.init(scratch, part);
                for (part.morphs) |morph| {
                    try split(gpa, &runs[@backingInt(morph.channel)], first, surface.change(morph), touched);
                }
            }
            first += @intCast(part.vertices.len);
        }

        var spans: std.ArrayList(Span) = .empty;
        for (head_weight, 0..) |w, i| {
            const weight: ?f32 = if (@reduce(.Min, w) == @reduce(.Max, w)) w[0] else null;
            if (i == 0 or spans.getLast().weight != weight) try spans.append(gpa, .{ .first = @intCast(i), .weight = weight });
            spans.items[spans.items.len - 1].len += 1;
        }

        var ranges: std.ArrayList(Range) = .empty;
        var rest: std.ArrayList(Group) = .empty;
        var at: usize = 0;
        while (std.mem.findScalarPos(bool, touched, at, true)) |start| {
            at = std.mem.findScalarPos(bool, touched, start, false) orelse groups;
            try ranges.append(gpa, .{ .first = @intCast(start), .len = @intCast(at - start) });
            try rest.appendSlice(gpa, posed[start..at]);
        }
        var channels: [channel_count][]const Run = undefined;
        for (&channels, &runs) |*out, *list| out.* = list.items;
        return .{
            .posed = posed,
            .head_weight = head_weight,
            .spans = spans.items,
            .channels = channels,
            .touched = ranges.items,
            .rest = rest.items,
            .eyeballs = eyeballs.items,
        };
    }

    /// `out` holds whole groups: the vertex count rounded up to `lanes`.
    pub fn run(self: *const Deform, pose: *const Pose, noalias out: []types.Vertex) void {
        self.reset(self.posed);
        self.apply(self.posed, pose, 1);
        self.skin(pose, out);
    }

    /// The two banks share rest geometry but have different expression bases.
    /// Mix their local displacements before applying one rigid skeleton.
    pub fn blend(self: *const Deform, pose: *const Pose, other: *const Deform, live: *const Pose, live_weight: f32, out: []types.Vertex) void {
        self.reset(self.posed);
        self.apply(self.posed, pose, 1);
        other.apply(self.posed, live, live_weight);
        self.skin(pose, out);
        // The live bank can also touch groups outside the captured basis.
        other.reset(self.posed);
    }

    fn reset(self: *const Deform, dest: []Group) void {
        var from: usize = 0;
        for (self.touched) |range| {
            @memcpy(dest[range.first..][0..range.len], self.rest[from..][0..range.len]);
            from += range.len;
        }
    }

    fn apply(self: *const Deform, dest: []Group, pose: *const Pose, gain: f32) void {
        for (self.channels, pose.weights) |runs, weight| {
            if (weight == 0) continue;
            for (runs) |r| add(dest[r.first..][0..r.delta.len], r.delta, weight * gain);
        }
    }

    fn skin(self: *const Deform, pose: *const Pose, noalias out: []types.Vertex) void {
        const motion = Motion.init(pose);
        for (self.spans) |s| {
            const posed = self.posed[s.first..][0..s.len];
            const target = @as([]align(@alignOf(types.Vertex)) Group, @ptrCast(out))[s.first..][0..s.len];
            if (s.weight) |weight| {
                const matrix = motion.at(@splat(weight));
                for (posed, target) |*g, *o| o.* = place(g, &matrix);
            } else for (posed, self.head_weight[s.first..][0..s.len], target) |*g, weight, *o| o.* = place(g, &motion.at(weight));
        }
        for (self.eyeballs) |eyeballs| turn(eyeballs.rest, &pose.eyes, out[eyeballs.first..][0..eyeballs.rest.len]);
    }
};

fn laneOf(lane: *Lane) *[lanes]f32 {
    return @ptrCast(lane);
}
fn put(group: *Group, lane: usize, values: [6]f32) void {
    for (group, values) |*g, v| laneOf(g)[lane] = v;
}

fn add(noalias posed: []Group, noalias delta: []const Group, weight: f32) void {
    const w: Lane = @splat(weight);
    for (posed, delta) |*p, *d| {
        inline for (0..6) |k| p[k] += w * d[k];
    }
}

const Matrix = [4][3]Lane;

/// Body motion and what the head adds to it, both as the difference from standing still, so that rest stays exact to the bit.
const Motion = struct {
    body: Matrix,
    head: Matrix,

    fn init(pose: *const Pose) Motion {
        const identity = Affine{};
        var self: Motion = undefined;
        inline for (.{ "x", "y", "z", "t" }, &self.body, &self.head) |name, *body, *head| {
            const b = @field(pose.body, name) - @field(identity, name);
            const h = @field(pose.head, name) - @field(identity, name) - b;
            inline for (0..3) |k| {
                body[k] = @splat(b[k]);
                head[k] = @splat(h[k]);
            }
        }
        return self;
    }

    inline fn at(self: *const Motion, weight: Lane) Matrix {
        var out: Matrix = undefined;
        inline for (&out, self.body, self.head) |*o, body, head| {
            inline for (0..3) |k| o[k] = body[k] + weight * head[k];
        }
        return out;
    }
};

inline fn place(g: *const Group, m: *const Matrix) Group {
    const p = g[0..3];
    const n = g[3..6];
    var pos: [3]Lane = undefined;
    var normal: [3]Lane = undefined;
    inline for (0..3) |k| {
        pos[k] = p[k] + (m[0][k] * p[0] + m[1][k] * p[1] + m[2][k] * p[2] + m[3][k]);
        normal[k] = n[k] + (m[0][k] * n[0] + m[1][k] * n[1] + m[2][k] * n[2]);
    }
    return interleave(pos ++ normal);
}

/// Four lanes of six values to four consecutive vertices.
inline fn interleave(g: Group) Group {
    const low = [4]i32{ 0, ~@as(i32, 0), 1, ~@as(i32, 1) };
    const high = [4]i32{ 2, ~@as(i32, 2), 3, ~@as(i32, 3) };
    const first = [4]i32{ 0, 1, ~@as(i32, 0), ~@as(i32, 1) };
    const second = [4]i32{ 2, 3, ~@as(i32, 2), ~@as(i32, 3) };
    const cross = [4]i32{ 0, 1, ~@as(i32, 2), ~@as(i32, 3) };
    var out: Group = undefined;
    inline for (.{ low, high }, 0..) |half, i| {
        const xy = @shuffle(f32, g[0], g[1], half);
        const zx = @shuffle(f32, g[2], g[3], half);
        const yz = @shuffle(f32, g[4], g[5], half);
        out[3 * i] = @shuffle(f32, xy, zx, first);
        out[3 * i + 1] = @shuffle(f32, yz, xy, cross);
        out[3 * i + 2] = @shuffle(f32, zx, yz, second);
    }
    return out;
}

fn turn(noalias rest: []const types.Vertex, eyes: *const [2]Affine, noalias out: []types.Vertex) void {
    for (rest, out) |v, *o| {
        const eye = &eyes[@intFromBool(v.pos[0] > 0)];
        o.* = .{ .pos = eye.apply(v.pos), .normal = eye.rotate(v.normal) };
    }
}

/// Cuts a morph into runs of groups that really move, so a wide patch that moves only in the middle costs only the middle.
fn split(gpa: std.mem.Allocator, runs: *std.ArrayList(Run), first: u32, change: []const [6]f32, touched: []bool) !void {
    const still: [6]f32 = @splat(0);
    var i: usize = 0;
    while (i < change.len) {
        if (std.meta.eql(change[i], still)) {
            i += 1;
            continue;
        }
        const start = (first + i) / lanes;
        var end = start; // one past the last group that moves
        // A gap of one still group is cheaper to process than another run.
        while (i < change.len and (first + i) / lanes <= end + 1) : (i += 1) {
            if (!std.meta.eql(change[i], still)) end = (first + i) / lanes + 1;
        }
        const delta = try gpa.alloc(Group, end - start);
        @memset(delta, @splat(@splat(0)));
        const from = @max(start * lanes, first);
        const to = @min(end * lanes, first + change.len);
        for (from..to) |v| put(&delta[v / lanes - start], v % lanes, change[v - first]);
        @memset(touched[start..end], true);
        try runs.append(gpa, .{ .first = @intCast(start), .delta = delta });
        i = to - first;
    }
}

/// Bake a correction into the neutral skin before either expression bank
/// is built. Keep the original smoothing by adding only the normal change.
pub fn applyRestShape(scratch: std.mem.Allocator, vertices: []types.Vertex, indices: []const u32, delta: []const [3]f32) !void {
    const surface = try Surface.init(scratch, .{
        .material = .skin,
        .vertices = vertices,
        .indices = indices,
        .statics = &.{},
        .head_weight = &.{},
    });
    for (vertices, surface.positions, delta) |*v, *p, d| {
        v.pos = @as(Vec, v.pos) + @as(Vec, d);
        p.* = v.pos;
    }
    surface.rebuild(surface.normals);
    for (vertices, surface.normals, surface.rest_normals) |*v, n, rest| {
        v.normal = @as(Vec, v.normal) + (n - rest);
    }
}

/// A part's rest surface, with vertices that share a position (texture seams) treated as one so normals stay smooth across.
const Surface = struct {
    part: types.Part,
    /// First vertex at the same position.
    twin: []u32,
    rest_normals: []Vec,
    // Reused for every morph.
    positions: [][3]f32,
    normals: []Vec,
    changes: [][6]f32,

    fn init(scratch: std.mem.Allocator, part: types.Part) !Surface {
        const count = part.vertices.len;
        const self = Surface{
            .part = part,
            .twin = try scratch.alloc(u32, count),
            .rest_normals = try scratch.alloc(Vec, count),
            .positions = try scratch.alloc([3]f32, count),
            .normals = try scratch.alloc(Vec, count),
            .changes = try scratch.alloc([6]f32, count),
        };
        var seen: std.AutoHashMapUnmanaged([3]u32, u32) = .empty;
        try seen.ensureTotalCapacity(scratch, @intCast(count));
        for (part.vertices, self.positions, self.twin, 0..) |v, *p, *twin, i| {
            p.* = v.pos;
            const entry = seen.getOrPutAssumeCapacity(@bitCast(v.pos));
            if (!entry.found_existing) entry.value_ptr.* = @intCast(i);
            twin.* = entry.value_ptr.*;
        }
        self.rebuild(self.rest_normals);
        return self;
    }

    /// Area weighted unit normals of `positions`.
    fn rebuild(self: Surface, normals: []Vec) void {
        @memset(normals, @splat(0));
        var i: usize = 0;
        while (i < self.part.indices.len) : (i += 3) {
            const t = self.part.indices[i..][0..3];
            const a: Vec = self.positions[t[0]];
            const n = camera.cross(self.positions[t[1]] - a, self.positions[t[2]] - a);
            for (t) |v| normals[self.twin[v]] += n;
        }
        for (normals, self.twin, 0..) |*n, twin, v| {
            n.* = if (twin < v) normals[twin] else if (camera.dot(n.*, n.*) > 0) camera.normalize(n.*) else n.*;
        }
    }

    /// Change of position and unit normal of every vertex of the part at full weight. Valid until the next call.
    fn change(self: Surface, morph: types.Morph) []const [6]f32 {
        for (morph.delta, self.positions[morph.first..][0..morph.delta.len]) |d, *p| p.* = @as(Vec, p.*) + @as(Vec, d);
        self.rebuild(self.normals);
        for (self.changes, self.normals, self.rest_normals) |*c, n, rest| c.* = .{ 0, 0, 0 } ++ @as([3]f32, n - rest);
        for (morph.delta, self.changes[morph.first..][0..morph.delta.len]) |d, *c| c[0..3].* = d;
        for (self.positions, self.part.vertices) |*p, v| p.* = v.pos;
        return self.changes;
    }
};

test "run matches a plain scalar version bit for bit" {
    var arena: std.heap.ArenaAllocator = .init(std.testing.allocator);
    defer arena.deinit();
    const gpa = arena.allocator();
    var prng: std.Random.DefaultPrng = .init(1);
    const random = prng.random();

    // Odd sizes, so parts and morphs start in the middle of groups.
    const w, const h = .{ 31, 23 };
    var parts: [3]types.Part = undefined;
    for (&parts, [_]types.Material{ .skin, .eyeball, .leather }) |*part, material| {
        const vertices = try gpa.alloc(types.Vertex, w * h);
        const weights = try gpa.alloc(f32, w * h);
        for (vertices, weights, 0..) |*v, *weight, i| {
            const x: f32 = @floatFromInt(i % w);
            const y: f32 = @floatFromInt(i / w);
            v.pos = .{ 2 * x - 30.5, 2 * y - 22, 4 * @sin(0.3 * x) * @cos(0.4 * y) };
            v.normal = camera.normalize(.{ random.floatNorm(f32) * 0.1, random.floatNorm(f32) * 0.1, 1 });
            weight.* = if (i > w * h / 2) 1 else random.float(f32); // both kinds of span
        }
        const indices = try gpa.alloc(u32, (w - 1) * (h - 1) * 6);
        for (0..(w - 1) * (h - 1)) |q| {
            const a: u32 = @intCast(q / (w - 1) * w + q % (w - 1));
            indices[6 * q ..][0..6].* = .{ a, a + 1, a + w, a + 1, a + w + 1, a + w };
        }
        part.* = .{ .material = material, .vertices = vertices, .statics = &.{}, .indices = indices, .head_weight = weights };
    }
    const morphs = try gpa.alloc(types.Morph, 6);
    for (morphs, 0..) |*m, i| {
        const delta = try gpa.alloc([3]f32, 150 + 37 * i);
        // Holes inside a morph, so it is cut into several runs.
        for (delta, 0..) |*d, k| d.* = if (k / 9 % 3 == 1) @splat(0) else .{ random.floatNorm(f32), random.floatNorm(f32), random.floatNorm(f32) };
        m.* = .{ .channel = @fromBackingInt(@intCast(i % 5 * 2)), .first = @intCast(53 * i + 1), .delta = delta };
    }
    parts[0].morphs = morphs;

    const kernel = try Deform.init(gpa, gpa, &parts);
    const out = try gpa.alloc(types.Vertex, std.mem.alignForward(usize, 3 * w * h, lanes));
    var pose = Pose{};
    // Rest, then moving, then rest again: nothing may linger from one frame to the next.
    for (0..3) |frame| {
        pose = .{};
        if (frame == 1) {
            for (&pose.weights) |*x| x.* = random.float(f32);
            pose.weights[2] = 0;
            pose.head = Affine.euler(0.1, -0.05, 0.03).carrying(.{ 0, -100, -90 }, .{ 1, -99, -90 });
            pose.body = .{ .y = .{ 0, 1, 0.01 }, .t = .{ 0, 1, 2 } };
            for (&pose.eyes) |*e| e.* = Affine.euler(0.2, 0.1, 0).carrying(.{ 1, 2, 3 }, .{ 3, 2, 1 });
        }
        kernel.run(&pose, out);
        for (parts, 0..) |part, k| {
            const want = try scalar(gpa, part, &pose);
            try std.testing.expectEqualSlices(types.Vertex, want, out[k * w * h ..][0 .. w * h]);
            if (frame != 1) for (part.vertices, want) |a, b| try std.testing.expectEqual(a.pos, b.pos);
        }
    }
}

fn scalar(gpa: std.mem.Allocator, part: types.Part, pose: *const Pose) ![]types.Vertex {
    const out = try gpa.dupe(types.Vertex, part.vertices);
    if (part.material == .eyeball) {
        for (out) |*v| {
            const e = pose.eyes[if (v.pos[0] > 0) 1 else 0];
            v.* = .{ .pos = e.apply(v.pos), .normal = e.rotate(v.normal) };
        }
        return out;
    }
    const rest = try scalarNormals(gpa, part, &.{}, 0);
    for (std.enums.values(types.Channel)) |channel| for (part.morphs) |m| {
        const weight = pose.weights[@backingInt(channel)];
        if (m.channel != channel or weight == 0) continue;
        for (m.delta, out[m.first..][0..m.delta.len]) |d, *v| {
            for (0..3) |k| v.pos[k] += weight * d[k];
        }
        for (try scalarNormals(gpa, part, m.delta, m.first), rest, out) |n, r, *v| {
            for (0..3) |k| v.normal[k] += weight * (n[k] - r[k]);
        }
    };
    for (out, part.head_weight) |*v, w| {
        const p, const n = .{ v.pos, v.normal };
        const identity = Affine{};
        for (0..3) |k| {
            var column: [4]f32 = undefined;
            inline for (.{ "x", "y", "z", "t" }, &column) |name, *c| {
                const rest_value = @as([3]f32, @field(identity, name))[k];
                const body = @as([3]f32, @field(pose.body, name))[k] - rest_value;
                const head = @as([3]f32, @field(pose.head, name))[k] - rest_value;
                c.* = body + w * (head - body);
            }
            v.pos[k] = p[k] + (column[0] * p[0] + column[1] * p[1] + column[2] * p[2] + column[3]);
            v.normal[k] = n[k] + (column[0] * n[0] + column[1] * n[1] + column[2] * n[2]);
        }
    }
    return out;
}

/// Area weighted normals of a part with one morph at full weight.
fn scalarNormals(gpa: std.mem.Allocator, part: types.Part, delta: []const [3]f32, first: u32) ![][3]f32 {
    const p = try gpa.alloc([3]f32, part.vertices.len);
    const normals = try gpa.alloc([3]f32, p.len);
    for (p, part.vertices) |*x, v| x.* = v.pos;
    for (delta, 0..) |d, i| for (0..3) |k| {
        p[first + i][k] += d[k];
    };
    @memset(normals, @splat(0));
    for (0..part.indices.len / 3) |i| {
        const t = part.indices[3 * i ..][0..3];
        var e: [2][3]f32 = undefined;
        for (0..3) |k| e[0][k] = p[t[1]][k] - p[t[0]][k];
        for (0..3) |k| e[1][k] = p[t[2]][k] - p[t[0]][k];
        for (0..3) |k| {
            const a, const b = .{ (k + 1) % 3, (k + 2) % 3 };
            for (t) |v| normals[v][k] += e[0][a] * e[1][b] - e[0][b] * e[1][a];
        }
    }
    for (normals) |*n| {
        const s = 1 / @sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]);
        for (n) |*x| x.* *= s;
    }
    return normals;
}

test "lids clear the eyeballs on their way, and shut without a gap" {
    const eyeball = @import("mesh_eye.zig").eyeball;
    var arena: std.heap.ArenaAllocator = .init(std.testing.allocator);
    defer arena.deinit();
    const gpa = arena.allocator();
    const head = (try @import("mesh.zig").build(gpa)).parts[0..1];
    const kernel = try Deform.init(gpa, gpa, head);
    const out = try gpa.alloc(types.Vertex, std.mem.alignForward(usize, head[0].vertices.len, lanes));

    // Looking out from the center of each eye: height of the outermost skin over each point of the opening, by slope.
    const columns = 40.0;
    const rows = 32.0;
    const Lids = @import("rig.zig").Lids;
    // Startled, looking up, looking down, smiling, at rest, and on the way into a blink.
    for ([_]Lids{ .startled, .{ .blink = -0.25, .squint = -0.4 }, .{ .blink = 0.35, .squint = -0.4 }, .{ .blink = 0, .squint = 0.4 }, .{ .blink = 0, .squint = 0 }, .{ .blink = 0.25, .squint = 0.5 }, .{ .blink = 0.4, .squint = 0.8 }, .shut }) |lids| {
        var pose = Pose{};
        for ([_]types.Channel{ .eyes_closed_l, .eyes_closed_r }) |c| pose.weights[@backingInt(c)] = lids.blink;
        for ([_]types.Channel{ .lid_tightener_l, .lid_tightener_r }) |c| pose.weights[@backingInt(c)] = lids.squint;
        kernel.run(&pose, out);
        for (types.eye_center) |center| {
            var skin_at: [@as(usize, columns)][@as(usize, rows)]f32 = @splat(@splat(0));
            var i: usize = 0;
            while (i < head[0].indices.len) : (i += 3) {
                var p: [3]Vec = undefined;
                for (&p, head[0].indices[i..][0..3]) |*v, index| v.* = @as(Vec, out[index].pos) - @as(Vec, center);
                const depth = Vec{ p[0][2], p[1][2], p[2][2] };
                if (@reduce(.Min, depth) < 2) continue;
                const u = (Vec{ p[0][0], p[1][0], p[2][0] } / depth + @as(Vec, @splat(0.75))) * @as(Vec, @splat(columns / 1.5));
                const v = (Vec{ p[0][1], p[1][1], p[2][1] } / depth + @as(Vec, @splat(0.6))) * @as(Vec, @splat(rows / 1.2));
                const area = (u[1] - u[0]) * (v[2] - v[0]) - (u[2] - u[0]) * (v[1] - v[0]);
                if (area == 0) continue;
                for (cells(u, columns)[0]..cells(u, columns)[1]) |x| for (cells(v, rows)[0]..cells(v, rows)[1]) |y| {
                    const dx = @as(f32, @floatFromInt(x)) + 0.5 - u[0];
                    const dy = @as(f32, @floatFromInt(y)) + 0.5 - v[0];
                    const b = (dx * (v[2] - v[0]) - dy * (u[2] - u[0])) / area;
                    const c = (dy * (u[1] - u[0]) - dx * (v[1] - v[0])) / area;
                    if (b < 0 or c < 0 or b + c > 1) continue;
                    skin_at[x][y] = @max(skin_at[x][y], 1 / @reduce(.Add, Vec{ 1 - b - c, b, c } / depth));
                };
            }
            for ([_]Vec{ .{ 0, 0, 1 }, .{ 0.5, 0, 1 }, .{ -0.5, 0, 1 }, .{ 0, 0.3, 1 }, .{ 0, -0.35, 1 } }) |gaze| for (0..@as(usize, columns)) |x| {
                var gaps: usize = 0;
                var before = false;
                for (0..@as(usize, rows)) |y| {
                    const ray = Vec{ (@as(f32, @floatFromInt(x)) + 0.5) / columns * 1.5 - 0.75, (@as(f32, @floatFromInt(y)) + 0.5) / rows * 1.2 - 0.6, 1 };
                    const away = camera.dot(camera.normalize(ray), camera.normalize(gaze));
                    const bare = skin_at[x][y] * @sqrt(camera.dot(ray, ray)) < eyeball(std.math.acos(@min(away, 1)));
                    if (bare and !before) gaps += 1;
                    before = bare;
                }
                // One opening at most, so no eyeball shows through a lid.
                std.testing.expect(gaps <= @intFromBool(lids.squint < 1)) catch |e| {
                    std.debug.print("{any} eye {any} gaze {any}: column {d} has {d} openings\n", .{ lids, center, gaze, x, gaps });
                    return e;
                };
            };
        }
    }
}

/// Cells whose centers a projected triangle may cover.
fn cells(at: Vec, count: f32) [2]usize {
    return .{ @trunc(std.math.clamp(@reduce(.Min, at), 0, count)), @trunc(std.math.clamp(@reduce(.Max, at) + 1, 0, count)) };
}
