// Copyright (C) 2026 David Dalcu. Part of super-real, AGPL-3.0 with a credit clause, see NOTICE.
//! Cameras and light. Every matrix is column major, as WGSL reads it.
const std = @import("std");
const fit = if (types.studio) struct {
    const focal = 5996.0;
    const image_size = [2]f32{ 900, 1200 };
    // Studio 160 / Portrait F, in the eye-centred coordinate system (mm).
    const views = [_][6]f32{.{ 0, 0.16842426616, 0, 1.17, 36.5206037, -1995.29652 }};
} else @import("fit.zig");
const types = @import("types.zig");

pub const Vec = @Vector(3, f32);

pub fn scale(v: Vec, s: f32) Vec {
    return v * @as(Vec, @splat(s));
}
pub fn dot(a: Vec, b: Vec) f32 {
    return @reduce(.Add, a * b);
}
pub fn normalize(v: Vec) Vec {
    return scale(v, 1 / @sqrt(dot(v, v)));
}
pub fn cross(a: Vec, b: Vec) Vec {
    const yzx = [3]i32{ 1, 2, 0 };
    return @shuffle(f32, a * @shuffle(f32, b, undefined, yzx) - @shuffle(f32, a, undefined, yzx) * b, undefined, yzx);
}

/// x, y, z hold the images of the axes, t the image of the origin.
pub const Affine = struct {
    x: Vec = .{ 1, 0, 0 },
    y: Vec = .{ 0, 1, 0 },
    z: Vec = .{ 0, 0, 1 },
    t: Vec = @splat(0),

    pub fn rotate(a: Affine, v: Vec) Vec {
        return scale(a.x, v[0]) + scale(a.y, v[1]) + scale(a.z, v[2]);
    }
    pub fn apply(a: Affine, p: Vec) Vec {
        return a.rotate(p) + a.t;
    }
    /// Inverse of rotate() for a pure rotation.
    pub fn unrotate(a: Affine, v: Vec) Vec {
        return .{ dot(a.x, v), dot(a.y, v), dot(a.z, v) };
    }
    /// Yaw about y, then pitch about x, then roll about z.
    pub fn euler(yaw: f32, pitch: f32, roll: f32) Affine {
        const sy, const cy = .{ @sin(yaw), @cos(yaw) };
        const sp, const cp = .{ @sin(pitch), @cos(pitch) };
        const sr, const cr = .{ @sin(roll), @cos(roll) };
        return .{
            .x = .{ cy * cr - sy * sp * sr, cy * sr + sy * sp * cr, -sy * cp },
            .y = .{ -cp * sr, cp * cr, sp },
            .z = .{ sy * cr + cy * sp * sr, sy * sr - cy * sp * cr, cy * cp },
        };
    }
    /// First `b`, then `a`.
    pub fn after(a: Affine, b: Affine) Affine {
        return .{ .x = a.rotate(b.x), .y = a.rotate(b.y), .z = a.rotate(b.z), .t = a.apply(b.t) };
    }
    /// The same rotation, moving `from` to `to`.
    pub fn carrying(a: Affine, from: Vec, to: Vec) Affine {
        var out = a;
        out.t = to - a.rotate(from);
        return out;
    }
};

const near = 300;
const far = 15000;
/// Orbit turns around this point and zoom keeps it in place on screen: the middle of the face, inside the head.
const pivot = Vec{ 0, -30, -50 };
/// Orbit shows everything this much lower than the photos, as a part of the picture height, so his face is nearer the middle.
const lower = if (types.studio) 0.0 else 0.1;

/// Head space to camera space; the camera looks along its -z.
fn referenceView(index: usize) Affine {
    const v = fit.views[index];
    var view = Affine.euler(v[0], v[1], v[2]);
    view.t = v[3..6].*;
    return view;
}
pub fn position(view: Affine) Vec {
    return view.unrotate(-view.t);
}
/// Where the camera stood for the main reference photo, which is where he looks at rest.
pub fn restPosition() Vec {
    return position(referenceView(0));
}

pub const Shot = struct {
    width: f32,
    height: f32,
    yaw: f32,
    pitch: f32,
    zoom: f32,
    pan_y: f32 = 0, // fraction of the full frame height at 1x, positive down
    /// 0 = orbit, 1..5 = reference view (4 = profile, 5 = back).
    camera: u32,
    performance: bool = false,
    focus: Vec = pivot,
};

