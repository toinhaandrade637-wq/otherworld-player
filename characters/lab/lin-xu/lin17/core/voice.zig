// Copyright (C) 2026 David Dalcu. Part of super-real, AGPL-3.0 with a credit clause, see NOTICE.
//! Reads lip shapes from the sound of a voice: sixteen resonators give the spectrum every 8 ms, and a small network turns the last
//! 150 ms of it into what the lips do. Its weights, voice.bin, were learned from six speakers of
//! the CMU ARCTIC recordings; voice.bin.license has their terms.
const std = @import("std");
const types = @import("types.zig");

const bands = 16;
const Bands = @Vector(bands, f32);
const sample_rate = 16000;
const hop = 128;

/// What the lips do, each 0..1, in the order of the network's outputs.
pub const Lips = extern struct {
    /// Shut, as in m, b, p.
    closed: f32 = 0,
    /// Lower lip against the upper teeth, as in f, v.
    teeth: f32 = 0,
    round: f32 = 0,
    open: f32 = 0,
    wide: f32 = 0,
    /// Teeth together, as in s, sh.
    hiss: f32 = 0,
};

pub const Voice = struct {
    previous: f32 = 0,
    low: Bands = @splat(0),
    band: Bands = @splat(0),
    energy: Bands = @splat(0),
    /// Samples since the last look at the energies.
    pending: usize = 0,
    /// Spectra of the last hops, 0 = 60 dB below the loudest recent sound, 1 = as loud. `at` is the newest.
    history: [32]Bands = @splat(@splat(0)),
    at: usize = 0,
    /// Loudest recent level, so quiet and loud microphones look the same.
    peak: f32 = floor,
    silence: f32 = 0,
    loud: f32 = 0,
    /// Slow measures: 0..1 whether he is speaking at all, and how forcefully.
    talking: f32 = 0,
    emphasis: f32 = 0,
    lips: Lips = .{},
    /// Seconds for which the lips stay shut. A viewer notices an m, b or p with open lips at once, so each lasts at least two frames.
    seal: f32 = 0,

    const damping = 0.3;
    /// Anything 26 dB below this is silence, however long nobody has spoken.
    const floor = 2e-4;
    /// High frequencies are raised before the filters, so the strong first formant does not leak into the bands above it,
    /// and `level_out` takes that gain out of the energies again.
    const emphasize = 0.95;
    const level_out = blk: {
        const turn: Bands = @splat(2 * std.math.pi / @as(f32, sample_rate));
        const one: Bands = @splat(1);
        break :blk one / (one + @as(Bands, @splat(emphasize * emphasize)) - @as(Bands, @splat(2 * emphasize)) * @cos(turn * center));
    };
    /// Evenly spaced on the mel scale, 180 to 6800 Hz.
    const center = blk: {
        @setEvalBranchQuota(10000);
        var c: [bands]f32 = undefined;
        for (&c, 0..) |*f, i| {
            const along = @as(f64, @floatFromInt(i)) / (bands - 1.0);
            f.* = @floatCast(700 * (@exp((mel(180) + (mel(6800) - mel(180)) * along) / 1127.0) - 1));
        }
        break :blk @as(Bands, c);
    };
    fn mel(f: comptime_float) comptime_float {
        return 1127.0 * @log(1 + f / 700.0);
    }

    pub fn update(self: *Voice, dt: f32, samples: []const f32) void {
        // Topology preserving state variable filters (Simper), one per lane.
        const g = comptime @tan(@as(Bands, @splat(std.math.pi / @as(f32, sample_rate))) * center);
        const k: Bands = @splat(damping);
        const a1 = comptime @as(Bands, @splat(1)) / (@as(Bands, @splat(1)) + g * (g + @as(Bands, @splat(damping))));
        const a2 = comptime g * a1;
        const a3 = comptime g * a2;
        const two: Bands = @splat(2);
        const smooth: Bands = @splat(comptime 1 - @exp(-1.0 / (0.010 * @as(f32, sample_rate))));
        var rest = samples;
        while (rest.len > 0) {
            const chunk = rest[0..@min(rest.len, hop - self.pending)];
            rest = rest[chunk.len..];
            var low, var band, var energy = .{ self.low, self.band, self.energy };
            for (chunk) |sample| {
                // The offset keeps silence out of slow denormal arithmetic.
                const v3 = @as(Bands, @splat(sample - emphasize * self.previous + 1e-9)) - low;
                self.previous = sample;
                const v1 = a1 * band + a2 * v3;
                const v2 = low + a2 * band + a3 * v3;
                band = two * v1 - band;
                low = two * v2 - low;
                const out = k * v1;
                energy += smooth * (out * out - energy);
            }
            self.low, self.band, self.energy = .{ low, band, energy };
            self.pending += chunk.len;
            if (self.pending == hop) {
                self.pending = 0;
                self.look();
            }
        }
        // Hosts deliver audio in chunks that do not line up with frames; only a real gap means silence.
        self.silence = if (samples.len > 0) 0 else self.silence + dt;
        if (self.silence > 0.05) {
            self.energy *= @splat(@exp(-dt / 0.02));
            self.look();
        }

        const speaking = self.loud > 0.35;
        const reaction: f32 = if (speaking) 0.06 else 0.3;
        self.talking += (@as(f32, if (speaking) 1 else 0) - self.talking) * (1 - @exp(-dt / reaction));
        self.emphasis += (self.loud * self.loud * self.talking - self.emphasis) * (1 - @exp(-dt / 0.18));
    }

    fn look(self: *Voice) void {
        const e = self.energy * level_out;
        const level = @reduce(.Add, e);
        self.peak = @max(level, floor, self.peak * @exp(-@as(f32, hop) / sample_rate / 4));
        const quietest: Bands = @splat(1e-12);
        const one: Bands = @splat(1);
        const decibel: Bands = @splat(10.0 / @log(10.0) / 60.0);
        self.at = (self.at + 1) % self.history.len;
        self.history[self.at] = @max(one + @log(@max(e, quietest) / @as(Bands, @splat(self.peak))) * decibel, @as(Bands, @splat(0)));
        self.loud = std.math.clamp(1 + 10 * @log10(@max(level, 1e-12) / self.peak) / 26, 0, 1);
        self.lips = network.run(self);
        self.seal = if (self.lips.closed > 0.5) 0.05 else self.seal - @as(f32, hop) / sample_rate;
    }
};

