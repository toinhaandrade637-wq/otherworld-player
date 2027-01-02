// Copyright (C) 2026 David Dalcu. Part of super-real, AGPL-3.0 with a credit clause, see NOTICE.
//! Teeth, gums, tongue, cheeks and throat.
//!
//! Static.ao is the light a vertex gets through the lips when the mouth is wide open. The whole part of Static.aux is the tissue
//! below, and its fraction half the share of that light that is left when the lips are a few mm apart. The shader blends the two
//! by the gap between the lips, down to black where they touch.
const std = @import("std");
const base = @import("mesh_base.zig");
const types = @import("types.zig");
const V = base.V;
const float = base.float;
const splat = base.splat;
const curve = base.curve;
const step = base.step;
const bell = base.bell;
const mix = base.mix;

const cheek = 0;
const gums = 1;
const tongue = 2;
const teeth = 3;

const Knots = []const [2]f32;
/// Outline of a tooth from the gum line (0) to the biting edge (1).
const Shape = struct {
    /// Share of the half width on the side toward the middle of the face and on the far side. Neighbors touch where it is 1.
    near: Knots,
    far: Knots,
    /// Outer face in mm, and share of the depth.
    face: Knots,
    depth: Knots,
};
const front_face: Knots = &.{ .{ -0.2, -1.0 }, .{ 0, -0.45 }, .{ 0.16, 0 }, .{ 0.4, 0.05 }, .{ 0.75, -0.35 }, .{ 1, -0.95 } };
const front_depth: Knots = &.{ .{ -0.2, 0.92 }, .{ 0, 0.95 }, .{ 0.2, 0.95 }, .{ 0.5, 0.6 }, .{ 0.8, 0.36 }, .{ 0.96, 0.27 }, .{ 1, 0.17 } };
const back_face: Knots = &.{ .{ -0.2, -0.9 }, .{ 0, -0.5 }, .{ 0.25, 0 }, .{ 0.6, -0.15 }, .{ 0.9, -0.9 }, .{ 1, -1.6 } };
const back_depth: Knots = &.{ .{ -0.2, 0.82 }, .{ 0, 0.88 }, .{ 0.35, 1 }, .{ 0.7, 0.95 }, .{ 0.9, 0.8 }, .{ 1, 0.62 } };
const central = Shape{
    .near = &.{ .{ -0.2, 0.68 }, .{ 0, 0.79 }, .{ 0.35, 0.92 }, .{ 0.7, 1 }, .{ 0.93, 0.985 }, .{ 0.975, 0.93 }, .{ 1, 0.8 } },
    .far = &.{ .{ -0.2, 0.66 }, .{ 0, 0.77 }, .{ 0.35, 0.92 }, .{ 0.62, 1 }, .{ 0.87, 0.98 }, .{ 0.93, 0.94 }, .{ 0.975, 0.85 }, .{ 1, 0.68 } },
    .face = front_face,
    .depth = front_depth,
};
const lateral = Shape{
    .near = &.{ .{ -0.2, 0.62 }, .{ 0, 0.74 }, .{ 0.4, 0.94 }, .{ 0.66, 1 }, .{ 0.87, 0.97 }, .{ 0.93, 0.93 }, .{ 0.975, 0.83 }, .{ 1, 0.64 } },
    .far = &.{ .{ -0.2, 0.62 }, .{ 0, 0.74 }, .{ 0.4, 0.95 }, .{ 0.58, 1 }, .{ 0.79, 0.97 }, .{ 0.87, 0.92 }, .{ 0.93, 0.84 }, .{ 0.975, 0.7 }, .{ 1, 0.5 } },
    .face = front_face,
    .depth = front_depth,
};
/// Worn blunt.
const canine = Shape{
    .near = &.{ .{ -0.2, 0.58 }, .{ 0, 0.68 }, .{ 0.4, 0.9 }, .{ 0.65, 1 }, .{ 0.79, 0.98 }, .{ 0.87, 0.92 }, .{ 0.93, 0.82 }, .{ 0.975, 0.66 }, .{ 1, 0.46 } },
    .far = &.{ .{ -0.2, 0.58 }, .{ 0, 0.68 }, .{ 0.4, 0.92 }, .{ 0.6, 1 }, .{ 0.79, 0.95 }, .{ 0.87, 0.87 }, .{ 0.93, 0.76 }, .{ 0.975, 0.6 }, .{ 1, 0.42 } },
    .face = &.{ .{ -0.2, -0.8 }, .{ 0, -0.2 }, .{ 0.2, 0.35 }, .{ 0.5, 0.35 }, .{ 0.8, -0.2 }, .{ 1, -0.9 } },
    .depth = &.{ .{ -0.2, 0.95 }, .{ 0, 1 }, .{ 0.3, 0.95 }, .{ 0.65, 0.68 }, .{ 0.9, 0.38 }, .{ 1, 0.24 } },
};
/// Lower incisors: narrow neck, and an edge ground flat by the upper ones.
const peg = Shape{
    .near = &.{ .{ -0.2, 0.52 }, .{ 0, 0.66 }, .{ 0.2, 0.82 }, .{ 0.45, 0.94 }, .{ 0.75, 1 }, .{ 0.95, 0.985 }, .{ 1, 0.9 } },
    .far = &.{ .{ -0.2, 0.52 }, .{ 0, 0.66 }, .{ 0.2, 0.82 }, .{ 0.45, 0.95 }, .{ 0.72, 1 }, .{ 0.93, 0.97 }, .{ 1, 0.84 } },
    .face = front_face,
    .depth = &.{ .{ -0.2, 0.92 }, .{ 0, 0.95 }, .{ 0.2, 0.95 }, .{ 0.5, 0.62 }, .{ 0.8, 0.4 }, .{ 0.96, 0.33 }, .{ 1, 0.27 } },
};
const premolar = Shape{
    .near = &.{ .{ -0.2, 0.66 }, .{ 0, 0.75 }, .{ 0.5, 0.97 }, .{ 0.68, 1 }, .{ 0.88, 0.86 }, .{ 1, 0.62 } },
    .far = &.{ .{ -0.2, 0.66 }, .{ 0, 0.75 }, .{ 0.5, 0.97 }, .{ 0.65, 1 }, .{ 0.88, 0.85 }, .{ 1, 0.6 } },
    .face = back_face,
    .depth = back_depth,
};
const molar = Shape{
    .near = &.{ .{ -0.2, 0.76 }, .{ 0, 0.84 }, .{ 0.5, 0.98 }, .{ 0.66, 1 }, .{ 0.9, 0.93 }, .{ 1, 0.8 } },
    .far = &.{ .{ -0.2, 0.74 }, .{ 0, 0.82 }, .{ 0.5, 0.97 }, .{ 0.62, 1 }, .{ 0.9, 0.9 }, .{ 1, 0.76 } },
    .face = back_face,
    .depth = back_depth,
};

