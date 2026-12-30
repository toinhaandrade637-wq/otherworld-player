# Standalone walk entry (R20/R21)

Run from the repository root:

    node episodes/ep01/v6/tests/round20-quick-walk/quick-walk-ui.js
    node episodes/ep01/v6/tests/walk_input_clock.js
    node episodes/ep01/v6/tests/walk_input_natural.js

The first test extracts the actual main.js entry/exit, refresh and direction-button handlers into a small DOM fixture. It proves that rejected starts do not collapse the panel, successful starts enter the existing human walk mode, all four step commands use the original walk command path, and exit and micro-mode exit update the controls. It checks the actual HTML structure including active embedded touch controls and hidden evidence/inactive mode (R21). The two existing tests exercise the original keyboard steering, acceleration and swept collision logic with a planar fixture. No current browser-layout, raster or full actual room traversal claim; the earlier R16 original native room route evidence is unchanged by this UI-only adjustment.
