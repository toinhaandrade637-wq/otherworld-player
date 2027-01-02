// Modified for Lin Xu: independent geometry, wardrobe, optics and controls.
// Copyright (C) 2026 David Dalcu. Part of super-real, AGPL-3.0 with a credit clause, see NOTICE.
//! The C ABI described in ENGINE.md, over one avatar whose buffers are allocated once.
const std = @import("std");
const builtin = @import("builtin");
const types = @import("types.zig");
const camera = @import("camera.zig");
const deform = @import("deform.zig");
const Rig = @import("rig.zig").Rig;
const Hair = @import("hair.zig").Hair;
const has_take = types.studio and @import("root").has_take;

/// Order of the draw list and of the vertex stream. The host draws the hair before the tear film.
const draw_order = [_]types.Material{ .skin, .eyeball, .mouth, .leather, .shirt, .metal, .tear };
const max_samples = 4096;
/// Native hosts hand the static buffers to the GPU without a copy, which takes whole pages.
const page = if (builtin.cpu.arch.isWasm()) 16 else 16384;

const Input = extern struct {
    width: f32 = 1086,
    height: f32 = 1448,
    yaw: f32 = 0,
    pitch: f32 = 0,
    zoom: f32 = 1,
    look_x: f32 = 0,
    look_y: f32 = 0,
    look_active: f32 = 0,
    camera: f32 = 0,
    freeze: f32 = 0, // 0 interactive, 1 portrait, 2 forced channels, 3 studio idle
    sample_count: f32 = 0,
    mood: f32 = 0,
    playback: f32 = 0, // 0 live, 1 recorded, fractional on the return to live
    playhead: f32 = 0, // fractional source frame
    exposure: f32 = 0, // 1..15 for an offscreen Portrait F exposure
    matte: f32 = 0, // black or white backing for strand coverage
    samples: [max_samples]f32 = @splat(0),
    pan_y: f32 = 0, // keep the existing audio and forced-channel offsets
};