/// Fills the camera part of the frame and returns the view. The picture height always covers the reference picture height.
/// Positive yaw and pitch turn him to the viewer's right and down, so the surface follows a dragging pointer.
pub fn place(frame: *types.Frame, shot: Shot) Affine {
    const orbit = shot.camera == 0;
    // Standing take. One fixed extrinsic and lens for all 240 poses.
    const take = types.studio and shot.performance;
    const v = if (take) [6]f32{ 0, 0.029670597, 0, 4.675273, 80.38196, -1212.5857 } else fit.views[0];
    const rest = if (take) Affine.euler(v[0], v[1], v[2]).carrying(@splat(0), v[3..6].*) else referenceView(if (orbit) 0 else @min(shot.camera, fit.views.len) - 1);
    // Rotate around the original skull centre, even during the lean.
    // Lin Xu uses the original portrait lens above 0.91. The wider
    // shots move a real 90 mm camera backwards; the pivot descends
    // from the skull to the thorax and pelvis as the frame opens.
    const crop = if (orbit) @max(0.148,shot.zoom) else 1;
    const travel = @max(0,1 / crop - 1.0 / 0.91);
    const widen = @min(1,travel / 0.42);
    const fraction = widen * widen * (3 - 2 * widen);
    const zoom = crop + (0.75 - crop) * fraction;
    const focus = shot.focus + Vec{ 0, -164.5 * travel, -28 * fraction };
    var center = rest.apply(shot.focus);
    center[1] *= 1.0 - fraction;
    center[2] *= zoom / crop;
    const slope = v[1] + shot.pitch;
    const elevation = @max(slope, -0.059 * fraction - 0.65 * (1 - fraction));
    const view = if (orbit) Affine.euler(v[0] + shot.yaw, elevation, v[2]).carrying(focus, center) else rest;
    const sy: f32 = if (take) 3120.0 / 480.0 else fit.focal / (fit.image_size[1] / 2.0);
    const sx = sy * shot.height / shot.width;
    const c = center;
    // Only the moving take uses the off-centre 960 px film gate.
    const shift_y = if (take) 40.0 / 960.0 else @as(f32, if (orbit) 2 * lower else 0);
    // Shift the film gate, keeping the orbit pivot, focus depth and gaze fixed.
    // Re-centre the taller full and waist frames through a continuous
    // off-axis shift, preserving the pivot when zooming through them.
    const portrait_gate = @min(1.0, @max(0.0, (crop - 1.015) / 0.137));
    const headroom = 0.032 * portrait_gate * @min(1.0, @max(0.0, (1.55 - crop) / 0.375));
    const pan = if (orbit) 2 * (crop * shot.pan_y - 0.075 * fraction + headroom) else 0;
    const shift = [2]f32{ (1 - zoom) * sx * c[0] / c[2], (1 - zoom) * sy * c[1] / c[2] + shift_y + pan };
    inline for (.{ view.x, view.y, view.z, view.t }, 0..) |axis, i| {
        frame.view_proj[4 * i ..][0..4].* = .{
            zoom * sx * axis[0] + shift[0] * axis[2],
            zoom * sy * axis[1] + shift[1] * axis[2],
            axis[2] * far / (near - far) + if (i == 3) @as(f32, near) * far / (near - far) else 0,
            -axis[2],
        };
    }
    const eye = position(view);
    frame.camera = .{ eye[0], eye[1], eye[2], frame.camera[3] };
    frame.viewport = .{ shot.width, shot.height, 1 / shot.width, 1 / shot.height };
    frame.params[1] = zoom * sy * shot.height * 0.5 / -view.t[2];

    // Every photo was exposed with the sun behind him. Seen from the sunny side the same exposure would burn him out.
    const sunny = @min(@max((dot(normalize(eye - pivot), sun_dir) + 0.85) / 1.25, 0), 1);
    const t: Vec = @splat(sunny * sunny * (3 - 2 * sunny));
    frame.sun_color[0..3].* = sun_color + t * (sunny_color - sun_color);
    if (types.studio) studioFlash(frame, flash);
    return view;
}