/// One dental arch. Seen from above, the places where the teeth touch lie on an ellipse with its front at (0, front).
const Arch = struct {
    /// 1 hangs from the skull, -1 stands on the jaw.
    up: f32,
    front: f32,
    half_width: f32,
    depth: f32,
    /// Height of the biting edge of the front teeth, and how much higher each tooth ends.
    edge: f32,
    rise: [7]f32,
    shapes: [7]Shape,
    /// Width, height and front to back size of the teeth from the middle outward.
    size: [7][3]f32,

    fn at(a: Arch, turn: f32) V {
        return .{ a.half_width * @sin(turn), 0, a.front - a.depth * (1 - @cos(turn)) };
    }
    fn outward(a: Arch, turn: f32) V {
        return base.unit(V{ a.depth * @sin(turn), 0, a.half_width * @cos(turn) });
    }
    /// The turn after walking mm along the arch.
    fn walk(a: Arch, mm: f32) f32 {
        const parts = 64;
        var turn: f32 = 0;
        for (0..parts) |_| turn += mm / parts / base.length(V{ a.half_width * @cos(turn), 0, a.depth * @sin(turn) });
        return turn;
    }
};
// Sizes and places measured in pictures of his open mouth.
const upper = Arch{
    .up = 1,
    .front = 15.2,
    .half_width = 23.8,
    .depth = 43,
    .edge = -75.4,
    .rise = .{ 0, 0.8, 1, 2, 2.4, 2.6, 2.6 },
    .shapes = .{ central, lateral, canine, premolar, premolar, molar, molar },
    .size = .{ .{ 8.3, 9.4, 7 }, .{ 6.4, 8.2, 6.2 }, .{ 7.3, 9, 8 }, .{ 7, 7.4, 9 }, .{ 6.8, 6.8, 9 }, .{ 10, 6.6, 11 }, .{ 9, 6.4, 11 } },
};
const lower = Arch{
    .up = -1,
    .front = 12.9,
    .half_width = 23,
    .depth = 43,
    .edge = -71.5,
    .rise = .{ 0, 0.1, 0.7, 1.4, 1.9, 2.2, 2.2 },
    .shapes = .{ peg, peg, canine, premolar, premolar, molar, molar },
    .size = .{ .{ 5.2, 7, 6 }, .{ 5.6, 7, 6.2 }, .{ 6.6, 7.4, 7.6 }, .{ 6.9, 6.8, 7.8 }, .{ 7, 6.6, 8.2 }, .{ 10.8, 7.2, 10.4 }, .{ 10, 6.8, 10 } },
};

