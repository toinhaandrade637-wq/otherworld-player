// Modified for Lin Xu: independent geometry, wardrobe, optics and controls.
//! Optional build entry point for the studio portrait. The same main.zig
//! exports, SIMD deformer, live rig and renderer are used for both portraits.
const std = @import("std");
const types = @import("types.zig");
const hair = @import("hair.zig");
const Allocator = std.mem.Allocator;

pub const is_claudia = !@import("builtin").is_test;
pub const has_take = is_claudia and @import("studio_options").performance;
pub const Take = @import("performance.zig").Take;
comptime {
    if (is_claudia) _ = @import("main.zig");
}

pub const Reader = struct {
    data: []const u8,

    pub fn take(self: *Reader, comptime T: type, count: usize) []align(1) const T {
        const bytes = count * @sizeOf(T);
        defer self.data = self.data[bytes..];
        return std.mem.bytesAsSlice(T, self.data[0..bytes]);
    }

    pub fn word(self: *Reader) u32 {
        return self.take(u32, 1)[0];
    }

    fn part(self: *Reader, temp: Allocator) !types.Part {
        const material: types.Material = @fromBackingInt(@intCast(self.word()));
        const count = self.word();
        const indices = try temp.alloc(u32, self.word());
        const shapes = try temp.alloc(types.Morph, self.word());
        const vertices = try temp.alloc(types.Vertex, count);
        const statics = try temp.alloc(types.Static, count);
        const weights = try temp.alloc(f32, count);
        for (vertices, statics, weights) |*v, *s, *w| {
            v.* = self.take(types.Vertex, 1)[0];
            s.* = self.take(types.Static, 1)[0];
            w.* = self.take(f32, 1)[0];
            // All five cap pieces follow the skull, including the
            // return on the bill. Dress and straps stay in body space.
            if (material == .metal and s.aux >= 20) w.* = 1;
            // Studio waterline uses U across the film and two undeformed
            // coordinates along the lid. Reuse its spare V and AO channels.
            if (material == .tear and s.aux == 7) {
                s.ao = v.pos[0];
                s.uv[1] = v.pos[1];
            }
        }
        for (indices, self.take(u16, indices.len)) |*idx, value| idx.* = value;

        for (shapes) |*m| {
            const name = std.mem.sliceTo(self.take(u8, 32), 0);
            const channel = std.meta.stringToEnum(types.Channel, name) orelse return error.UnknownChannel;
            const size = self.word();
            const records = self.take(extern struct { vertex: u16, xyz: [3]i16 }, size);
            const first = records[0].vertex;
            const delta = try temp.alloc([3]f32, records[size - 1].vertex - first + 1);
            @memset(delta, @splat(0));
            for (records) |record| {
                for (&delta[record.vertex - first], record.xyz) |*d, value| d.* = @as(f32, @floatFromInt(value)) / 512;
            }
            m.* = .{ .channel = channel, .first = first, .delta = delta };
        }
        return .{ .material = material, .vertices = vertices, .statics = statics, .indices = indices, .head_weight = weights, .morphs = shapes };
    }
};

const Portrait = struct { parts: []types.Part, lips: [2]u32, hair: hair.Hair };

pub fn build(gpa: Allocator, temp: Allocator) !Portrait {
    var r = Reader{ .data = @embedFile("linxu.bin") };
    if (!std.mem.eql(u8, r.take(u8, 4), "CLD1")) return error.UnknownPortrait;
    const parts = try temp.alloc(types.Part, r.word());
    const lips = r.take([2]u32, 1)[0];
    const count = r.word();
    for (parts) |*part| part.* = try r.part(temp);
    const strands = try hair.bind(gpa, parts[0], r.take(hair.Curve, count));
    if (r.data.len != 0) return error.TrailingData;
    return .{ .parts = parts, .lips = lips, .hair = strands };
}

const camera = @import("camera.zig");

/// The studio hanging guides are integrated from this world transform and
/// elapsed time. The fourth component of params holds the render scale.
pub const GroomPose = struct {
    uniform: [6][4]f32 = @splat(@splat(0)),

    pub fn update(self: *GroomPose, head: camera.Affine, dt: f32) void {
        inline for (.{ head.x, head.y, head.z, head.t }, 0..) |v, i| {
            self.uniform[i] = .{ v[0], v[1], v[2], if (i == 3) 1 else 0 };
        }
        self.uniform[4][0] = dt;
    }
};
