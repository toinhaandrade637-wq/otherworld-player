// Copyright (C) 2026 David Dalcu. Part of super-real, AGPL-3.0 with a credit clause, see NOTICE.
//! The head skin, on the mesh of GNM Head 4, the open standard by Google.
//!
//! gnm.bin holds the standard: quads, texture places and the loops around eyes and mouth, all by GNM vertex. face.bin holds him, also by
//! GNM vertex: where each one rests and how it moves. For another person, only face.bin and the textures change.
//! Every quad is split into four here. The new vertices start between the old ones and keep a small offset of their own, for the
//! wrinkles that GNM is too coarse for.
const std = @import("std");
const types = @import("types.zig");
const base = @import("mesh_base.zig");
const V = base.V;
const splat = base.splat;

const vertex_count = 12466; // of the skin in GNM
/// What face.bin stores for a GNM vertex: mm * 128, thickness of the flesh in mm * 12, and how much of the sky it sees * 255.
const Coarse = extern struct { pos: [3]i16, thickness: u8, open: u8 };
/// The same for a vertex in between: mm * 64 from the middle of its neighbors.
const Fine = extern struct { offset: [3]i8, open: u8 };

/// Places in an eye loop: two rows on the face, the edge of the lid, and four rows behind it.
pub const lid_edge = 2;
pub const eye_rows = 7;
pub const eye_columns = 39;
pub const lip_columns = 57;
const lip_rows = 5; // the edge first, then inward
/// Vertices around a slit by [lower or upper side][column, by rising x][row].
fn Loop(comptime columns: usize, comptime rows: usize) type {
    return [2][columns][rows]u32;
}
pub const Eyes = [2]Loop(eye_columns, eye_rows);

pub const Skin = struct {
    mesh: base.Mesh,
    eyes: Eyes,
    lips: Loop(lip_columns, lip_rows),
    /// The GNM vertices that each vertex lies between; four times the same for one of GNM's own.
    between: [][4]u16,
    shapes: Reader,

    /// Adds his movements to the skin, and to the tears, whose vertices each follow the skin vertex `lid`.
    pub fn morph(s: *Skin, gpa: base.Allocator, tears: *base.Mesh, lid: []const u32) !void {
        const arena = s.mesh.arena;
        const coarse = try arena.alloc(V, vertex_count);
        const delta = try arena.alloc(V, s.between.len);
        const film = try arena.alloc(V, lid.len);
        const in = &s.shapes;
        for (std.enums.values(types.Channel)) |channel| {
            const runs = in.take([2]u16, in.take(u16, 1)[0]);
            if (runs.len == 0) continue;
            @memset(coarse, splat(0));
            for (runs) |run| for (coarse[run[0]..][0..run[1]], in.take([3]i16, run[1])) |*c, d| {
                c.* = vector(d) / splat(1024);
            };
            spread(coarse, s.between, delta);
            try s.mesh.morph(gpa, channel, delta);
            for (film, lid) |*f, i| f.* = delta[i];
            try tears.morph(gpa, channel, film);
        }
    }
};

pub fn build(arena: base.Allocator) !Skin {
    var standard: Reader = .{ .data = @embedFile("gnm.bin") };
    const quad_count, const copy_count = standard.take([2]u32, 1)[0];
    const quads = standard.take([4]u16, quad_count);
    // Where the texture has a seam, a vertex appears again after the last one of GNM, with another place in the texture.
    const copies = standard.take(u16, copy_count);
    const places = standard.take([2]u16, vertex_count + copy_count);
    var person: Reader = .{ .data = @embedFile("face.bin") };
    const count, const fine_count = person.take([2]u32, 1)[0];

    var b: Builder = .{
        .mesh = .{ .arena = arena, .ao = try arena.alloc(f32, count) },
        .between = try arena.alloc([4]u16, count),
        .copies = copies,
        .places = places,
        .coarse = person.take(Coarse, vertex_count),
        .fine = person.take(Fine, fine_count),
        .corners = try arena.alloc(u32, vertex_count + copy_count),
        .edges = try .initCapacity(arena, 2 * quad_count + vertex_count),
        .latest = try arena.alloc(u32, vertex_count),
    };
    @memset(b.corners, none);
    @memset(b.latest, none);
    inline for (.{ "pos", "uv", "aux", "head_weight" }) |name| try @field(b.mesh, name).ensureTotalCapacityPrecise(arena, count);
    try b.mesh.tris.ensureTotalCapacityPrecise(arena, 8 * quad_count);
    for (quads) |q| try b.split(q);
    for (b.mesh.head_weight.items, b.mesh.pos.items) |*w, p| w.* = base.step(-190, -108, p[1] + 0.35 * (p[2] + 35));

    var s: Skin = .{ .mesh = b.mesh, .between = b.between, .shapes = person, .eyes = undefined, .lips = undefined };
    for (&s.eyes) |*eye| b.loop(eye_columns, eye_rows, &standard, eye);
    b.loop(lip_columns, lip_rows, &standard, &s.lips);
    std.debug.assert(standard.data.len == 0 and b.fine.len == 0);
    return s;
}