// Light, estimated from the front reference by fitting shaded and lit skin against the normals of the fitted head.
// Least squares over 22000 patches of skin and clothes in the front photo. The sun's strength and tint are held down so that skin
// and leather keep their own color when seen from the lit side; the gold of the rim is in the glints of skin.wgsl.
pub const flash = Vec{ -1470.0, 695.0, 1880.0 };
const sun_azimuth = -150.0;
const sun_elevation = 6.0;
pub const sun_dir: Vec = if (types.studio) normalize(flash) else blk: {
    const a = std.math.degreesToRadians(sun_azimuth);
    const e = std.math.degreesToRadians(sun_elevation);
    break :blk .{ @cos(e) * @sin(a), @sin(e), @cos(e) * @cos(a) };
};
const sun_color = if (types.studio) Vec{ 0.916, 0.918, 0.928 } else Vec{ 1.15, 0.64, 0.27 };
const sunny_color = if (types.studio) sun_color else Vec{ 0.42, 0.25, 0.2 };
/// Dim sunset sky and warm ground all around, plus the bright soft sky he faces. Terms as in ambient() of shaders/lighting.wgsl.
// Soft room fill with a warm bounce below the face. The near-axis flash
// supplies the directional shadow and specular highlight.
const sh = if (types.studio) [9][3]f32{
    .{ 0.338, 0.319, 0.307 },    .{ 0.012, 0.033, 0.056 }, .{ -0.036, -0.035, -0.033 },
    .{ -0.081, -0.072, -0.052 }, @splat(0),              @splat(0),
    @splat(0),                @splat(0),              @splat(0),
} else [9][3]f32{
    .{ 0.433, 0.380, 0.369 }, .{ 0.127, 0.170, 0.250 }, .{ 0.148, 0.120, 0.092 },
    .{ 0.048, 0.050, 0.067 }, .{ 0.039, 0.033, 0.027 }, .{ 0.030, 0.018, 0.019 },
    .{ 0.065, 0.038, 0.024 }, .{ 0.111, 0.090, 0.085 }, .{ 0.067, 0.054, 0.026 },
};

/// Keep the p000 flash and its shadow volume fixed on the studio stage.
fn studioFlash(frame: *types.Frame, at: Vec) void {
    const direction = normalize(at);
    const right = normalize(cross(.{ 0, 1, 0 }, direction));
    const span = frame.viewport[1] / @max(frame.params[1], 0.001);
    const sw = @min(1.0, @max(0.0,(span - 455.0)/1170.0));
    const x = scale(right, 1.0 / (300.0 + 320.0*sw));
    const y = scale(cross(direction, right), 1.0 / (360.0 + 820.0*sw));
    // The forward lean puts the fringe beyond the original 390 mm
    // half-depth. Leave room for the swinging tips on both sides.
    const z = scale(direction, -1.0 / (1120.0 + 1380.0*sw));
    const centre: Vec = .{ 0, -120 - 612.0*sw, -40 };
    inline for (0..3) |i| {
        frame.sun_view_proj[4 * i ..][0..4].* = .{ x[i], y[i], z[i], 0 };
    }
    frame.sun_view_proj[12..16].* = .{ -dot(x, centre), -dot(y, centre), 0.5 - dot(z, centre), 1 };
    frame.sun_dir = .{ direction[0], direction[1], direction[2], @sqrt(dot(at, at)) };
}

/// Stationary plate samples. The two axes include the p000 basis, a
/// 40 mm flash radius, and the original 1.84 / 1.49 spread factors.
pub fn expose(frame: *types.Frame, sample: f32) void {
    const angle = 2.39996323 * sample;
    const r = @sqrt(sample / 15.0);
    const x = scale(.{ 73.56943, -1.28774, -1.68526 }, r * @cos(2.7 * angle));
    const y = scale(.{ 1.05988, 59.58601, 0.73777 }, r * @sin(2.7 * angle));
    studioFlash(frame, flash + x + y);
    const m = &frame.view_proj;
    inline for (0..4) |i| {
        m[4 * i] += 1.46 * r * @cos(angle) * frame.viewport[2] * m[4 * i + 3];
        m[4 * i + 1] -= 1.46 * r * @sin(angle) * frame.viewport[3] * m[4 * i + 3];
    }
}

