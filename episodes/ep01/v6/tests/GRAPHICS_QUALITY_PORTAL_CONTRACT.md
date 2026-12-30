# Shared header integration proposal (not applied)

Scope: EP01 does not edit the shared portal, studio-bridge.js, or other scenes. The owner of the unified portal should introduce or reuse the header quality selector beside #light-control. Current public eb757cf had no header selector; groupKind treated an unknown quality group as settings and command cancelled active path playback for all commands except light:*. These are blockers to claiming visible shared header support.

## Scene contract

The existing episodeAdapter forwards scene getStudioState and invoke. EP01 supplies model metadata graphicsQuality: {mode:'auto',label:'自动',adaptive:true,pixelRatio:1,targetPixelRatio:1} and groups with id:'quality', label:'画质' and four items, each type:'button', with id ep01:quality:auto / ep01:quality:low / ep01:quality:standard / ep01:quality:high, label 自动 / 流畅 / 标准 / 高清, and active status. Use the current scene adapter invoke(item.id,item.value); no hardcoding EP01 or calling another renderer. EP01 also tolerates invoke('ep01:quality','high') for a select-based UI. Legacy adapters may have a select item settings:quality with options, or a button cycling quality. Shared owner should expose the actual scene's available controls and options, not create a set of pretend tiers.

Native standalone EP01 header has visible #graphicsQualitySelect (scene header hidden by design when embedded; unified header required for embedded mode). Storage key is human-game:ep01:graphics-quality:v1, no cross-scene quality writes. qa=1 starts Auto and does not write preferences.

## Suggested minimum shared integration

- Beside #light-control, add #quality-control with actual menu/select, label 画质 and current mode label, accessible radio state, disabled until current ready scene supplies supported items. Reuse .light-control / .light-menu styling if convenient. Never fake an active option for unsupported adapters.
- Extend groupKind with quality -> quality, then render quality from current studio snapshot next to renderLight(next) in updateStudio; don't render quality group exclusively under Settings. Retain fallback legacy settings entry only where useful.
- Exempt presentation actions from path cancellation, e.g. const presentationOnly=id.startsWith('light:')||id.startsWith('quality:')||/:quality(?::|$)/.test(id); if(!presentationOnly)endPath();. This covers EP01 and settings:quality. Don't call setCamera, exit walk, reload or reset gameplay when an in-place action exists.
- Close/reset quality menu on scene switch, clean mode, Escape and outside click; re-render from new scene state and avoid collapsing distinct native EP03 header. EP03 explicitly hides portal header controls; its owner should mirror actual native quality toggle where its light controls live.
- Test actual UI control with actual buffer dimensions and movement before/after selection. A URL CPU fallback isn't proof of live manual tiers. Test scene switching and reload, verify no duplicate timers/game-state reset.

## EP01 acceptance

At 800x450 CSS DPR1: auto=1, low=.72, standard=1, high=1.5; only Auto adapts during actual moving walk. Fixed presets capped by viewport pixel budgets (1.5M/3.3M/6.0M) and 4096 maximum dimension. Evidence screenshot API temporarily uses full historical device ratio at minimum, retaining the higher manual ratio when selected, and restores view buffer. Native controller and source invoke-isolation tests PASS; shared header and actual WebGL are separate gates, not covered by Node proof.