const Avatar = struct {
    frame: types.Frame,
    input: Input,
    vertices: []types.Vertex,
    statics: []types.Static,
    indices: []u32,
    draws: [draw_order.len]types.Draw,
    strands: []types.Strand,
    deform: deform.Deform,
    take: if (has_take) @import("root").Take else void,
    rig: Rig,
    groom: if (types.studio) @import("root").GroomPose else void,
    hair: Hair,
    gpu_fibres: bool,
    head_position: camera.Vec,
    /// The hair grows on the first skin part, which leads the vertex stream.
    skin_len: usize,
    skin_end: usize, // includes the neck and shoulders
    // R19 packs both arms together under the shirt draw with aux=3.
    limb_start: usize,
    limb_end: usize,
    /// Skin vertices in the middle of the lower and the upper lip edge.
    lips: [2]u32,
    /// Where the upper one rests, in head space.
    lip_rest: [3]f32,

    /// Fills self in place. `gpa` backs what stays. `temporary` has to reuse what is freed: WASM memory never shrinks.
    fn init(self: *Avatar, gpa: std.mem.Allocator, temporary: std.mem.Allocator) !void {
        const head = if (types.studio) try @import("root").build(gpa, temporary) else try @import("mesh.zig").build(temporary);
        const modules = [_][]const types.Part{ head.parts, if (types.studio) &.{} else try @import("clothes.zig").build(temporary) };
        defer for (modules) |module| free(temporary, module);
        var scratch_arena: std.heap.ArenaAllocator = .init(temporary);
        defer scratch_arena.deinit();
        const scratch = scratch_arena.allocator();

        var parts: std.ArrayList(types.Part) = .empty;
        var vertex_count: usize = 0;
        var index_count: usize = 0;
        for (draw_order, &self.draws) |material, *draw| {
            const first = index_count;
            for (modules) |module| for (module) |part| if (part.material == material) {
                try parts.append(scratch, part);
                vertex_count += part.vertices.len;
                index_count += part.indices.len;
            };
            if (material == .skin) self.skin_end = vertex_count;
            draw.* = .{ .material = material, .first_index = @intCast(first), .index_count = @intCast(index_count - first) };
        }

        // Whole groups for the deform kernel; no index refers to the padding.
        const padded = std.mem.alignForward(usize, vertex_count, deform.lanes);
        self.vertices = try gpa.alloc(types.Vertex, padded);
        self.statics = try allocPages(gpa, types.Static, padded);
        self.indices = try allocPages(gpa, u32, index_count);
        @memset(self.vertices, std.mem.zeroes(types.Vertex));
        @memset(self.statics, std.mem.zeroes(types.Static));
        self.limb_start = 0;
        self.limb_end = 0;
        var vertex: u32 = 0;
        var index: usize = 0;
        for (parts.items) |part| {
            if (types.studio and part.material == .shirt and part.statics.len > 0 and part.statics[0].aux == 3) {
                if (self.limb_end == 0) self.limb_start = vertex;
                self.limb_end = vertex + part.vertices.len;
            }
            @memcpy(self.vertices[vertex..][0..part.vertices.len], part.vertices);
            @memcpy(self.statics[vertex..][0..part.statics.len], part.statics);
            for (self.indices[index..][0..part.indices.len], part.indices) |*out, i| out.* = vertex + i;
            vertex += @intCast(part.vertices.len);
            index += part.indices.len;
        }

        self.skin_len = parts.items[0].vertices.len;
        self.lips = head.lips;
        self.lip_rest = parts.items[0].vertices[self.lips[1]].pos;
        self.hair = if (types.studio) head.hair else try @import("hair.zig").build(gpa, parts.items[0], &head.eyes);
        self.strands = try gpa.alloc(types.Strand, self.hair.strands.len);
        if (has_take) {
            // Both live and recorded rigs apply the four neck joints after deformation.
            const weights = try scratch.alloc(f32, self.skin_len);
            @memset(weights, 1);
            parts.items[0].head_weight = weights;
            self.take = try .init(gpa, scratch, parts.items);
        }
        self.deform = try .init(gpa, scratch, parts.items);
        self.rig = .{};
        if (types.studio) self.groom = .{};
        self.gpu_fibres = false;
        self.input = .{};
        self.frame = std.mem.zeroes(types.Frame);
        camera.light(&self.frame, self.vertices[0..vertex_count]);
        self.update(0);
    }

    fn placeCamera(self: *Avatar, stage: bool, exposing: bool) camera.Affine {
        const in = &self.input;
        return camera.place(&self.frame, .{
            .width = in.width,
            .height = in.height,
            .yaw = in.yaw,
            .pitch = in.pitch,
            .zoom = in.zoom,
            .pan_y = if (types.studio and !exposing) in.pan_y else 0,
            .camera = @trunc(in.camera),
            .performance = stage,
            .focus = if (has_take and stage) self.take.opening[3].apply(.{ 0, -30, -75 }) else .{ 0, -30, -50 },
        });
    }

    fn trackDepth(self: *Avatar, view: camera.Affine) void {
        // SSS uses partial coverage to recognize silhouette pixels.
        // From behind, even the fully covered shoulders can be closer
        // than the eyes by several hundred mm. Bound all posed skin.
        var closest: f32 = 15000;
        for (self.vertices[0..self.skin_end]) |v| {
            closest = @min(closest, -view.apply(v.pos)[2]);
        }
        // At a side view the wrist can be 100 mm closer than the
        // shoulder. Both passes must classify a fully covered finger
        // as skin, otherwise the epidermis and contact detail vanish.
        for (self.vertices[self.limb_start..self.limb_end]) |v| {
            closest = @min(closest, -view.apply(v.pos)[2]);
        }
        // Depth is f16 in the diffusion buffers. Its spacing doubles
        // when the longer full-length camera passes 8192 mm.
        self.frame.optics[0] = closest - @max(2.0, closest * 0.0005);
    }

    fn scaleAtHead(self: *Avatar, view: camera.Affine) void {
        self.frame.params[1] *= view.t[2] / view.apply(self.head_position)[2];
    }

    fn update(self: *Avatar, dt_seconds: f32) void {
        // A tab that was hidden for a while continues where it stopped.
        const dt = std.math.clamp(dt_seconds, 0, 0.1);
        const in = &self.input;
        const frame = &self.frame;
        const amount = if (has_take) std.math.clamp(in.playback, 0, 1) else 0;
        const playing = amount == 1;
        // Camera 0 is the user orbit. Only an explicit reference camera
        // or an offscreen Portrait F exposure uses the still lens.
        const portrait = types.studio and !playing and in.freeze == 1;
        const exposing = portrait and in.exposure >= 1 and in.exposure <= 15;
        const stage = has_take and in.camera == 0 and !exposing;
        const view = self.placeCamera(stage, exposing);
        const samples = in.samples[0..@min(@as(usize, @trunc(@max(in.sample_count, 0))), max_samples)];
        in.sample_count = 0; // consumed, so a frame without new audio does not hear it again
        self.rig.mood = @trunc(std.math.clamp(in.mood, 0, 255));
        const idle = types.studio and !playing and in.freeze == 3;
        self.rig.idle = idle;
        self.rig.shoulders = if (stage) @splat(0) else @import("rig.zig").relaxed;
        const live_base = if (has_take) self.take.liveBase(stage, idle, self.rig.time + dt, &self.rig.guide) else {};
        const local_view = if (stage) view.after(live_base.bones[3]) else view;
        var pose: deform.Pose = if (playing)
            .{}
        else if (in.freeze != 0 and !idle)
            self.rig.rest(local_view)
        else
            self.rig.update(dt, local_view, if (in.look_active != 0) .{ .x = in.look_x, .y = in.look_y } else null, samples);
        if (!playing and in.freeze == 2) @memcpy(&pose.weights, in.samples[0..pose.weights.len]); // forced channels, for test pictures

        if (types.studio) {
            frame.sh[7][3] = if (!stage) 1 else 0;
            if (exposing) {
                camera.expose(frame, in.exposure - 1);
                frame.sh[7][3] = 2 + in.matte;
            }
        }
        if (has_take) {
            self.take.solve(in.playhead, amount, &live_base, &self.deform, &pose, &self.rig.gaze, self.vertices);
            self.rig.pupil += (3.32 - self.rig.pupil) * amount;
        } else self.deform.run(&pose, self.vertices);
        if (types.studio) {
            self.trackDepth(view);
            const hair_pose = if (has_take) self.take.hair else pose.head;
            self.groom.update(hair_pose, if (!playing and in.freeze != 0 and !idle) -1 else dt);
        }
        // Meter the flash once at the opening pose. It stays in world space
        // while the performer and the viewer move independently.
        if (types.studio) frame.sh[6][3] = if (stage) blk: {
            const centre = camera.scale(@as(camera.Vec, types.eye_center[0]) + types.eye_center[1], 0.5);
            const to_flash = camera.flash - self.take.opening[3].apply(centre);
            break :blk camera.dot(to_flash, to_flash);
        } else 0;
        self.head_position = pose.head.t;
        if (stage) self.scaleAtHead(view);
        if (!self.gpu_fibres) self.hair.update(self.vertices[0..self.skin_len], self.strands);
        for (types.eye_center, self.rig.gaze, &frame.eye, &frame.gaze, frame.sh[0..2], [2][2]types.Channel{ .{ .eyes_closed_r, .lid_tightener_r }, .{ .eyes_closed_l, .lid_tightener_l } }, 0..) |center, gaze, *eye, *out, *sh, lids, i| {
            const at = pose.head.apply(center);
            eye.* = .{ at[0], at[1], at[2], types.eye_radius };
            out.* = .{ gaze[0], gaze[1], gaze[2], self.rig.pupil };
            // A quick blink is half blink, half squint. Below 0.35 the lids are only narrowed.
            const shut = pose.weights[@backingInt(lids[0])] + 0.5 * pose.weights[@backingInt(lids[1])];
            sh[3] = std.math.clamp((shut - 0.35) / 0.55, 0, 1);
            // Separate closure from squint for the studio fold textures.
            if (types.studio) {
                // The cheek stays raised through a blink. Lid tightening adds
                // compression at the outer corner only during a smile.
                const cheek = if (i == 0) types.Channel.cheek_raiser_r else types.Channel.cheek_raiser_l;
                // The portrait viewer drives the closed smile via the
                // lip puller. Use its actual weight for the folds, too.
                const puller = if (i == 0) types.Channel.lip_corner_puller_r else types.Channel.lip_corner_puller_l;
                const lift = @max(pose.weights[@backingInt(cheek)], pose.weights[@backingInt(puller)] * 1.58);
                frame.eye_smile[i] = if (has_take) self.take.folds.lift[i] else @min(1, lift);
                frame.eye_smile[i + 2] = pose.weights[@backingInt(lids[1])];
                frame.sh[i + 2][3] = @max(0, pose.weights[@backingInt(lids[0])]);
                frame.sh[i + 4][3] = pose.weights[@backingInt(if (i == 0) types.Channel.eyes_look_up_r else types.Channel.eyes_look_up_l)];
            }
        }
        // Keep smile-driven surface detail tied to the same poses as the mesh.
        frame.smile = @splat(0);
        if (has_take and idle and live_base.tracked) {
            const closed = live_base.mouth[1];
            const parted = live_base.mouth[2];
            const lift = closed * 1.15 + parted * 0.66;
            inline for (.{ types.Channel.lip_corner_puller_r, types.Channel.lip_corner_puller_l }, 0..) |side, i| {
                const pull = self.rig.guide.weights[@backingInt(side)];
                frame.smile[i] = (1 - amount) * std.math.clamp(lift + pull * 0.76, 0, 1);
            }
            frame.smile[2] = (1 - amount) * (live_base.compression - live_base.lip_release);
            frame.smile[3] = (1 - amount) * live_base.compression;
        }
        frame.camera[3] = if (playing) in.playhead / 24 else @floatCast(@mod(self.rig.time, 4096));
        const lower: camera.Vec, const upper: camera.Vec = .{ self.vertices[self.lips[0]].pos, self.vertices[self.lips[1]].pos };
        const moved = upper - pose.head.apply(self.lip_rest);
        const gap = upper - lower;
        // The lips rest 5 mm in front of the teeth. Pushed forward into a ring, they let in much less light.
        const near = 5 / (5 + @max(0, camera.dot(pose.head.z, moved)));
        const light = near * near * near * near;
        frame.params[2] = light * @max(0, camera.dot(pose.head.y, moved));
        frame.params[3] = light * @sqrt(camera.dot(gap, gap));
        if (types.studio) {
            const enamel = if (has_take and amount > 0) @import("root").Take.enamel(in.playhead) else [2]f32{ 1.018, 1.63 };
            frame.sun_color[3] = 1.018 + (enamel[0] - 1.018) * amount;
            frame.params[2] = 1.63 + (enamel[1] - 1.63) * amount;
        }
    }

    fn buffer(self: *Avatar, kind: u32) []u8 {
        return switch (kind) {
            0 => std.mem.asBytes(&self.frame),
            1 => std.mem.sliceAsBytes(self.vertices),
            2 => std.mem.sliceAsBytes(self.statics),
            3 => std.mem.sliceAsBytes(self.indices),
            4 => std.mem.sliceAsBytes(&self.draws),
            5 => std.mem.sliceAsBytes(self.strands),
            6 => std.mem.asBytes(&self.input),
            7 => std.mem.asBytes(&self.rig.guide),
            8 => if (types.studio) std.mem.asBytes(&self.groom.uniform) else &.{},
            9 => if (types.studio) @constCast(std.mem.sliceAsBytes(self.hair.strands)) else &.{},
            else => &.{},
        };
    }
};

