// Modified for Lin Xu: independent geometry, wardrobe, optics and controls.
// Copyright (C) 2026 David Dalcu. Part of super-real, AGPL-3.0 with a credit clause, see NOTICE.
//! Types shared by the core modules. Layouts marked extern are read directly by the GPU; see ENGINE.md.

pub const Vertex = extern struct { pos: [3]f32, normal: [3]f32 };
pub const Static = extern struct { uv: [2]f32, ao: f32, aux: f32 };
pub const Material = enum(u32) { skin, eyeball, tear, mouth, leather, shirt, metal };
pub const Draw = extern struct { material: Material, first_index: u32, index_count: u32, _pad: u32 = 0 };

/// Mirrors Frame in shaders/common.wgsl.
pub const Frame = extern struct {
    view_proj: [16]f32,
    sun_view_proj: [16]f32,
    camera: [4]f32,
    sun_dir: [4]f32,
    sun_color: [4]f32,
    viewport: [4]f32,
    eye: [2][4]f32,
    gaze: [2][4]f32,
    sh: [9][4]f32,
    params: [4]f32,
    smile: [4]f32,
    eye_smile: [4]f32,
    optics: [4]f32,
};

/// The facial movements of GNM Head, 0..1, in its order and under its names, which are those of OpenXR. "l" is his own left, x > 0.
/// He has no shape of his own yet for those that rig.zig never uses. They do nothing.
pub const Channel = enum {
    brow_lowerer_l, brow_lowerer_r, cheek_puff_l, cheek_puff_r, cheek_raiser_l, cheek_raiser_r, cheek_suck_l, cheek_suck_r,
    chin_raiser_b, chin_raiser_t, dimpler_l, dimpler_r, eyes_closed_l, eyes_closed_r, eyes_look_down_l, eyes_look_down_r,
    eyes_look_left_l, eyes_look_left_r, eyes_look_right_l, eyes_look_right_r, eyes_look_up_l, eyes_look_up_r, inner_brow_raiser_l,
    inner_brow_raiser_r, jaw_drop, jaw_sideways_left, jaw_sideways_right, jaw_thrust, lid_tightener_l, lid_tightener_r,
    lip_corner_depressor_l, lip_corner_depressor_r, lip_corner_puller_l, lip_corner_puller_r, lip_funneler_lb, lip_funneler_lt,
    lip_funneler_rb, lip_funneler_rt, lip_pressor_l, lip_pressor_r, lip_pucker_l, lip_pucker_r, lip_stretcher_l, lip_stretcher_r,
    lip_suck_lb, lip_suck_lt, lip_suck_rb, lip_suck_rt, lip_tightener_l, lip_tightener_r, lips_toward, lower_lip_depressor_l,
    lower_lip_depressor_r, mouth_left, mouth_right, nose_wrinkler_l, nose_wrinkler_r, outer_brow_raiser_l, outer_brow_raiser_r,
    upper_lid_raiser_l, upper_lid_raiser_r, upper_lip_raiser_l, upper_lip_raiser_r, tongue_out, tongue_left, tongue_right, tongue_up,
    tongue_down,
};

/// Somebody else who leads him, for example a speech model or a face tracker. The host writes it for each update. Turns are in radians
/// as the viewer sees him: toward the viewer's right, down, and tilted counter-clockwise.
pub const Guide = extern struct {
    /// 0: he moves by himself. 1: he does only what the guide does, and breathes. In between they blend.
    whole: f32 = 0,
    /// The same for the mouth and the nods of speech alone. The rest of the guide comes on top of what he does.
    speech: f32 = 0,
    turn: [3]f32 = @splat(0),
    /// How far the head moves, in mm. The upper body goes along.
    travel: [3]f32 = @splat(0),
    /// Turn of the upper body, which carries the head.
    chest: [3]f32 = @splat(0),
    /// Where the eyes look from the straight ahead of the head: toward the viewer's right, and up. Only with `whole`, like `shut`.
    look: [2]f32 = @splat(0),
    /// How far each eye is shut, 0..1, the one at x < 0 first.
    shut: [2]f32 = @splat(0),
    /// In the order of Channel.
    weights: [@typeInfo(Channel).@"enum".field_names.len]f32 = @splat(0),
    /// Studio idle breathing, pupil, tracked flag, four joints, two arms,
    /// five mouth controls, rest-camera gaze, both clavicle angles, lip release,
    /// then inward and upward travel for each mouth corner.
    idle_detail: [if (studio) 53 else 0]f32 = @splat(0),
};

/// Offsets in mm for one channel, covering vertices first .. first + delta.len of its part.
pub const Morph = struct { channel: Channel, first: u32, delta: []const [3]f32 };

/// One mesh in rest pose, head space, mm. head_weight: 1 follows the head, 0 stays with the body.
pub const Part = struct {
    material: Material,
    vertices: []const Vertex,
    statics: []const Static,
    indices: []const u32,
    head_weight: []const f32,
    morphs: []const Morph = &.{},
};

pub const studio = @hasDecl(@import("root"), "is_claudia") and @import("root").is_claudia;
pub const eye_center = if (studio)
    [2][3]f32{ .{ -30.847279, 0.087196, -14.82691 }, .{ 30.847279, -0.087165, -15.17310 } }
else
    [2][3]f32{ .{ -33.41, 3.28, -16.5 }, .{ 36.35, 1.95, -15 } };
pub const eye_radius = 14.819;
pub const strand_points = 7;
/// Hair strand as the GPU reads it: color and kind, then points root to tip with
/// w = radius in whole micrometers + brightness as the fraction.
pub const Strand = extern struct { color: [3]f32, kind: f32, points: [strand_points][4]f32 };
