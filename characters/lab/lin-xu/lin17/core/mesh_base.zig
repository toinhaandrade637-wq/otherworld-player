// Copyright (C) 2026 David Dalcu. Part of super-real, AGPL-3.0 with a credit clause, see NOTICE.
//! Vector math, curves and the mesh builder shared by the head geometry modules.
const std = @import("std");
const types = @import("types.zig");

pub const V = @Vector(3, f32);
pub const Allocator = std.mem.Allocator;
pub const deg = std.math.pi / 180.0;

pub inline fn splat(x: f32) V {
    return @splat(x);
}
pub inline fn dot(a: V, b: V) f32 {
    return @reduce(.Add, a * b);
}
pub inline fn length(a: V) f32 {
    return @sqrt(dot(a, a));
}
pub inline fn cross(a: V, b: V) V {
    return .{ a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0] };
}
pub inline fn unit(a: V) V {
    return a / splat(@max(length(a), 1e-12));
}
pub inline fn mix(a: anytype, b: @TypeOf(a), t: f32) @TypeOf(a) {
    return if (@TypeOf(a) == V) a + (b - a) * splat(t) else a + (b - a) * t;
}
pub inline fn clamp01(x: f32) f32 {
    return @min(1, @max(0, x));
}
/// 0 at a, 1 at b, smooth in between; b may be below a.
pub inline fn step(a: f32, b: f32, x: f32) f32 {
    const t = clamp01((x - a) / (b - a));
    return t * t * (3 - 2 * t);
}
pub inline fn bell(x: f32) f32 {
    return @exp(-x * x);
}
pub inline fn float(x: anytype) f32 {
    return @floatFromInt(x);
}

/// Catmull-Rom through four values, t in 0..1 between b and c.
pub fn catmull(comptime T: type, a: T, b: T, c: T, d: T, t: f32) T {
    const w = [4]f32{ t * (-0.5 + t * (1 - 0.5 * t)), 1 + t * t * (-2.5 + 1.5 * t), t * (0.5 + t * (2 - 1.5 * t)), t * t * (-0.5 + 0.5 * t) };
    if (T == V) return a * splat(w[0]) + b * splat(w[1]) + c * splat(w[2]) + d * splat(w[3]);
    return a * w[0] + b * w[1] + c * w[2] + d * w[3];
}

/// Smooth monotone curve through (x, y) knots with rising x (Fritsch-Carlson slopes), flat outside.
pub fn curve(knots: []const [2]f32, x: f32) f32 {
    const n = knots.len;
    if (x <= knots[0][0]) return knots[0][1];
    if (x >= knots[n - 1][0]) return knots[n - 1][1];
    var i: usize = 0;
    while (x > knots[i + 1][0]) i += 1;
    const h = knots[i + 1][0] - knots[i][0];
    const s = slope(knots, i);
    const m0 = if (i == 0) s else tangent(slope(knots, i - 1), s);
    const m1 = if (i + 2 == n) s else tangent(s, slope(knots, i + 1));
    const t = (x - knots[i][0]) / h;
    const u = 1 - t;
    return u * u * ((1 + 2 * t) * knots[i][1] + t * h * m0) + t * t * ((3 - 2 * t) * knots[i + 1][1] - u * h * m1);
}
fn slope(knots: []const [2]f32, i: usize) f32 {
    return (knots[i + 1][1] - knots[i][1]) / (knots[i + 1][0] - knots[i][0]);
}
fn tangent(a: f32, b: f32) f32 {
    return if (a * b <= 0) 0 else 2 * a * b / (a + b);
}

/// A part under construction. Everything lives in the arena until finish() copies it out.
pub const Mesh = struct {
    arena: Allocator,
    pos: std.ArrayList(V) = .empty,
    normal: []V = &.{},
    uv: std.ArrayList([2]f32) = .empty,
    aux: std.ArrayList(f32) = .empty,
    head_weight: std.ArrayList(f32) = .empty,
    ao: []f32 = &.{},
    tris: std.ArrayList([3]u32) = .empty,
    /// Vertices at one place that must share a normal although their uv differs: the first of them, and another.
    welds: std.ArrayList([2]u32) = .empty,
    morphs: std.ArrayList(types.Morph) = .empty,

    pub fn vertex(m: *Mesh, p: V, uv: [2]f32, aux: f32) !u32 {
        try m.pos.append(m.arena, p);
        try m.uv.append(m.arena, uv);
        try m.aux.append(m.arena, aux);
        try m.head_weight.append(m.arena, 1);
        return @intCast(m.pos.items.len - 1);
    }

    pub fn triangle(m: *Mesh, a: u32, b: u32, c: u32) !void {
        if (a != b and b != c and c != a) try m.tris.append(m.arena, .{ a, b, c });
    }

    /// Counter-clockwise corners, split along the shorter diagonal.
    pub fn quad(m: *Mesh, a: u32, b: u32, c: u32, d: u32) !void {
        const p = m.pos.items;
        if (length(p[a] - p[c]) <= length(p[b] - p[d])) {
            try m.triangle(a, b, c);
            try m.triangle(a, c, d);
        } else {
            try m.triangle(a, b, d);
            try m.triangle(b, c, d);
        }
    }

    pub fn computeNormals(m: *Mesh) !void {
        m.normal = try m.arena.alloc(V, m.pos.items.len);
        @memset(m.normal, splat(0));
        const p = m.pos.items;
        for (m.tris.items) |t| {
            const n = cross(p[t[1]] - p[t[0]], p[t[2]] - p[t[0]]);
            for (t) |i| m.normal[i] += n;
        }
        for (m.welds.items) |w| m.normal[w[0]] += m.normal[w[1]];
        for (m.welds.items) |w| m.normal[w[1]] = m.normal[w[0]];
        for (m.normal) |*n| n.* = unit(n.*);
    }

    /// One offset per vertex; welded vertices move together with the first of the pair. Stored as a single range per channel, because deform.zig rebuilds the normals once per morph.
    pub fn morph(m: *Mesh, gpa: Allocator, channel: types.Channel, delta: []V) !void {
        for (m.welds.items) |w| delta[w[1]] = delta[w[0]];
        const still = 0.004; // mm
        var first: usize = 0;
        var end = delta.len;
        while (first < end and length(delta[first]) <= still) first += 1;
        while (end > first and length(delta[end - 1]) <= still) end -= 1;
        if (first == end) return;
        const out = try gpa.alloc([3]f32, end - first);
        for (out, delta[first..end]) |*o, d| o.* = if (length(d) <= still) @splat(0) else d;
        try m.morphs.append(m.arena, .{ .channel = channel, .first = @intCast(first), .delta = out });
    }

    pub fn finish(m: *Mesh, gpa: Allocator, material: types.Material) !types.Part {
        const n = m.pos.items.len;
        const vertices = try gpa.alloc(types.Vertex, n);
        const statics = try gpa.alloc(types.Static, n);
        for (vertices, statics, 0..) |*v, *s, i| {
            v.* = .{ .pos = m.pos.items[i], .normal = m.normal[i] };
            s.* = .{ .uv = m.uv.items[i], .ao = if (m.ao.len > 0) m.ao[i] else 1, .aux = m.aux.items[i] };
        }
        const indices = try gpa.alloc(u32, m.tris.items.len * 3);
        for (m.tris.items, 0..) |t, i| indices[i * 3 ..][0..3].* = t;
        return .{
            .material = material,
            .vertices = vertices,
            .statics = statics,
            .indices = indices,
            .head_weight = try gpa.dupe(f32, m.head_weight.items),
            .morphs = try gpa.dupe(types.Morph, m.morphs.items),
        };
    }
};