/// One tooth in place. Local x runs away from the middle of the face, y from the biting edge to the root, z out of the mouth.
const Crown = struct {
    kind: usize,
    index: f32,
    shape: Shape,
    size: [3]f32,
    at: V,
    across: V,
    out: V,
    up: f32,
    turn: [2]f32,
    lean: f32,

    /// `slot` counts along the arch from the viewer's left, 0 to 13.
    fn init(arch: Arch, slot: usize) Crown {
        const side: f32 = if (slot < 7) -1 else 1;
        const kind = if (slot < 7) 6 - slot else slot - 7;
        var mm = arch.size[kind][0] / 2;
        for (arch.size[0..kind]) |s| mm += s[0];
        const turn = arch.walk(side * mm);
        const out = arch.outward(turn);
        // An even row, but no two teeth of a man of 65 stand quite the same way.
        const index = float(slot) + @as(f32, if (arch.up < 0) 14 else 0);
        const rot = 0.05 * @sin(index * 2.4 + 1);
        const short = 0.2 * @sin(index * 4.1);
        const size = arch.size[kind];
        const bulge = size[2] * curve(arch.shapes[kind].depth, 0.7) / 2;
        return .{
            .kind = kind,
            .index = index,
            .shape = arch.shapes[kind],
            .size = size,
            .at = arch.at(turn) + out * splat(bulge + 0.2 * @sin(index * 5.3 + 2)) + V{ 0, arch.edge + arch.rise[kind] + arch.up * short, 0 },
            .across = V{ out[2], 0, -out[0] } * splat(side),
            .out = out,
            .up = arch.up,
            .turn = .{ @cos(rot), @sin(rot) },
            .lean = 0.035 + 0.035 * @sin(index * 3.3),
        };
    }
    fn place(c: Crown, x: f32, y: f32, z: f32) V {
        const slant = c.lean * (y - c.size[1] * 0.35);
        return c.at + c.across * splat(x * c.turn[0] - z * c.turn[1] + slant) + c.out * splat(x * c.turn[1] + z * c.turn[0]) + V{ 0, c.up * y, 0 };
    }
    /// Exponents that flatten the round cross section.
    fn flat(c: Crown) [2]f32 {
        return if (c.kind < 3) .{ 0.78, 0.86 } else .{ 0.72, 0.8 };
    }
    /// Half width toward the side of x. Neighbors overlap by a hair, so no light passes where they touch.
    fn half(c: Crown, x: f32, v: f32) f32 {
        return c.size[0] / 2 * curve(if (x < 0) c.shape.near else c.shape.far, v) + 0.06;
    }
    /// Middle of the tooth at x (-1..1), which bows back toward both sides, and half its depth.
    fn core(c: Crown, x: f32, v: f32) [2]f32 {
        const thick = c.size[2] * curve(c.shape.depth, v) / 2;
        return .{ curve(c.shape.face, v) - 0.55 * x * x - thick, thick };
    }
    /// Surface at height v and angle a around the tooth, pulled toward the middle by `in`.
    fn point(c: Crown, v: f32, a: f32, in: f32) V {
        const x = squash(@cos(a), c.flat()[0]) * in;
        const z = squash(@sin(a), c.flat()[1]) * in;
        const mid = c.core(x, v);
        return c.place(x * c.half(x, v), c.size[1] * (1 - v) + c.bite(x, z) * step(0.5, 1, v), mid[0] + z * mid[1]);
    }
    /// The outer (1) or inner (-1) surface x mm from the middle at height v.
    fn surface(c: Crown, facing: f32, x: f32, v: f32) f32 {
        const t = @min(1, @abs(x) / c.half(x, v));
        const cos = std.math.pow(f32, t, 1 / c.flat()[0]);
        const mid = c.core(t, v);
        return mid[0] + facing * mid[1] * std.math.pow(f32, 1 - cos * cos, c.flat()[1] / 2);
    }
    /// How far the biting surface lies below its highest point.
    fn bite(c: Crown, x: f32, z: f32) f32 {
        // Lower back teeth are worn into one slope down to the tongue. Two rows of cusps would look like a second row of teeth.
        if (c.up < 0 and c.kind > 2) return 1.8 * step(0.6, -1, z) + 0.4 * x * x;
        return switch (c.kind) {
            0, 1 => 0.1 * @sin(3 * x + c.index) + 0.15 * x * x + (if (c.up < 0) 0.45 * z else 0.55 * (1 - z)),
            2 => 0.7 * x * x + 0.15 * (1 - z),
            3, 4 => 1.5 * bell(z / 0.34) + 0.8 * x * x + 0.5 * step(0, -1, z),
            else => 1.4 * bell(z / 0.3) + 0.9 * bell((x + 0.05) / 0.2) + 0.5 * x * x * x * x,
        };
    }

    fn build(c: Crown, m: *base.Mesh) !void {
        const cutting = [_][2]f32{ .{ -0.15, 1 }, .{ 0, 1 }, .{ 0.09, 1 }, .{ 0.19, 1 }, .{ 0.31, 1 }, .{ 0.44, 1 }, .{ 0.57, 1 }, .{ 0.69, 1 }, .{ 0.79, 1 }, .{ 0.87, 1 }, .{ 0.93, 1 }, .{ 0.975, 1 }, .{ 1, 1 } };
        const chewing = [_][2]f32{ .{ -0.15, 1 }, .{ 0, 1 }, .{ 0.16, 1 }, .{ 0.36, 1 }, .{ 0.56, 1 }, .{ 0.74, 1 }, .{ 0.89, 1 }, .{ 1, 1 }, .{ 1, 0.66 }, .{ 1, 0.32 } };
        const rings: []const [2]f32 = if (c.kind < 3) &cutting else &chewing;
        const loop: u32 = if (c.kind < 3) 24 else 18;
        const first: u32 = @intCast(m.pos.items.len);
        for (rings) |ring| for (0..loop) |i| {
            const a = std.math.tau * float(i) / float(loop);
            _ = try m.vertex(c.point(ring[0], a, ring[1]), .{ c.index + 0.5 + 0.48 * squash(@cos(a), c.flat()[0]) * ring[1], @max(0, ring[0]) }, teeth);
        };
        const cap = try m.vertex(c.point(1, 0, 0), .{ c.index + 0.5, 1 }, teeth);
        const mirrored = c.up * c.across[0] < 0;
        for (0..rings.len) |r| for (0..loop) |i| {
            const a = first + @as(u32, @intCast(r)) * loop + @as(u32, @intCast(i));
            const b = first + @as(u32, @intCast(r)) * loop + (@as(u32, @intCast(i)) + 1) % loop;
            const last = r + 1 == rings.len;
            const d = if (last) cap else a + loop;
            const e = if (last) cap else b + loop;
            if (mirrored) try m.quad(b, a, d, e) else try m.quad(a, b, e, d);
        };
    }
};
fn squash(x: f32, power: f32) f32 {
    return std.math.sign(x) * std.math.pow(f32, @abs(x), power);
}

