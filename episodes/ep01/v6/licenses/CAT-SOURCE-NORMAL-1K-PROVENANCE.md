# Optional source-normal review (R62 independent candidate)

The normal atlas derivative is from the exact same Grab3D Tabby Cat CC0 full-quality asset previously documented in CAT-V33-PROVENANCE.md. Original source: https://grab3d.com/dl/cat/cat.glb; model page: https://grab3d.com/models/animals/cat/. Official license and source manifest are included alongside this file; both match their earlier recorded hashes exactly. The source is AI-assisted by Grab3D, not a photograph, measured animal hair or an exact reproduction of a user-provided reference.

| Source / derivative | Bytes / dimensions | SHA-256 |
|---|---|---|
| Full original GLB (not distributed here) | 30,508,712 | `1f6af2bf9d0cb49765c7fd681f9d94cef0f014ddb1a000a2cb5bcc8dd3a8140c` |
| Current original light runtime GLB (unchanged) | 11,706,732 | `8ea4b332421972870000da7374e54c0d3f3b47c588e0b7a656ea37a3a3114a09` |
| Full original normalTexture JPEG (not distributed here) | 4,722,668 / 4096×4096 | `a7ed7d309981b6ac55e2184234028d5f178318cba01ff462bd74f88463982f87` |
| Current original light baseColor JPEG (unchanged) | 283,962 / 1024×1024 | `e168666093666f443d69b391fa580bb07a71ee322672cb52d2346d5bb1ae5dc2` |
| Current original light shared metallic/roughness JPEG (unchanged) | 1024×1024 | `04f2da669fec815614da5a54930c34fc8ed8535d23bb1308902ac67e737d94e4` |
| Source-normal 1K derivative PNG | 1,421,358 / 1024×1024 | `955bbed46c9268ed675d495b5ea53cac7bb6bf81e29cfb8ec8825572348e5880` |
| Derivative decoded RGB pixels | 3,145,728 | `f87627a6b88e5ae05eb726f120602f1081466ab00a68e04d4ef07e7fef55e8cf` |
| Official license | 665 | `a15412842aa03ed7746551767e80808a9303edbbca02a06cfbcf354dfbd0ad27` |
| Official source manifest | 1,056 | `c4c6fd5d101ee86d4b5165162f0c9686dc12fb66086867b7f54fca0eb99ee4c9` |

The derivative averages each source 4×4 normal-vector block, renormalizes and stores losslessly as RGB PNG. See tests/derive-source-normal-1k.py. No new noise, texture pattern, procedural fur, pigmentation, silhouette, geometry, UV, roughness or metallic value. It uses the same authored UV atlas. Only the optional PNG is a new runtime asset; the 4K source is not bundled or requested.

Native source alignment: source full/light UV atlas baseColor RGB correlation .994/.995/.994 after downsample; 99.9746% of light vertices match a nearby full-source UV within 8 full-resolution texels. Of 12,000 area-weighted actual light triangle centroid samples, 11,996 valid full-source projected triangle/tangent pairs; P95 UV delta .872 texel. One tangent handedness mismatch and one pre-existing smooth normal geometry outlier; no claim of exact high-poly reconstruction. Original full runtime derivative-tangent normalScale [1,-1], no explicit tangents, flipY false, data color space. Optional wrapper preserves this orientation and all other existing material properties.

Original source normal atlas has 39.98% actual light surface area with deflection >5°; 5.76% >15°. Source vector 1K resample average directional error 4.27° versus full source at actual light UV samples, so it does not claim 4K detail or photographic fur.

Runtime gate: exact single `catNormal=source1k` with global-r160 static source only. No-query remains unchanged; unknown/duplicate/legacy requests do not select the optional wrapper. The optional PNG is hash/length/dimension verified before first upload; source loader remains unchanged, existing source textures are not closed or altered. Native tests are not WebGL/pixel or frame-budget validation. Do not promote to default without real identical-camera A/B and performance checks. The current static cat remains physically unsuited to walking/contact gameplay; the independent animated rig is not part of this material option.
