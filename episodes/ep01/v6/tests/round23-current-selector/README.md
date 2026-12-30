# Current R22/R23 terrain selector

R22 removed the decorative grass-like `borderChenille` layer entirely, so the earlier `rugPile` query is intentionally retired. The original R21 selector proof is retained in its own frozen source context; this is the current selector/coat contract. The optional terrain cache module and old default/route-only/legacy loaders retain exact hashes.

Run from repository root:

    INTEGRATED=1 node episodes/ep01/v6/tests/round23-current-selector/loader-contract.mjs .

For exact R22 source hash provenance, run with `BASELINE_HASHES=episodes/ep01/v6/tests/round23-current-selector/current-R22-hashes.json` from the R22 commit checkout. On a later chair/world fix the actual auxiliary source hashes change, so do not use that frozen source manifest as proof of identical full source. The selector still checks actual main.js expressions, dark/grey, retired rug query, all162 combinations and exact optional loader hashes. No browser or route geometry claim.
