// Copyright (C) 2026 David Dalcu. Part of super-real, AGPL-3.0 with a credit clause, see NOTICE.
//! Eyeballs with their cornea, and what the lids carry with them: the shade they cast on the eye, the pink inner corner and
//! the tears.
const std = @import("std");
const types = @import("types.zig");
const base = @import("mesh_base.zig");
const gnm = @import("gnm.zig");
const camera = @import("camera.zig");
const V = base.V;
const splat = base.splat;
const float = base.float;
const edge = gnm.lid_edge;
const Lid = [gnm.eye_columns][gnm.eye_rows]u32;

const around = 40;
/// Ring angles from the gaze, denser where the cornea meets the white.
const ring_knots = [_][2]f32{ .{ 0, 0 }, .{ 8, 26 }, .{ 13, 33 }, .{ 20, 62 }, .{ ring_count, 112 } };
const ring_count = 25;

/// Both eyeballs in one part, looking along +z.
pub fn balls(arena: base.Allocator) !base.Mesh {
    var m = base.Mesh{ .arena = arena };
    for (types.eye_center) |center| {
        const pole = try m.vertex(@as(V, center) + V{ 0, 0, eyeball(0) }, .{ 0, 0 }, 0);
        for (1..ring_count + 1) |r| {
            const off = base.curve(&ring_knots, float(r)) * base.deg;
            for (0..around) |i| {
                const turn = std.math.tau * float(i) / around;
                const d = V{ @sin(off) * @cos(turn), @sin(off) * @sin(turn), @cos(off) };
                _ = try m.vertex(@as(V, center) + d * splat(eyeball(off)), .{ d[0], d[1] }, 0);
            }
        }
        for (0..around) |i| {
            const j = (i + 1) % around;
            const first = pole + 1;
            try m.triangle(pole, first + @as(u32, @intCast(i)), first + @as(u32, @intCast(j)));
            for (0..ring_count - 1) |r| {
                const a: u32 = @intCast(first + r * around);
                const b = a + around;
                const p: u32 = @intCast(i);
                const q: u32 = @intCast(j);
                try m.quad(a + p, b + p, b + q, a + q);
            }
        }
    }
    try m.computeNormals();
    return m;
}

/// Position about the center of an eye: angle to the side, angle up, distance.
pub const Orb = struct {
    side: f32,
    up: f32,
    far: f32,
    pub fn from(eye: usize, p: V) Orb {
        const q = p - @as(V, types.eye_center[eye]);
        const far = base.length(q);
        return .{ .side = std.math.atan2(q[0], q[2]), .up = std.math.asin(q[1] / far), .far = far };
    }
    pub fn point(o: Orb, eye: usize) V {
        return @as(V, types.eye_center[eye]) + V{ @sin(o.side) * @cos(o.up), @sin(o.up), @cos(o.side) * @cos(o.up) } * splat(o.far);
    }
};
/// Distance from the eye center to the eyeball surface, `off` radians from the gaze. The cornea is the smaller sphere in front.
pub fn eyeball(off: f32) f32 {
    const cornea = struct {
        const radius = 7.8;
        const at = 5.35;
    };
    const s = cornea.at * @sin(off);
    if (@cos(off) <= 0 or s >= cornea.radius) return types.eye_radius;
    return @max(types.eye_radius, cornea.at * @cos(off) + @sqrt(cornea.radius * cornea.radius - s * s));
}
pub fn offGaze(o: Orb) f32 {
    return std.math.acos(@cos(o.side) * @cos(o.up));
}

/// What a vertex of the tear part belongs to, in Static.aux.
const Kind = enum(u32) { film, shade, flesh };
pub const Tears = struct {
    mesh: base.Mesh,
    /// The skin vertex that carries each vertex, so everything here follows the lids.
    lid: []const u32,
};
/// Drawn without depth writes, so the order counts: shade, then flesh, then tears.
pub fn tears(arena: base.Allocator, head: *const gnm.Skin) !Tears {
    var b = Builder{ .mesh = .{ .arena = arena }, .at = head.mesh.pos.items };
    for (&head.eyes, 0..) |*lids, eye| {
        try b.shade(eye, &lids[1]);
        try b.rim(eye, &lids[0]);
        try b.film(eye, &lids[0]);
        try b.corner(eye, &lids[0]);
    }
    try b.mesh.computeNormals();
    return .{ .mesh = b.mesh, .lid = b.lid.items };
}