const none = std.math.maxInt(u32);

const Builder = struct {
    mesh: base.Mesh,
    between: [][4]u16,
    copies: []align(1) const u16,
    places: []align(1) const [2]u16,
    coarse: []align(1) const Coarse,
    /// What is left of the list. Its order is the one in which split() first meets the vertices.
    fine: []align(1) const Fine,
    /// Vertex by GNM number, copies included.
    corners: []u32,
    edges: std.ArrayList(Edge),
    /// The edge seen last by its lower GNM vertex.
    latest: []u32,

    /// The vertex in the middle of an edge, and the ends it was made for: at a texture seam each side has its own.
    const Edge = struct { far: u16, ends: [2]u16, vertex: u32, before: u32 };

    fn gnm(b: *const Builder, corner: u16) u16 {
        return if (corner < vertex_count) corner else b.copies[corner - vertex_count];
    }

    // Not inlined, for the same reason as spread().
    noinline fn split(b: *Builder, quad: [4]u16) !void {
        var at: [4]u32 = undefined;
        for (&at, quad) |*v, corner| v.* = try b.own(corner);
        var half: [4]u32 = undefined;
        for (&half, quad, 0..) |*v, corner, k| v.* = try b.halfway(corner, quad[(k + 1) % 4]);
        const center = try b.add(quad, null, b.next());
        for (at, half, 0..) |v, after, k| try b.mesh.quad(v, after, center, half[(k + 3) % 4]);
    }

    fn own(b: *Builder, corner: u16) !u32 {
        const at = &b.corners[corner];
        if (at.* != none) return at.*;
        const id = b.gnm(corner);
        const c = b.coarse[id];
        // The first place met keeps the number of the vertex in GNM, so a copy always finds it here.
        const twin = if (corner == id) null else b.corners[id];
        at.* = try b.add(@splat(corner), twin, .{ .offset = @splat(0), .open = c.open });
        return at.*;
    }

    fn halfway(b: *Builder, from: u16, to: u16) !u32 {
        // At the end of a slit both sides are the same point.
        if (std.meta.eql(b.coarse[b.gnm(from)].pos, b.coarse[b.gnm(to)].pos)) return b.corners[from];
        const low, const high = if (b.gnm(from) < b.gnm(to)) .{ from, to } else .{ to, from };
        const old = b.find(b.gnm(low), b.gnm(high));
        if (old) |edge| if (std.meta.eql(edge.ends, .{ low, high })) return edge.vertex;
        const v = try b.add(.{ from, to, from, to }, if (old) |edge| edge.vertex else null, if (old == null) b.next() else undefined);
        if (old == null) {
            const latest = &b.latest[b.gnm(low)];
            try b.edges.append(b.mesh.arena, .{ .far = b.gnm(high), .ends = .{ low, high }, .vertex = v, .before = latest.* });
            latest.* = @intCast(b.edges.items.len - 1);
        }
        return v;
    }
    fn find(b: *const Builder, low: u16, high: u16) ?Edge {
        var i = b.latest[low];
        while (i != none) : (i = b.edges.items[i].before) if (b.edges.items[i].far == high) return b.edges.items[i];
        return null;
    }

    fn next(b: *Builder) Fine {
        defer b.fine = b.fine[1..];
        return b.fine[0];
    }

    /// `twin` is the vertex at the same place, if there is one already.
    fn add(b: *Builder, corners: [4]u16, twin: ?u32, own_part: Fine) !u32 {
        var ids: [4]u16 = undefined;
        var p = splat(0);
        var uv = @Vector(2, f32){ 0, 0 };
        var thickness: f32 = 0;
        for (&ids, corners) |*id, corner| {
            id.* = b.gnm(corner);
            const c = b.coarse[id.*];
            p += vector(c.pos);
            thickness += base.float(c.thickness);
            uv += @floatFromInt(@as(@Vector(2, u16), b.places[corner]));
        }
        p = p / splat(4 * 128) + vector(own_part.offset) / splat(64);
        const v = try b.mesh.vertex(if (twin) |t| b.mesh.pos.items[t] else p, uv / @as(@Vector(2, f32), @splat(4 * 65535)), thickness / (4 * 12));
        b.between[v] = ids;
        b.mesh.ao[v] = if (twin) |t| b.mesh.ao[t] else base.float(own_part.open) / 255;
        if (twin) |t| try b.mesh.welds.append(b.mesh.arena, .{ t, v });
        return v;
    }

    /// Reads a loop of GNM vertices, the even columns, and fills in those between them.
    fn loop(b: *const Builder, comptime columns: usize, comptime rows: usize, in: *Reader, out: *Loop(columns, rows)) void {
        for (out, in.take([(columns + 1) / 2][rows]u16, 2)) |*side, *ids| for (side, 0..) |*column, c| for (column, 0..) |*v, r| {
            const from = ids[c / 2][r];
            const to = ids[(c + 1) / 2][r];
            // Around the corners of the eyes not all neighbors in a row have an edge between them.
            v.* = if (b.find(@min(from, to), @max(from, to))) |edge| edge.vertex else b.corners[from];
        };
    }
};