pub const Mouth = struct {
    mesh: base.Mesh,
    /// Per vertex: 1 moves with the jaw, 0 stays with the skull.
    jaw: []const f32,

    /// Opens it along with the skin.
    pub fn swing(m: *Mouth, gpa: base.Allocator) !void {
        const delta = try m.mesh.arena.alloc(V, m.jaw.len);
        for (delta, m.mesh.pos.items, m.jaw) |*d, p, w| d.* = swingJaw(p, w);
        try m.mesh.morph(gpa, .jaw_drop, delta);
    }
};
pub fn build(arena: base.Allocator) !Mouth {
    var m = base.Mesh{ .arena = arena };
    var ends: [2]usize = undefined;
    for ([_]Arch{ upper, lower }, &ends) |arch, *end| {
        var crowns: [14]Crown = undefined;
        for (&crowns, 0..) |*c, slot| {
            c.* = .init(arch, slot);
            try c.build(&m);
        }
        try gum(&m, &crowns);
        end.* = m.pos.items.len;
    }
    try buildTongue(&m);
    try buildCheeks(&m);
    try m.computeNormals();

    const jaw = try arena.alloc(f32, m.pos.items.len);
    m.ao = try arena.alloc(f32, m.pos.items.len);
    for (jaw, m.ao, m.aux.items, m.pos.items, m.normal, 0..) |*w, *ao, *aux, p, n, i| {
        w.* = if (i < ends[0]) 0 else if (i < ends[1]) 1 else if (aux.* == tongue) mix(@as(f32, 0.6), 1, step(-46, -14, p[2])) else step(-58, -84, p[1]);
        const wide = light(p, n, w.*, 0.7, 2.2);
        const narrow = light(p, n, w.*, 0.08, 2.2);
        const outward = base.unit(V{ p[0] / (upper.half_width * upper.half_width), 0, (p[2] + upper.depth - upper.front) / (upper.depth * upper.depth) });
        var lit: [2]f32 = undefined;
        if (aux.* == teeth) {
            // Teeth pass light on along the row, but shade the sides of their neighbors. The upper lip shades the upper row until a
            // smile pulls it away, and then the upper row shades the lower one.
            const open = (1 - 0.5 * step(0.45, 1, @abs(n[0] * outward[2] - n[2] * outward[0]))) * (if (w.* == 0) step(-28, 3, p[2]) else bell(@min(0, p[2] - 3) / 11));
            lit = if (w.* == 0) .{ 0.78 * @sqrt(wide) * open, 2.5 * narrow * open } else .{ 1.35 * @sqrt(wide) * open, 2.4 * narrow * open };
        } else {
            const open: f32 = if (aux.* == gums)
                (if (base.dot(n, outward) > 0) 0.6 / @sqrt(wide + 0.02) else 0.4)
            else if (aux.* == tongue)
                2.6 * step(-36, 4, p[2]) * step(19, 13, @abs(p[0]))
            else
                0.7 * step(-30, 0, p[2]);
            lit = .{ wide * open, narrow * open };
        }
        ao.* = @min(1, lit[0]);
        aux.* += 0.5 * @min(1.9, lit[1] / @max(ao.*, 1e-4));
    }
    return .{ .mesh = m, .jaw = jaw };
}