const network = struct {
    /// Hops the network looks back.
    const lags = [_]usize{ 0, 2, 4, 7, 10, 14, 18 };
    const outputs = @typeInfo(Lips).@"struct".field_names.len;
    const Weights = extern struct {
        in: [hidden][lags.len][bands]f32,
        in_bias: [hidden]f32,
        out: [outputs][hidden]f32,
        out_bias: [outputs]f32,
    };
    const hidden = 32;
    const Hidden = @Vector(hidden, f32);
    const weights: *const Weights = blk: {
        const bytes align(@alignOf(Weights)) = @embedFile("voice.bin").*;
        break :blk @ptrCast(&bytes);
    };

    fn run(voice: *const Voice) Lips {
        var sum: [hidden]f32 = weights.in_bias;
        for (&sum, &weights.in) |*s, *row| {
            var part: Bands = @splat(0);
            for (row, lags) |w, lag| part += @as(Bands, w) * voice.history[(voice.at + voice.history.len - lag) % voice.history.len];
            s.* += @reduce(.Add, part);
        }
        const h: Hidden = @max(@as(Hidden, sum), @as(Hidden, @splat(0)));
        var out: [outputs]f32 = undefined;
        for (&out, &weights.out, weights.out_bias) |*o, row, bias| o.* = 1 / (1 + @exp(-(bias + @reduce(.Add, @as(Hidden, row) * h))));
        return @as(*const Lips, @ptrCast(&out)).*;
    }
};