inline fn vector(q: anytype) V {
    return @floatFromInt(@as(@Vector(3, @typeInfo(@TypeOf(q)).array.child), q));
}
// Not inlined: a browser swaps in its optimized code only when a function is called again.
noinline fn spread(noalias coarse: []const V, noalias between: []const [4]u16, noalias delta: []V) void {
    for (delta, between) |*d, ids| d.* = (coarse[ids[0]] + coarse[ids[1]] + coarse[ids[2]] + coarse[ids[3]]) * splat(0.25);
}

/// Hands out one array after the other from an embedded file.
const Reader = struct {
    data: []const u8,
    fn take(r: *Reader, comptime T: type, count: usize) []align(1) const T {
        defer r.data = r.data[count * @sizeOf(T) ..];
        return std.mem.bytesAsSlice(T, r.data[0 .. count * @sizeOf(T)]);
    }
};

/// The skin around the ears and the ears themselves, by their place in GNM's texture.
pub fn isEar(static: types.Static) bool {
    return @abs(@abs(static.uv[0] - 0.5) - 0.3) < 0.056 and @abs(static.uv[1] - 0.4) < 0.092;
}

test "both files are used up, and the loops run from left to right with the lower side below" {
    const t = std.testing;
    var arena: std.heap.ArenaAllocator = .init(t.allocator);
    defer arena.deinit();
    var s = try build(arena.allocator());
    try t.expectEqual(s.between.len, s.mesh.pos.items.len);
    var tears: base.Mesh = .{ .arena = arena.allocator() };
    try s.morph(arena.allocator(), &tears, &.{});
    try t.expectEqual(0, s.shapes.data.len);
    const at = s.mesh.pos.items;
    for (s.eyes) |eye| for (eye, 0..) |side, up| {
        for (side[1..], side[0 .. side.len - 1]) |column, before| try t.expect(at[column[lid_edge]][0] >= at[before[lid_edge]][0]);
        const middle = side[side.len / 2];
        const outward = at[middle[0]][1] - at[middle[lid_edge]][1];
        try t.expect(if (up == 1) outward > 1 else outward < -1);
    };
    for (s.lips[0][1 .. s.lips[0].len - 1], s.lips[1][1 .. s.lips[1].len - 1]) |low, up| {
        try t.expect(at[up[0]][1] > at[low[0]][1] and base.length(at[up[0]] - at[low[0]]) < 0.1);
    }
}
