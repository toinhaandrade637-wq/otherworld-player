// Copyright (C) 2026 David Dalcu. Part of super-real, AGPL-3.0 with a credit clause, see NOTICE.
//! Biker jacket, T-shirt and snap studs in rest pose, baked from the scan of the front photo.
const std = @import("std");
const types = @import("types.zig");
const base = @import("mesh_base.zig");
const V = base.V;

const Packed = extern struct { pos: [3]i16, normal: [3]i16, uv: [2]u16 };

pub fn build(gpa: std.mem.Allocator) ![]types.Part {
    const parts = try gpa.alloc(types.Part, 3);
    var data: []const u8 = @embedFile("clothes.bin");
    for (parts, [_]types.Material{ .leather, .shirt, .metal }) |*part, material| {
        const count = std.mem.readInt(u32, data[0..4], .little);
        const index_count = std.mem.readInt(u32, data[4..8], .little);
        const packed_vertices = std.mem.bytesAsSlice(Packed, data[8..][0 .. count * @sizeOf(Packed)]);
        const packed_indices = std.mem.bytesAsSlice(u16, data[8 + count * @sizeOf(Packed) ..][0 .. index_count * 2]);
        data = data[8 + count * @sizeOf(Packed) + index_count * 2 ..];

        const vertices = try gpa.alloc(types.Vertex, count);
        const statics = try gpa.alloc(types.Static, count);
        const weights = try gpa.alloc(f32, count);
        for (packed_vertices, vertices, statics, weights) |p, *v, *s, *w| {
            const pos: V = @floatFromInt(@as(@Vector(3, i16), p.pos));
            const normal: V = @floatFromInt(@as(@Vector(3, i16), p.normal));
            const uv: @Vector(2, f32) = @floatFromInt(@as(@Vector(2, u16), p.uv));
            v.* = .{ .pos = pos / base.splat(50), .normal = base.unit(normal) };
            s.* = .{ .uv = uv / @as(@Vector(2, f32), @splat(65535)), .ao = 1, .aux = 0 };
            w.* = neckFollow(v.pos);
        }
        const indices = try gpa.alloc(u32, index_count);
        for (packed_indices, indices) |i, *o| o.* = i;
        part.* = .{ .material = material, .vertices = vertices, .statics = statics, .indices = indices, .head_weight = weights };
    }
    return parts;
}

/// Share of the head's motion that cloth picks up: that of the skin (gnm.zig) where it touches, nothing further out.
fn neckFollow(p: V) f32 {
    const reach = std.math.hypot(p[0] - 4.9, p[2] + 92) - 70; // from a neck of 70 mm radius, as in the photos
    return base.step(-190, -108, p[1] + 0.35 * (p[2] + 35)) * base.step(24, 3, reach);
}
