# S2 local limewash weather, independent candidate based on e0d639e

## Real coastal references
- Staithes Conservation Area appraisal, North York Moors National Park
  Authority: historic fishing buildings mainly stone/brick, often painted
  or rendered; traditional rainwater goods and maintained homes, not
  derelict ruins. https://www.northyorkmoors.org.uk/planning/building-conservation/conservation-areas/conservation-area-appraisal-and-management-plans/Staithes.pdf#page=17
- Historic Environment Scotland, Auchmithie North Sea fisher cottage:
  harled grey facade and painted openings.
  https://portal.historicenvironment.scot/apex/f?p=1505:300:::::VIEWTYPE,VIEWREF:designation,LB4732
- Historic Environment Scotland, Newhaven 62 Main Street:
  stone below, harling/limewash above, fishing-village vernacular.
  https://portal.historicenvironment.scot/apex/f?p=1505:300:::::VIEWTYPE,VIEWREF:designation,LB43709
- SPAB Limewash: matte finish and varying weathered colour; temporary
  rain darkening. https://www.spab.org.uk/advice/limewash
- Historic England traditional building fabric: rain absorption, drying,
  capillary-active lime render. https://historicengland.org.uk/advice/technical-advice/retrofit-and-energy-efficiency-in-historic-buildings/traditional-buildings-and-energy-efficiency/properties-of-traditional-building-construction/
- SPAB damp guidance explains cill drips, eave detailing, rainwater
  disposal, foot drainage. https://www.spab.org.uk/sites/default/files/SPAB%20Control_of_Dampness_Edn_01_Rev_01_0.pdf#page=15

These inform the fictional material treatment, not a claim that all
historical window frames are zinc/lead (many references retain timber).
The existing user's grey framed windows retain their geometry/painted
character; only exposed narrow edge wear has localized metal response.

## Original problem
e0d actual same-camera work2_A/B shows nearly uniform new white panels,
high contrast to dark roof; source lime map low-value contrast and
generic height bands. Original sampleWallWeather noninstanced gable
vChalkP uses local position, not actual island frame, creating incorrect
floor/eave height. No new house or resized entrance needed.

## Candidate
Per house 5 independent A/B exposure fields, actual geometry registration
5–7 survey-measured window openings (sill endpoints, true local height)
plus original actual downpipe and eave/gable slope. Weather driven by
local exterior face orientation, actual rain shelter/wind difference,
capillary foot band above structural plinth, drips below measured sill
ends, actual pipe stain, the two existing masonry-repair corners.
Muted warm/grey lime variants. True 2–14 mm aggregate and 8–24cm tooling,
~1mm shader height gradients (no mesh displacement), matte dielectric
lime, localized damp roughness, aged painted grey frame edge wear/lead
patina. Source stone texture retained, glass/door leaf and all trim
geometry unchanged. Correct island-frame local projection via
inverse island matrix × model matrix × instance matrix, so actual
gable and B gravity flip do not invert capillary marks or rain.
No copied photographic image or new generated bitmap. No global
exposure or random stains. Shader program shared per material kind.

## Evidence
- verify.js/log: actual e0d/new builders, two faces. 8,375 original
  instance matrices and geometry position/index identity multiset equal,
  all non-instanced mesh positions, original anchors exactly equal.
  16 registered routes, 14 pass originally and still pass, two prior
  failures preserved, 4,274 actual steps, no regression.
- Each home actual opening geometry registers 5–7, its own downpipe and
  roof. 20 material objects per face, shader hooks/uniform binding checked.
  71→83 mesh batches per face due independent finishes, no extra triangles.
- camera_rays.js/log: original local work2 upper/lower camera, real ray
  first-hit meshes from all five house families on both faces. CPU
  evaluates the same weather field at actual hit surfaces (not final pixel/
  lighting render). Near-house capillary damp maximum ~.5, sill/downdrains
  localized. Distant faces with few pixels receive sparse samples.
- GPU shader compile/render, actual appearance and performance not yet
  tested. Need compare original work2_A/B at native resolution, inspect
  close sill/foot/side gable, ensure window/door remain clear.

Integration patch only islands.js against e0d639e. Do not overwrite later
geometry/source changes; apply minimal patch or manual hunks.