/// Opening turns the jaw about a line 14 mm in front of the ear canals, while that line itself glides forward and down on the skull.
const hinge = V{ 0, -20, -79 };
const jaw_angle = 0.19;
const jaw_glide = V{ 0, -2, 7 };

/// How far a point that belongs to the jaw moves.
fn swingJaw(p: V, weight: f32) V {
    const c = @cos(jaw_angle * weight);
    const s = @sin(jaw_angle * weight);
    const q = p - hinge;
    return V{ q[0], q[1] * c - q[2] * s, q[2] * c + q[1] * s } - q + jaw_glide * splat(weight);
}

/// Light that reaches a vertex through the opening between the lips, 1 where it sees nothing but the world outside.
/// `lips` is how far each lip pulls back in mm, besides what the jaw does.
fn light(rest: V, normal: V, jaw: f32, open: f32, lips: f32) f32 {
    const p = rest + swingJaw(rest, jaw * open);
    const n = rest + normal + swingJaw(rest + normal, jaw * open) - p;
    const columns = 11;
    const rows = 4;
    const half_width = 26.0;
    var sum: f32 = 0;
    for (0..columns) |i| {
        const s = (2 * float(i) + 1) / columns - 1;
        const x = half_width * s;
        const arc = @sqrt(1 - s * s);
        const middle = V{ x, -72, 20 - 0.0226 * x * x };
        const top = middle + V{ 0, lips * arc, 0 };
        var low = middle - V{ 0, lips * arc, 0 };
        low += swingJaw(low, open * arc);
        const facing = base.unit(V{ 0.045 * x, 0, 1 });
        const area = base.length(top - low) * (2 * half_width / @as(f32, columns * rows));
        for (0..rows) |k| {
            const d = mix(low, top, (float(k) + 0.5) / rows) - p;
            const square = base.dot(d, d);
            // The sky gives more light than the ground, so what looks up is brighter.
            const sky = @max(0.1, 1 + 1.3 * d[1] / @sqrt(square + 1));
            sum += sky * area * @max(0, base.dot(n, d)) * @max(0, base.dot(facing, d)) / (std.math.pi * (square + 1) * (square + 9));
        }
    }
    return @min(1, sum);
}