/// Initialize ambient light and the fixed outdoor shadow projection.
pub fn light(frame: *types.Frame, vertices: []const types.Vertex) void {
    for (&frame.sh, sh) |*out, c| out.* = c ++ .{0};
    frame.params[0] = 1;
    if (types.studio) return studioFlash(frame, flash);
    const right = normalize(cross(.{ 0, 1, 0 }, sun_dir));
    const up = cross(sun_dir, right);
    var lo: Vec = @splat(std.math.inf(f32));
    var hi: Vec = @splat(-std.math.inf(f32));
    for (vertices) |v| {
        const p = Vec{ dot(right, v.pos), dot(up, v.pos), dot(sun_dir, v.pos) };
        lo = @min(lo, p);
        hi = @max(hi, p);
    }
    const margin = 12;
    const s = @as(Vec, .{ 2, 2, -1 }) / (hi - lo + @as(Vec, @splat(2 * margin)));
    const t = -s * @as(Vec, .{ (lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, hi[2] + margin });
    inline for (0..3) |i| {
        frame.sun_view_proj[4 * i ..][0..4].* = .{ s[0] * right[i], s[1] * up[i], s[2] * sun_dir[i], 0 };
    }
    frame.sun_view_proj[12..16].* = .{ t[0], t[1], t[2], 1 };
    frame.sun_dir = .{ sun_dir[0], sun_dir[1], sun_dir[2], 0 };
}

fn projectPixels(frame: *const types.Frame, p: Vec) [3]f32 {
    const m = &frame.view_proj;
    var clip: [4]f32 = undefined;
    for (&clip, 0..) |*c, i| c.* = m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i];
    return .{
        (clip[0] / clip[3] * 0.5 + 0.5) * frame.viewport[0],
        (0.5 - clip[1] / clip[3] * 0.5) * frame.viewport[1],
        clip[2] / clip[3],
    };
}

/// The same projection written out in f64.
fn projectReference(pose: [6]f32, p: [3]f32) [2]f64 {
    const yaw: f64, const pitch: f64, const roll: f64 = .{ pose[0], pose[1], pose[2] };
    const x: f64, const y: f64, const z: f64 = .{ p[0], p[1], p[2] };
    const x1 = x * @cos(yaw) + z * @sin(yaw);
    const z1 = z * @cos(yaw) - x * @sin(yaw);
    const y2 = y * @cos(pitch) - z1 * @sin(pitch);
    const z2 = y * @sin(pitch) + z1 * @cos(pitch);
    const px = x1 * @cos(roll) - y2 * @sin(roll) + pose[3];
    const py = x1 * @sin(roll) + y2 * @cos(roll) + pose[4];
    const depth = -(z2 + pose[5]);
    return .{ fit.image_size[0] / 2.0 + px * fit.focal / depth, fit.image_size[1] / 2.0 - py * fit.focal / depth };
}

test "reference cameras match the plain projection, and the untouched orbit camera shows the first one lower" {
    var frame = std.mem.zeroes(types.Frame);
    var shot = Shot{ .width = fit.image_size[0], .height = fit.image_size[1], .yaw = 0, .pitch = 0, .zoom = 1, .camera = 0 };
    while (shot.camera <= fit.views.len) : (shot.camera += 1) {
        _ = place(&frame, shot);
        inline for (@typeInfo(fit.landmarks).@"struct".decl_names) |name| {
            for (@field(fit.landmarks, name)) |p| {
                const want = projectReference(fit.views[@max(shot.camera, 1) - 1], p);
                const got = projectPixels(&frame, p);
                try std.testing.expectApproxEqAbs(want[0], got[0], 0.01);
                const down: f32 = if (shot.camera == 0) lower * shot.height else 0;
                try std.testing.expectApproxEqAbs(want[1] + down, got[1], 0.01);
                try std.testing.expect(got[2] > 0 and got[2] < 1);
            }
        }
    }
}

test "orbit and zoom keep the pivot in place" {
    var frame = std.mem.zeroes(types.Frame);
    var shot = Shot{ .width = 1000, .height = 1448, .yaw = 0, .pitch = 0, .zoom = 1, .camera = 0 };
    _ = place(&frame, shot);
    const want = projectPixels(&frame, pivot);
    shot.yaw = 0.7;
    shot.pitch = -0.2;
    shot.zoom = 3;
    _ = place(&frame, shot);
    const got = projectPixels(&frame, pivot);
    try std.testing.expectApproxEqAbs(want[0], got[0], 0.01);
    try std.testing.expectApproxEqAbs(want[1], got[1], 0.01);
}
