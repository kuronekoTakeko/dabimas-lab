# STEP 2-B independent model contract (prototype 1)
2026-12-08

This is an isolated Node/CommonJS prototype, not a PWA release. It does not import the legacy hard-mode explorer or write storage. The STEP 1 v173 module and its v152 factor dependency remain unchanged.

## Input and output
- `pedigree-model.cjs::inspect({horses,steps,finalId})`: unique horse IDs, explicit sex and kind (`owned-sire`, `public-mare`, `ancestor`, `planned`), parent IDs for historical/public records and exactly one producer for each planned horse. Each step has `id`, `outputId`, `sireId`, `damId`. Owned sire eligibility requires `owned === true`; rights zero is allowed. The adapter is only for the caller-supplied public master records, not arbitrary ownership claims or an authentication layer.
- `public-record-adapter.cjs::project(record,ownership)` projects the legacy public master with Japanese path strings (up to four generations of male positions). Missing dam names remain null; historical occurrence IDs are scoped to root ID and path, not assumed real horse identities. The adapter requires an explicit sex and exact record ID ownership supplied by the caller. It rejects duplicate or unsupported paths rather than guessing.
- `inspect` produces dependency-first order, direct step dependencies, 62 possible ancestral positions and the 31 male evaluation positions defined by STEP 1. `valid` means only structural checks passed. `complete` means the 31 male names/positions are available, not that every factor or real identity is known. Missing records, malformed factors and planned factors are not observed factors. Actual zero follows the existing v152 evidence convention. Planned factor targets are not propagated to recorded-factor totals. `gameVerified`, `abilityVerified`, and `productionApproved` are always false.
- Cycles, duplicate IDs/outputs, invalid parent sex, historical dependence on planned horses and unused planned steps are rejected. No fixed nine-step requirement is imposed by the new structural model.

## Remaining gates
The public projection is not yet connected to the live app's ID normalization, master reconciliation, mare grade selection, homebred records or save schema. Deduplicate identical shared public records across branches with identity/source verification before joining them; the current model rejects duplicate registry IDs. Cross identity (same horse versus variant), derived versus independent crosses, nitro and lineage weighting, actual breeding risks, DDS/DSS/legacy anchor constraints and STEP 1 scoring bridge remain separate unfinished work. An unknown historical dam is not a newly created named horse. No theory or SP/ST value is asserted. Graph depth and search limits are not yet production hardened.

## Local test commands
`node --test tests/step2b-model.test.cjs tests/step2b-public-adapter.test.cjs`

Optional private test: supply `DABIMAS_TEST_JSON` locally and run `node tests/step2b-real-projection.cjs`. Do not commit input or its personal output. This script tests direct pairs and master projection, not optimal multi-generation searches or actual game performance.

GitHub main still requires baseline reconciliation with the reported v175 and v176-dev1 archives. Keep the prototype outside index.html, app.js, sw.js and the release process until all integration/release gates pass. No new external game-mechanics research was used for this structural change.