/// Starts on a page and owns all of its last page.
fn allocPages(gpa: std.mem.Allocator, comptime T: type, count: usize) ![]T {
    const bytes = std.mem.alignForward(usize, count * @sizeOf(T), page);
    return @ptrCast((try gpa.alignedAlloc(u8, .fromByteUnits(page), bytes))[0 .. count * @sizeOf(T)]);
}

fn free(gpa: std.mem.Allocator, parts: []const types.Part) void {
    for (parts) |part| {
        gpa.free(part.vertices);
        gpa.free(part.statics);
        gpa.free(part.indices);
        gpa.free(part.head_weight);
        for (part.morphs) |morph| gpa.free(morph.delta);
        gpa.free(part.morphs);
    }
    gpa.free(parts);
}

var avatar: Avatar = undefined;

export fn avatar_init() void {
    var arena: std.heap.ArenaAllocator = .init(std.heap.page_allocator);
    avatar.init(arena.allocator(), std.heap.page_allocator) catch @panic("out of memory");
}
// Opt in only after the GPU pipeline and its static inputs are available.
export fn avatar_gpu_fibres(enabled: u32) void {
    // Device recovery can happen during a pause, with no new pose to solve.
    if (avatar.gpu_fibres and enabled == 0) avatar.hair.update(avatar.vertices[0..avatar.skin_len], avatar.strands);
    avatar.gpu_fibres = types.studio and enabled != 0;
}
export fn avatar_update(dt_seconds: f32) void {
    avatar.update(dt_seconds);
}
// Reframe the held studio pose without updating gaze, pupil, skin or animation clocks.
export fn avatar_reframe() void {
    if (types.studio) {
        const stage = has_take and avatar.input.camera == 0;
        const view = avatar.placeCamera(stage, false);
        avatar.trackDepth(view);
        if (stage) avatar.scaleAtHead(view);
    }
}
export fn avatar_buffer(kind: u32) [*]u8 {
    return avatar.buffer(kind).ptr;
}
export fn avatar_buffer_len(kind: u32) usize {
    return avatar.buffer(kind).len;
}

