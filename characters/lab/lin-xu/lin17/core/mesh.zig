// Copyright (C) 2026 David Dalcu. Part of super-real, AGPL-3.0 with a credit clause, see NOTICE.
//! All head geometry in rest pose.
const std = @import("std");
const types = @import("types.zig");
const base = @import("mesh_base.zig");
const gnm = @import("gnm.zig");
const eye = @import("mesh_eye.zig");
const mouth = @import("mesh_mouth.zig");

pub const Head = struct {
    /// Skin, both eyeballs, both tear beads, mouth.
    parts: []types.Part,
    /// Skin vertices around the eyes.
    eyes: gnm.Eyes,
    /// Skin vertices in the middle of the lower and the upper lip edge.
    lips: [2]u32,
};

pub fn build(gpa: std.mem.Allocator) !Head {
    var scratch: std.heap.ArenaAllocator = .init(gpa);
    defer scratch.deinit();
    const arena = scratch.allocator();

    var head = try gnm.build(arena);
    try head.mesh.computeNormals();
    const lips = [2]u32{ head.lips[0][gnm.lip_columns / 2][0], head.lips[1][gnm.lip_columns / 2][0] };
    var balls = try eye.balls(arena);
    var tears = try eye.tears(arena, &head);
    var inside = try mouth.build(arena);
    const shift = head.mesh.pos.items[lips[0]] - base.V{ 0, -72.8, 22.3 }; // mesh_mouth.zig is drawn for lips that meet there
    for (inside.mesh.pos.items) |*p| p.* += shift;
    try head.morph(gpa, &tears.mesh, tears.lid);
    try inside.swing(gpa);
    const parts = try gpa.alloc(types.Part, 4);
    parts[0] = try head.mesh.finish(gpa, .skin);
    parts[1] = try balls.finish(gpa, .eyeball);
    parts[2] = try tears.mesh.finish(gpa, .tear);
    parts[3] = try inside.mesh.finish(gpa, .mouth);
    return .{ .parts = parts, .eyes = head.eyes, .lips = lips };
}

test "the mesh is sound and no lid cuts into an eyeball during a blink" {
    const t = std.testing;
    var arena: std.heap.ArenaAllocator = .init(t.allocator);
    defer arena.deinit();
    const built = try build(arena.allocator());
    const parts = built.parts;
    for (parts) |part| {
        for (part.indices) |i| try t.expect(i < part.vertices.len);
        for (part.vertices, part.statics) |v, s| {
            for (v.pos) |x| try t.expect(@abs(x) < 300); // also false for NaN
            try t.expectApproxEqAbs(1, base.length(v.normal), 1e-3);
            if (part.material == .skin) for (s.uv) |x| try t.expect(x >= 0 and x <= 1);
            try t.expect(s.ao >= 0 and s.ao <= 1);
        }
        for (part.morphs, 0..) |a, i| for (part.morphs[i + 1 ..]) |b| try t.expect(a.channel != b.channel); // deform.zig needs one each
    }
    const head = parts[0];
    try t.expectEqual(31, head.morphs.len); // a shape for every channel that rig.zig uses
    // The end of the pocket behind the lids is tucked into the eyeball.
    const skin = try gnm.build(arena.allocator());
    var tucked: std.AutoHashMapUnmanaged(u16, void) = .empty;
    for (skin.eyes) |lids| for (lids) |side| for (side) |column| for (column[gnm.lid_edge + 3 ..]) |v| {
        for (skin.between[v]) |id| try tucked.put(arena.allocator(), id, {});
    };
    for (head.morphs) |m| if (m.channel == .eyes_closed_l or m.channel == .eyes_closed_r) {
        const eye_index: usize = if (m.channel == .eyes_closed_r) 0 else 1;
        const lids = &built.eyes[eye_index];
        const moved = struct {
            fn at(part: types.Part, morph: types.Morph, v: u32, share: f32) base.V {
                const d: base.V = if (v >= morph.first and v < morph.first + morph.delta.len) morph.delta[v - morph.first] else @splat(0);
                return @as(base.V, part.vertices[v].pos) + d * base.splat(share);
            }
        }.at;
        for (0..11) |k| for (0..head.vertices.len) |i| {
            const p = moved(head, m, @intCast(i), base.float(k) / 10);
            const o = eye.Orb.from(eye_index, p);
            if (o.far - eye.eyeball(eye.offGaze(o)) > -0.15) continue;
            if (for (skin.between[i]) |id| {
                if (tucked.contains(id)) break true;
            } else false) continue;
            std.debug.print("{t} at {d:.1}: vertex {d} is {d:.2} mm inside the eyeball at {any}\n", .{ m.channel, base.float(k) / 10, i, eye.eyeball(eye.offGaze(o)) - o.far, p });
            return error.LidInsideEyeball;
        };
        // Closed lids meet: the upper edge stops on the lower one, neither short of it nor over it, and the inside stays behind them.
        // The columns between those of GNM come close enough for the eye, see the test in deform.zig.
        for (lids[0], lids[1], 0..) |low, up, column| if (column % 2 == 0) {
            const lower = moved(head, m, low[gnm.lid_edge], 1);
            const upper = moved(head, m, up[gnm.lid_edge], 1);
            try t.expect(base.length(upper - lower) < 0.4 and upper[1] >= lower[1]);
            for ([2][]const u32{ low[gnm.lid_edge + 1 ..], up[gnm.lid_edge + 1 ..] }) |inside| for (inside) |v| {
                try t.expect(eye.Orb.from(eye_index, moved(head, m, v, 1)).far < eye.Orb.from(eye_index, lower).far + 0.1);
            };
        };
    };
}