const Builder = struct {
    mesh: base.Mesh,
    lid: std.ArrayList(u32) = .empty,
    at: []const V,

    fn add(b: *Builder, p: V, uv: [2]f32, kind: Kind, lid: u32) !void {
        _ = try b.mesh.vertex(p, uv, float(@backingInt(kind)));
        try b.lid.append(b.mesh.arena, lid);
    }
    /// Joins the last `rows` x `cols` vertices, facing the viewer when columns run to the right and rows upward.
    fn join(b: *Builder, rows: usize, cols: usize, flip: bool) !void {
        const first = b.mesh.pos.items.len - rows * cols;
        for (0..rows - 1) |r| for (0..cols - 1) |c| {
            const i: u32 = @intCast(first + r * cols + c);
            const n: u32 = @intCast(cols);
            if (flip) try b.mesh.quad(i, i + n, i + n + 1, i + 1) else try b.mesh.quad(i, i + 1, i + n + 1, i + n);
        };
    }

    /// How far a column lies along the slit, 0 at the outer corner to 1 at the inner one.
    fn place(b: *const Builder, eye: usize, lid: *const Lid, column: usize) f32 {
        const first = b.at[lid[0][edge]][0];
        const last = b.at[lid[lid.len - 1][edge]][0];
        const share = (b.at[lid[column][edge]][0] - first) / (last - first);
        return if (eye == 0) share else 1 - share;
    }

    /// A sheet hanging from the upper lid over the eyeball. The vertex shader lays it onto the eye as it turns.
    /// uv = 0 at the outer corner to 1 at the inner one, mm below the lid.
    fn shade(b: *Builder, eye: usize, lid: *const Lid) !void {
        const rows = 11;
        for (0..rows) |r| for (lid, 0..) |ids, i| {
            const below = -4.5 + 10 * float(r) / (rows - 1);
            var o = Orb.from(eye, seen(eye, b.at[ids[edge]]));
            o.up -= below / types.eye_radius;
            o.far = eyeball(offGaze(o)) + 0.08;
            try b.add(o.point(eye), .{ b.place(eye, lid, i), below }, .shade, ids[edge]);
        };
        try b.join(rows, lid.len, true);
    }

    /// The place on the eyeball right behind a lid edge, as the camera of the front photo sees it.
    fn seen(eye: usize, lid: V) V {
        const p = lid - @as(V, types.eye_center[eye]);
        const away = base.unit(lid - camera.restPosition());
        const along = base.dot(p, away);
        const inside = along * along - base.dot(p, p) + types.eye_radius * types.eye_radius;
        return lid - away * splat(along + @sqrt(@max(0, inside)));
    }

    /// The moist pink edge of the lower lid, lying over its skin. uv.y = how much it covers.
    fn rim(b: *Builder, eye: usize, lid: *const Lid) !void {
        const cover = [_]f32{ 1, 1, 0.8, 0.17, 0 };
        for (cover, 0..) |c, r| for (lid, 0..) |ids, i| {
            const v = ids[cover.len - 1 - r];
            const out = base.unit(b.at[v] - @as(V, types.eye_center[eye]));
            try b.add(b.at[v] + (out + V{ 0, 0.5, 0 }) * splat(0.05), .{ b.place(eye, lid, i), c }, .flesh, v);
        };
        try b.join(cover.len, lid.len, true);
    }

    /// The caruncle and the drops beside it, on the line where the lids meet.
    fn corner(b: *Builder, eye: usize, lid: *const Lid) !void {
        const Spot = struct { mm: f32, wide: f32, high: f32, kind: Kind };
        // From the inner corner toward the iris, read off the front photo.
        const spots = [2][3]Spot{
            .{ .{ .mm = 3.7, .wide = 1.5, .high = 0.62, .kind = .flesh }, .{ .mm = 3.6, .wide = 1.0, .high = 0.3, .kind = .film }, .{ .mm = 7.1, .wide = 0.36, .high = 0.36, .kind = .film } },
            .{ .{ .mm = 3.0, .wide = 1.5, .high = 0.62, .kind = .flesh }, .{ .mm = 2.9, .wide = 1.0, .high = 0.3, .kind = .film }, .{ .mm = 4.8, .wide = 0.36, .high = 0.36, .kind = .film } },
        };
        for (spots[eye]) |spot| {
            var left = spot.mm;
            var k: usize = 1;
            const at = while (true) : (k += 1) { // walk along the lid
                const from = b.at[inner(lid, eye, k - 1)];
                const to = b.at[inner(lid, eye, k)];
                const step = base.length(to - from);
                if (left < step or k + 1 == lid.len) break .{ .p = base.mix(from, to, left / step), .along = base.unit(to - from), .lid = inner(lid, eye, k) };
                left -= step;
            };
            const out = base.unit(camera.restPosition() - at.p);
            const up = base.unit(base.cross(out, at.along)) * splat(if (eye == 0) -1 else 1);
            try b.dome(at.p + up * splat(0.15) + out * splat(0.1), .{ at.along * splat(spot.wide), up * splat(spot.high), out * splat(@min(spot.high, 0.45)) }, spot.kind, at.lid);
        }
    }
    /// Lid vertices counted from the inner corner.
    fn inner(lid: *const Lid, eye: usize, k: usize) u32 {
        return lid[if (eye == 0) lid.len - 1 - k else k][edge];
    }
    /// The front half of an ellipsoid. uv.y = 1 in the middle, 0 at the outline.
    fn dome(b: *Builder, center: V, axes: [3]V, kind: Kind, lid: u32) !void {
        const rings = 4;
        const cols = 13;
        const right_handed = base.dot(base.cross(axes[0], axes[1]), axes[2]) > 0;
        const top: u32 = @intCast(b.mesh.pos.items.len);
        try b.add(center + axes[2], .{ 1, 1 }, kind, lid);
        for (1..rings + 1) |r| for (0..cols) |c| {
            const off = std.math.pi / 2.0 * float(r) / rings;
            const turn = std.math.tau * float(c) / (cols - 1);
            const p = center + axes[0] * splat(@sin(off) * @cos(turn)) + axes[1] * splat(@sin(off) * @sin(turn)) + axes[2] * splat(@cos(off));
            try b.add(p, .{ 1, @cos(off) }, kind, lid);
        };
        try b.join(rings, cols, right_handed);
        for (1..cols) |c| {
            const i = top + @as(u32, @intCast(c));
            if (right_handed) try b.mesh.triangle(top, i, i + 1) else try b.mesh.triangle(top, i + 1, i);
        }
    }

    /// The bead of tears along the lower lid. uv.x = how much it shines, uv.y = 0 on the lid to 0.5 in its middle to 0 on the eye.
    fn film(b: *Builder, eye: usize, lid: *const Lid) !void {
        const across = 6;
        for (lid, 0..) |ids, i| {
            const from = b.at[ids[edge + 2]];
            var o = Orb.from(eye, from);
            const ball = eyeball(offGaze(o));
            // It ends where the lid leaves the eyeball.
            const share = b.place(eye, lid, i);
            const ends = base.clamp01(6.5 * @min(share, 1 - share)) * base.step(1.2, 0.5, o.far - ball);
            o.up += 0.28 / 12.5 * ends;
            o.far = eyeball(offGaze(o)) + 0.04;
            for (0..across) |k| {
                const t = float(k) / (across - 1);
                const bulge = V{ 0, 0.4, 0.9 } * splat(0.1 * @sin(std.math.pi * t) * ends);
                try b.add(base.mix(from, o.point(eye), t) + bulge, .{ 0.1, @min(t, 1 - t) * ends }, .film, ids[edge + 2]);
            }
        }
        try b.join(lid.len, across, true);
    }
};