test {
    _ = camera;
    _ = deform;
    _ = @import("rig.zig");
}

test "init is the only allocation, buffers never move, and freeze restores the rest pose" {
    var counting: std.testing.FailingAllocator = .init(std.testing.allocator, .{});
    var arena: std.heap.ArenaAllocator = .init(counting.allocator());
    defer arena.deinit();
    const self = try std.testing.allocator.create(Avatar);
    defer std.testing.allocator.destroy(self);
    try self.init(arena.allocator(), counting.allocator());

    for ([_]u32{ 2, 3 }) |kind| try std.testing.expect(std.mem.isAligned(@intFromPtr(self.buffer(kind).ptr), page));

    const allocations = counting.allocations;
    var before: [8][]u8 = undefined;
    for (&before, 0..) |*b, kind| b.* = self.buffer(@intCast(kind));
    self.input.freeze = 1;
    self.update(1.0 / 60.0);
    const rest = try std.testing.allocator.dupe(types.Vertex, self.vertices);
    defer std.testing.allocator.free(rest);

    self.input.freeze = 0;
    var moved: f32 = 0;
    for (0..600) |i| {
        self.input.sample_count = 267;
        for (self.input.samples[0..267], 0..) |*s, k| s.* = 0.3 * @sin(0.05 * @as(f32, @floatFromInt((i * 267 + k) % 4000)));
        self.input.look_active = if (i > 300) 1 else 0;
        self.update(1.0 / 60.0);
        for (self.vertices, rest) |a, b| {
            for (a.pos ++ a.normal) |x| try std.testing.expect(std.math.isFinite(x));
            moved = @max(moved, @abs(a.pos[1] - b.pos[1]));
        }
    }
    try std.testing.expect(moved > 1 and moved < 60);
    self.input.freeze = 1;
    self.update(1.0 / 60.0);
    try std.testing.expectEqualSlices(types.Vertex, rest, self.vertices);

    try std.testing.expectEqual(allocations, counting.allocations);
    for (before, 0..) |b, kind| {
        const now = self.buffer(@intCast(kind));
        try std.testing.expect(b.ptr == now.ptr and b.len == now.len);
    }
}

test "a wink shuts his own left eye, at x > 0" {
    var arena: std.heap.ArenaAllocator = .init(std.testing.allocator);
    defer arena.deinit();
    const self = try arena.allocator().create(Avatar);
    try self.init(arena.allocator(), std.testing.allocator);
    self.input.mood = 7;
    var least: [2]f32 = @splat(1); // over a second, so that a blink of both eyes does not count
    for (0..180) |i| {
        self.update(1.0 / 60.0);
        if (i >= 120) for (&least, self.frame.sh[0..2]) |*l, sh| {
            l.* = @min(l.*, sh[3]);
        };
    }
    try std.testing.expect(least[0] < 0.1 and least[1] > 0.9);
}
