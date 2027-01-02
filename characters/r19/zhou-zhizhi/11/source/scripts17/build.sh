#!/bin/sh
set -eu
cd lin17
out=../native17
"${ZIG:-zig}" build-exe -target wasm32-freestanding -mcpu=baseline+simd128 -O ReleaseFast -fstrip -fno-entry -rdynamic --dep studio_options -Mroot=core/claudia.zig -Mstudio_options=core/options.zig -femit-bin="$out/avatar.wasm"