/// The band around the roots: from the fold behind the lip over the scalloped gum line, between the teeth, to the palate or the
/// floor of the mouth.
fn gum(m: *base.Mesh, crowns: *const [14]Crown) !void {
    // Outer or inner side, mm from the gum line toward the root, mm above the tooth.
    const rows = [_][3]f32{
        .{ 1, 14, 3.2 },      .{ 1, 9, 2.1 },   .{ 1, 5, 1.35 }, .{ 1, 2.6, 1.05 }, .{ 1, 1.1, 0.85 }, .{ 1, 0.3, 0.55 },
        .{ 1, -0.15, -0.35 }, .{ -1, 0, 0.35 }, .{ -1, 1.2, 1 }, .{ -1, 4, 2.2 },   .{ -1, 9, 6 },     .{ -1, 13, 12 },
        .{ -1, 14.5, 18 },
    };
    const cells = 8;
    const first: u32 = @intCast(m.pos.items.len);
    for (0..14 * cells + 1) |i| {
        const slot: usize = @min(i / cells, 13);
        const f = 2 * float(i - slot * cells) / cells - 1;
        for (rows, 0..) |row, r| {
            var p = gumPoint(crowns[slot], f, row);
            if (f == -1 and slot > 0) p = mix(p, gumPoint(crowns[slot - 1], 1, row), 0.5);
            // Both sides meet in the middle.
            if (r + 2 == rows.len) p[0] *= 0.45;
            if (r + 1 == rows.len) p[0] = 0;
            _ = try m.vertex(p, .{ float(i) * 0.1, float(r) * 0.3 }, gums);
        }
    }
    for (0..14 * cells) |i| for (0..rows.len - 1) |r| {
        const a: u32 = @intCast(first + i * rows.len + r);
        const b = a + @as(u32, rows.len);
        if (crowns[0].up > 0) try m.quad(a + 1, b + 1, b, a) else try m.quad(a, b, b + 1, a + 1);
    };
}
/// f runs across the tooth from the viewer's left, -1 to 1.
fn gumPoint(c: Crown, f: f32, row: [3]f32) V {
    const facing, const away, const above = row;
    const u = if (c.across[0] < 0) -f else f;
    // Gum climbs between the teeth, but has pulled back a little with age, which leaves small dark triangles.
    const climb = c.size[1] * @as(f32, if (c.kind >= 3) 0.28 else if (c.up > 0) 0.42 else 0.37) * std.math.pow(f32, @abs(u), 2.3) * step(9, 1, away);
    const y = c.size[1] - climb + away;
    const v = 1 - y / c.size[1];
    const x = u * c.size[0] / 2;
    const recess = 1.5;
    const z = facing * @max(facing * c.surface(facing, x, v), facing * c.surface(facing, 0, v) - recess);
    return c.place(x, y, z + facing * above);
}

