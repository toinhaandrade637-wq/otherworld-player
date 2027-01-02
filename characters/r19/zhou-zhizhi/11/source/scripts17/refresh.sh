set -eu
cp lin17/shaders/*.wgsl native17/shaders/
cp lin17/studio/shaders/*.wgsl native17/shaders/
cp lin17/studio/{groom,packets,motion,hair-dynamics,lens,portrait}.js native17/
cp lin17/studio/textures/{skin-*,lips-*,body.avif,eye.avif} native17/textures/
cp lin17/web/{avatar,compile,worker}.js native17/
cp lin17/{NOTICE,LICENSE} native17/
python3 -B scripts17/engine.py