/// Lies behind the lower teeth with its tip against them. Rings run around it from the root to the tip.
fn buildTongue(m: *base.Mesh) !void {
    const loop = 26;
    const rings = 22;
    const first: u32 = @intCast(m.pos.items.len);
    for (0..rings + 1) |r| {
        const s = 1 - float(r) / rings;
        const z = mix(@as(f32, 5.2), -52, s * s);
        const half = curve(&.{ .{ -52, 15 }, .{ -36, 17.5 }, .{ -24, 17.5 }, .{ -12, 16.4 }, .{ -5, 14 }, .{ 0, 11 }, .{ 3, 7.8 }, .{ 4.6, 4 }, .{ 5.2, 0.05 } }, z);
        const top = curve(&.{ .{ -52, -78 }, .{ -40, -69.5 }, .{ -26, -67 }, .{ -12, -69 }, .{ -3, -71 }, .{ 2, -73 }, .{ 4, -75 }, .{ 5.2, -78 } }, z);
        const bottom = curve(&.{ .{ -52, -92 }, .{ -12, -88 }, .{ -3, -83 }, .{ 2, -81 }, .{ 5.2, -78.1 } }, z);
        const groove = 1.5 * step(-50, -34, z) * step(2.5, -6, z);
        for (0..loop) |i| {
            const a = std.math.tau * float(i) / loop;
            const x = squash(@cos(a), 0.86);
            const up = squash(@sin(a), 0.8);
            const dents = if (up > 0) groove * 0.8 * bell(x / 0.14) + 0.35 * @sin(z * 0.5 + 4 * x) * step(3, -4, z) else 0;
            const p = V{ x * half + 0.5 * @sin(z * 0.13), mix(bottom, top, 0.5 + 0.5 * up) - dents, z };
            _ = try m.vertex(p, .{ x * half / 10, z / 10 }, tongue);
        }
    }
    try tube(m, first, rings, loop);
}

/// Cheeks and throat, seen from inside. The front end flares out behind the corners of the lips.
fn buildCheeks(m: *base.Mesh) !void {
    const loop = 36;
    // z, half width, top, bottom
    const rings = [_][4]f32{
        .{ -9, 33, -44, -100 },   .{ -4.6, 31, -45, -98 },    .{ -4, 28.2, -46, -97 },  .{ -8, 30.2, -46, -96 }, .{ -15, 32, -46, -95 },
        .{ -24, 33.5, -46, -95 }, .{ -33, 33, -47, -95 },     .{ -40, 28.5, -49, -95 }, .{ -46, 21, -53, -96 },  .{ -52, 15, -58, -98 },
        .{ -58, 11, -62, -100 },  .{ -64, 0.05, -80, -80.1 },
    };
    const first: u32 = @intCast(m.pos.items.len);
    for (rings) |ring| for (0..loop) |i| {
        const a = std.math.tau * float(i) / loop;
        const y = mix(ring[3], ring[2], 0.5 + 0.5 * squash(@sin(a), 0.75));
        const x = squash(@cos(a), 0.6) * ring[1];
        _ = try m.vertex(.{ x, y, ring[0] }, .{ (y + @abs(x)) / 10, ring[0] / 10 }, cheek);
    };
    try tube(m, first, rings.len - 1, loop);
}
/// Joins rings of `loop` vertices. Faces out when the rings run toward the viewer, in when they run away.
fn tube(m: *base.Mesh, first: u32, count: u32, loop: u32) !void {
    for (0..count) |r| for (0..loop) |i| {
        const a = first + @as(u32, @intCast(r)) * loop + @as(u32, @intCast(i));
        const b = first + @as(u32, @intCast(r)) * loop + (@as(u32, @intCast(i)) + 1) % loop;
        try m.quad(a, b, b + loop, a + loop);
    };
}
