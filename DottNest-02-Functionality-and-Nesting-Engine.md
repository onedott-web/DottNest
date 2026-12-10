# DottNest — Phase 02: Functional Implementation & Precision Nesting Engine

**Precision in Every Placement.** • OneDott • Obsidian & Mint  
**Prerequisite:** Implement and test Phase 01 UI blueprint first.  
**Goal:** Replace every fixture adapter with honest, local, usable functionality while preserving the approved interface.

## 1. Master instructions to Codex

Build DottNest as an offline-first shape nesting application for letters, signage, logos, MDF, acrylic and other flat materials. This is a layout/export tool, not a laser machine controller. Prioritize correct geometry, physical dimensions, non-overlap and transparent limitations over speed or impressive utilization numbers. Never silently resize, drop, mirror or modify pieces. Do not implement rectangle-only packing as the final engine. Do not claim mathematically optimal packing or production readiness without evidence. Do not add login, paid API, cloud database, subscription, upload service or unnecessary pages.

Inspect the Phase 01 codebase, reuse its architecture and design tokens. Replace mock services incrementally, keep types stable or migrate deliberately, and write tests alongside implementation. Work independently through routine implementation choices. Report blockers rather than substituting misleading fake output. Run build/typecheck/lint and tests after each milestone. Deliver actual source, test fixtures, performance measurements and documentation, not just a plan.

## 2. Stack & no-recurring-cost strategy

| Component | Recommendation |
|---|---|
| App | Next.js + TypeScript, static-export-compatible client routes |
| UI and canvas | React, React Konva, Zustand, Lucide |
| Geometry | Clipper2 C++/WASM or audited compatible library; integer polygon operations |
| Nesting | Custom NFP/IFP, candidate placement, heuristic and genetic search |
| Background execution | Web Workers + transferable typed arrays |
| SVG | DOMParser in safe inert context, custom normalized geometry adapter |
| DXF | MIT dxf-parser as candidate, verified writer or custom writer for supported entities |
| PDF | PDF.js operator processing candidate for import; permissively licensed vector writer (e.g. pdf-lib) for export |
| Raster tracing | Permissively licensed contour-tracing implementation, optional WASM |
| Storage | IndexedDB with repository abstraction; local file download/open fallback |
| Tests | Vitest or equivalent, Playwright for browser workflows |
| Desktop | Optional Tauri + local static assets; target Windows x64 first |

Review actual licenses of each selected package and transitive dependencies, including wrappers and fonts. Keep THIRD_PARTY_NOTICES and lockfile. Prefer permissive MIT/Apache/Boost/BSD libraries. Do not bundle copyleft converters without evaluating obligations; no commercial API dependency. No server needed to optimize. Self-host locally or package desktop build; web hosting and signing costs are optional external expenses. Offline web install should use an explicit cached app shell with versioned assets; do not claim offline availability before first successful load/cache.

## 3. Architecture and canonical geometry

Recommended separation:
- core/units: conversion and precision policy
- core/geometry: curves, transforms, flattening, topology, clipping, offsetting, spatial queries
- features/import/adapters: svg, dxf, pdf, raster, project, conditional conversion
- core/nesting: candidates, NFP/IFP cache, search, scoring, placement
- core/validation: independent final checker
- features/export/adapters: svg, dxf, pdf, png, jpg, project, zip
- features/project: storage, migration, history and recovery
- workers: import, nesting, validation/export where useful
- stores: UI and domain state separately
- desktop: optional local file system and conversion adapters

All physical geometry in millimetres using a documented canonical top-left x-right/y-down coordinate convention. Keep canvas transforms separate. DXF export adapts to the target y-up convention; SVG/PDF apply explicit origin transforms. Define angle sign and rotation pivot (local origin) once, test all conversions. Internally keep double-precision coordinates for analytic geometry; clipping kernel uses scaled integer values with overflow checks. Do not round source geometry to display precision.

### Domain data contract

| Type | Essential fields |
|---|---|
| SourceFile | id, name, format, hash, originalUnits, unitDecision, byte reference, diagnostics |
| CurvePath | ordered line/quadratic/cubic/arc segments, closed, transform provenance, operation, source layer |
| PartDefinition | id, sourceId, name, outer contours, hole hierarchy, engraving/open paths, exact source curves, computed bounds/area, quantity, inclusion, orientation constraints, grouping, geometryRevision |
| PartInstance | id, definitionId, sheetId or staging, xMm, yMm, rotationDeg, mirrored, placementLocked |
| SheetDefinition | id, widthMm, heightMm, margins, keepOutPolygons, materialLabel, count/limit |
| NestSettings | gapMm, kerfMm, clearance basis, rotation policy, mirror, hole packing, grain direction, quality/time budget, seed, objective, sheet limit, toleranceMm |
| Project | schemaVersion, id, name, sources, definitions, instances, sheets, settings, revision, timestamps |
| NestJob | jobId, inputRevision, seed, status, elapsed, evaluated count, best score |
| LayoutResult | inputRevision, placements, unplaced reasons, per-sheet metrics, score, solver metadata |
| ValidationReport | layoutRevision, settingsHash, checkedAt, passed, errors, warnings, affected instance IDs |

Maintain distinct model concepts: selection (temporary UI), inclusion (eligibility), quantity (copies), group (rigid assembly) and lock (fixed placement). Immutable original curves are the source of export. Working polygons are cached by geometry revision and tolerance; rederive when transform or settings change. Do not export surrogate polygons when original curves can be represented in target format.

## 4. Import pipeline — each letter becomes an individual item

Pipeline: select files → inspect signatures and limits → parse → convert units and transforms → normalize curves → topology/grouping → diagnostics → review → commit project. Worker parsing where feasible; progress/error per file. Accept multiple files and append by default. Replace asks confirmation. Valid files survive a bad file. File extension is a hint, not sole validation.

### Supported format matrix and limitations

| Format | Import | Production export |
|---|---|---|
| SVG | Yes, supported vector subset | Yes |
| DXF | Yes, documented 2D entity subset | Yes, documented DXF version/entity subset |
| Vector PDF | Supported paths with review; no claim of arbitrary PDF fidelity | Yes, vector paths |
| AI | Only verified PDF-compatible content via PDF importer | Export PDF/SVG for Illustrator, not native AI |
| EPS | Optional vetted local converter with license review | Optional vector PostScript adapter/conversion, honestly reported |
| CDR | Optional local conversion to SVG/DXF/PDF | No native CDR promise; export interoperable SVG/DXF/PDF |
| PNG/JPG | Explicit trace workflow with physical dimensions | Raster preview only, not production cut vectors |
| .dottnest | Native project schema | Native project save/download |
| ZIP | Not necessary for arbitrary import | Multi-sheet export bundle |

Do not advertise conditional formats as fully supported. Build detection and helpful instructions to export curves/outlines from CorelDRAW, Illustrator or other design tools. If any adapter cannot faithfully represent content, show precise unsupported features rather than silently skipping paths.

### SVG

Handle path (absolute/relative commands M/L/H/V/C/S/Q/T/A/Z), rect including rounded corners, circle, ellipse, polygon, polyline, line; nested groups and affine transforms; viewBox, preserveAspectRatio, width/height with mm, cm, in, pt, px (96 CSS px/in convention); internal use references with cycle limits. Honor fill-rule evenodd/nonzero and topology. Support physical size review if missing or inconsistent; percentage sizing without reliable viewport requires confirmation. Reject or explicitly flag unsupported live text, clipping/masks, complex filters, patterns, external assets; never treat filled bitmap as cut geometry automatically. If text conversion is later supported, require local font and glyph outlines, correct complex-script shaping or report limitation.

Preserve local groups, original curve commands and transforms as appropriate; apply accumulated transforms to precise normalized geometry. For nonuniform transformations of arcs, transform mathematically or convert to bounded-error cubic segments with explicit diagnostics. Strokes normally represent centerline vectors, not necessarily physical boundaries; user selects stroke outline conversion explicitly where needed.

### DXF

Handle LINE, LWPOLYLINE including bulges, POLYLINE 2D, CIRCLE, ARC, ELLIPSE and SPLINE when supported; handle closed flags; INSERT/BLOCK expansion with transforms and recursion limits; layer names and units from headers. Unitless files require user confirmation. Convert y-up appropriately. Reject unsupported 3D, unresolved external references, hatch-only geometry, text without outline support and unknown entities with diagnostics. Do not assume each LINE is a part. Stitch compatible endpoints on same operation/layer using configurable tolerance, preserve original geometry and report any gap closure. Ambiguous branching requires review.

### PDF and PDF-compatible AI

Do not rasterize vector cut files as default. Read drawing operators, graphics state save/restore, transforms, paths, paint operations, page box and units (points → mm accounting for page user units). Choose pages and preview. Preserve distinct contour geometry. Support common simple vector PDFs first. Flag text/glyph outlines not supported, clipping, shadings, transparency, images and complex constructs when they can alter extracted geometry. Encrypted or malformed documents fail safely. Never silently extract invisible or clipped content as a cutting part.

### Raster trace

PNG/JPG are images, not scale-accurate vectors. Show threshold, inversion, channel/alpha selection, despeckle, simplification and contour preview. User specifies W/H or DPI and confirms measured scale. Trace silhouettes and holes; mark all approximations, allow review, and never automatically add engraving/cut geometry without confirmation. PNG/JPG export is preview-only.

### Individual parts and hole detection

1. Create closed candidate contours; retain separate open paths for review/engraving only.
2. Remove exact duplicate cut contours within explicit tolerance only after reporting them; detect self-intersections, zero-area loops and near-degenerate edges.
3. Build containment tree using robust point-in-polygon and segment tests. Apply fill-rule and nesting parity where appropriate.
4. Each independent filled connected component becomes a candidate part. Outer contour + enclosed voids belong to same part. Example: letter O = one part, one hole; letter B = one part, two holes. An island in a hole may be a separate part or intentional group.
5. Preserve intentional source groups; disconnected glyph fragments such as i-dot and complex logos are not always inferable. Offer split/merge, rigid group and visual review; never guess character names. Anonymous items use Part 01, Part 02 etc. Retain layer/source attribution.
6. Attach engraving geometry to part only if grouping/containment is reliable; ambiguous paths remain unresolved. Ignore/non-cut operations excluded from packing footprint only if physically appropriate; flag engraving outside its assigned part.
7. Calculate width/height using accurate extrema for curves (not merely control points), area accounting for holes, thumbnails and validation status.
8. Commit definitions and quantity instances; sidebar immediately displays individual thumbnails and dimensions. Default include eligible shapes; ineligible shapes show reasons. Bulk inclusion independent of canvas selection.

Fixture requirements: SVG with A/B/O shapes and correct holes, separated letter outlines, overlapping contours, grouped multi-part logo, i-dot ambiguity, nested transforms/use/viewBox, mm/in/px and unknown units, mixed cut/engrave, duplicate paths, open contours, malformed input; DXF with arc/bulge/circle fixture and unitless file; multipage simple vector PDF.

## 5. Precision geometry kernel

- Choose explicit unit scaling for integer operations; e.g. 10,000 integer units/mm gives 0.0001 mm grid, but actual accuracy is limited by approximations and source precision. Check coordinate ranges, accumulated transforms and area arithmetic before clipping; never overflow or silently clamp.
- Flatten Bézier/elliptical curves adaptively using maximum chord-deviation criterion, including extrema; default tolerance 0.05 mm, configurable after benchmarking. Record error bound per part. Reuse exact curves for export.
- Use robust polygon winding, containment, Boolean union/intersection/difference, Minkowski operations and offsets; topology-aware handling of holes and concave contours. Repair only explicitly supported cases and expose diagnostics; do not silently change manufacturing geometry.
- Collision clearance must account for approximation uncertainty and integer rounding. Use conservative expanded footprints for placement/validation; no bounding-box-only collision checks. Bounding boxes and R-tree/grid spatial index are broad phase, not final answer.
- Distinguish true positive overlap from touching boundaries. Zero gap means touching may be permitted only after explicit warning and conservative validation; common-line cutting is out of scope.
- Sheet usable region is rectangle minus configured margins and keep-outs. Polygon footprints cannot intersect keep-outs. Keep-out creation supports rectangle/polygon with self-intersection validation.
- Holes can host other parts only when enabled, correctly classified and large enough under conservative clearance; no overlap with enclosing part solid material. Warn about physical cut sequencing and workholding. Never enable by default.
- An approximation result is not an absolute manufacturing guarantee; expose tolerance, source dimensions and verification status. Validate with actual exports and physical scale sample in CAM before production.

### Spacing and kerf policy

Gap is minimum edge-to-edge spacing between finished contours. Default gap 2 mm. Kerf is user-provided cut width, default zero; no automatic compensation of exported design curves. If conservative tool-center clearance mode is selected, define effective separation = requested gap + kerf (documented conservative convention); apply half separation per part plus flatten/rounding uncertainty. Document margin and keep-out basis explicitly: margin is to finished contour; in conservative mode add half kerf plus uncertainty to boundary checks. Avoid double applying offsets across NFP and final validation. Show effective value in inspector. Actual inside/outside kerf compensation belongs in verified CAM workflow; do not move original outlines silently.

## 6. Optimizer — true-shape nesting, not rectangle packing

### Job preparation

Snapshot project and selected inclusion set by revision; expand quantities to unique instances. Validate positive dimensions, margins, spacing, limits, finite angles, maximum record complexity and topology. Fixed placements remain immovable. Exclude unresolved or explicitly ignored definitions with reasons, not silently. If part cannot fit any usable sheet orientation, report oversize. Set rotation orientation lists per part; intersect with grain/lock policy, deduplicate symmetric orientations only when full geometry and operations match. Mirroring default off.

### Candidate placement

1. Convert working geometry to conservative collision footprints, preserve concavity.
2. For each permitted rotation, calculate inner-fit region (IFP) in sheet available region or equivalent configuration-space construction.
3. For nearby placed footprints, compute forbidden relative translations using No-Fit Polygon (NFP; Minkowski sum of fixed and reflected moving footprint). For nonconvex and hole geometries use decomposition/Boolean operations or a verified robust NFP algorithm. Never assume convex hull is exact NFP.
4. Subtract forbidden regions from feasible translation region; add candidate vertices, intersections, sheet/margin boundaries and permitted hole regions. Evaluate bottom-left/top-left placement and compactness heuristics.
5. Validate candidates using broad-phase bounds then actual conservative intersection / distance and containment. Reject every inadmissible candidate.
6. Rank by objective and deterministic tie-break; place best candidate or try another sheet. If candidate method cannot handle some topology, safe fallback can try sampled positions with full narrow-phase validation; label degraded optimization rather than pretending exact NFP.
7. Cache by geometry hashes, rotations, spacing/tolerance and mode. Bound cache memory; invalidate on edits.
8. Return all placed and unplaced instances, original IDs, transforms and diagnostics.

### Search strategy

- Baselines: descending net area, max dimension, bounding-box area, perimeter/irregularity and seeded shuffled orders.
- Greedy placement provides initial result; improve by multiple order/rotation trials, swaps, insertion, local compaction and reinsertions. Add genetic search using permutation of instance IDs, allowed rotation decisions and optional sheet-choice bias. Use order-preserving crossover, valid mutation, elitism and diversity; repair duplicates/missing IDs. Never evolve unconstrained arbitrary collisions as accepted layouts.
- Evaluate every trial against a deterministic lexicographic objective: (1) fewer unplaced required instances, (2) fewer sheets used, (3) lower occupied extent or compactness depending on objective, (4) better usable remnant/edge alignment, (5) deterministic tie-break. In strip mode prioritize occupied length for chosen fixed width after all required parts placed, constrained by sheet limits. Do not maximize total fixed part area — for same instances it is constant.
- Allow fixed sheet count or auto sheet creation within explicit cap. No resizing, substituting or quantity loss. Multi-sheet strategies should attempt redistribution from least-used sheet and retain best valid solution.
- Offer Fast 5s, Balanced 30s, Thorough 120s as configurable initial budgets, not promised runtimes or performance. Return best validated candidate within budget with cancellable work; allow refine from prior result. Reproducibility with fixed seed and fixed iteration budget (wall time alone may vary).
- Optimize empty space intelligently: compact parts into a corner/edge where appropriate, use concave gaps, optionally utilize holes; report remnant geometry with honesty. Do not claim maximum global optimum.

### Background job contract

Use dedicated Worker per active nesting job or managed worker pool. Messages carry jobId/inputRevision:
- start(snapshot, seed, budget), stopKeepBest, cancelRestore
- progress(elapsedMs, evaluations, placedCount, score, optional meaningful total)
- best(layout), done(layout), cancelled, error(code,message,diagnostics)

Cooperative cancellation between bounded batches; hard terminate if unresponsive. Throttle progress/preview updates; validate before marking best as valid; final independent validation mandatory. Ignore stale messages from old jobId/revision. Lock or queue settings changes during run. Stop keeps best valid result; Cancel restores prior snapshot. If worker crashes, keep previous validated result and show recovery options. Never freeze main thread or make a progress percentage up.

## 7. Editor, selection, shortcuts and live feedback

Implement all Phase 01 toolbar, inspector, canvas and shortcut actions. Selection and inclusion separate, synchronized sidebar/canvas. Quantity change creates/removes uniquely identified instances with confirmation if deleting placed ones; excluded definitions retain staged data, excluded instances aren't exported as cut parts. Drag/move/rotate updates exact transforms, never scales. Arrow nudges in mm, rotation obeys lock/grain permissions, rotate mirrored state only if allowed. Stage and sheet switching preserve selection state where useful. Marquee and hit testing use geometry, including holes, not filled bounding boxes; prioritize visible selected handles. Pan/zoom never changes model dimensions.

- Group/ungroup preserves rigid local transforms; nesting treats rigid group footprint as union of constituent solids and intentional spacing constraints. Define whether internal members may touch; prevalidate group; no accidental independent rotation.
- Copy/cut/paste duplicates geometry references and creates fresh IDs; cut only removes after internal clipboard commit; undo/redo works.
- Placement locking preserves valid transforms; if locked geometry conflicts with new settings, block nesting or offer unlock, never silently move.
- On manual interaction use throttled approximate collision feedback; on commit run exact conservative checks. Keep invalid manual placement visible with explicit errors and block cut export until fixed.
- History via command patches/structural sharing, meaningful transaction per drag or settings change, bounded memory; optimization commit is one undoable operation. Undo/redo cancels or supersedes stale validations.
- Project revision increments on relevant edits. Validation result includes revision and settings hash; stale validation cannot authorize export.

Shortcut table is the canonical registry from Phase 01; implement its handlers and tests (Ctrl/Cmd+I/O/S, save copy, export, undo/redo, select all active context, duplicate, clipboard, delete, group, V/H/M, hold Space, R/Shift+R, L, arrow/Shift arrows, +/-/0/1/2, G, Ctrl/Cmd+Enter, Escape, Ctrl/Cmd+K, ?, Tab). Avoid intercepting text, native controls, modal input, browser-reserved keys; provide menu equivalents. Do not treat Ctrl+A as inclusion toggle. Allow keyboard shortcut help and optional remapping with conflict detection.

## 8. Independent layout validation

Build validator as separate module from candidate scoring; call after every completed job, before production vector export, and after manual edits. Validate:
- All expected included instances appear exactly once across sheet placements or explicit unplaced list.
- Source/definition IDs valid; no scaling, prohibited mirroring, angle changes or locked-position movement.
- All paths finite/closed where required; no unresolved/unsupported manufacturing geometry, invalid topology or duplicate cuts.
- Correct sheet assignment and usable region containment including margins/keep-outs.
- All distinct solid occupancies disjoint under selected gap, tolerance and clearance policy; check hole-hosted parts explicitly.
- Dimensions preserved comparing source analytic geometry and rigid transform; no unexplained conversion or rounding.
- Engraving operations retain original relationship; unsupported/open cut contours blocked; open engraving paths allowed.
- Layout revision current, reports affected IDs and exact issues.

Issue levels: error (block production export), warning (explicit acknowledgment where material or format risk), info. Partial valid placements are not equivalent to complete job. Offer exporting placed parts only after explicit confirmation with unplaced count/names and clear filename/report; never silently omit. Export project backup and raster preview even if invalid with prominent “not validated” label. Validate on actual serialized round-trip where feasible (especially SVG/DXF/PDF bounds). Final report states numeric tolerance and limitations. Independent checker may share geometric primitives but not candidate-generation assumptions.

## 9. Metrics and result presentation

For each sheet compute:
- Gross sheet area = W × H; usable area = area after margins and union of keep-outs.
- Part net material area = sum of non-overlapping solid contour areas, holes subtracted, not bounding boxes. Engraving does not add area.
- Gross utilization = placed net area / gross sheet area × 100. Usable utilization = placed net area / usable area × 100; label distinctly, avoid divide-by-zero.
- Unused gross area = gross area − placed net area. Not all unused area is reusable: distinguish margins/keep-outs, disconnected remnants and holes. Effective remnant may use conservative footprint difference; label method.
- Occupied length measured along sheet feed axis, including relevant margin basis, separate from geometric bounds; total across sheets reported explicitly.
- Requested/placed/unplaced counts, sheet count and elapsed time. No invented efficiency values.
- If comparing manual/baseline and optimized results, use identical inputs and units; savings refer to actual sheet count or occupied length, not hypothetical material cost. Optional local cost per sheet input clearly user-supplied.

Render summary and per-sheet tabs, exportable optional JSON/CSV job report with settings, seed, solver/version, counts, dimensions, warnings and validation status; report is not cut file.

## 10. Export pipeline — preserve physical size and vectors

Snapshot validated project; validate again if stale; choose sheets, format, unit convention, operation layers, ordering, export mode, naming convention; preview physical page/sheet size. Show warning for format-specific approximations. Build from original paths plus exact rigid placements, not thumbnails or flattened collision polygons. Apply dimensions/coordinate transforms exactly once. Preserve holes, disconnected groups and engraving/cut metadata where supported. Do not export grid, handles, labels, margins, fills for visualization or sheet border as cut geometry by default. Optional sheet reference on explicitly non-cut layer, warn if target CAM might ignore layer semantics.

| Output | Implementation requirements |
|---|---|
| SVG | width/height mm, matching viewBox, path commands, no external dependencies, cut/engrave groups, no unintended fill or stroke expansions |
| DXF | Document version (e.g. R2000 or compatible supported subset), INSUNITS when supported, correct y-axis conversion, 2D paths as supported LINE/ARC/CIRCLE/LWPOLYLINE/SPLINE; if flattening needed use explicit tolerance and expose approximation |
| Vector PDF | Page size in points using 72 pt/in; draw paths/curves and preserve vector operations; no rasterized cut layout; warn some CAM tools may treat PDF differently |
| PNG | Configurable pixel size/DPI background, clear “preview only”, include transparent option where appropriate |
| JPG | Configurable quality, background, “preview only” |
| .dottnest | Versioned JSON or archive with source references/embedded geometry as necessary, settings, sheets and layout |
| ZIP | One validated vector file per sheet + optional manifest/report; sanitized filenames, no path traversal |

For cut path ordering propose engraving first, inner contours before enclosing outer contours, and hole-hosted part operations before enclosing part releases; stable topological ordering and optional travel heuristic among available paths. Format/export sequence is advisory; CAM may reorder and real holding/cut strategy must be verified. No G-code or direct laser control. No automatic shared-cut merging or machine parameters. Verify import/export dimensions with target applications (e.g. LightBurn/RDWorks where available), document what was actually tested. Provide manual instructions for checking physical dimensions, object count and path ordering; do not claim compatibility without tests.

## 11. Local projects, reliability and security

- IndexedDB repositories for projects, preferences, presets, source blobs, thumbnails and autosave. Store schemaVersion, migrations and revision; atomic transactions, debounce autosave, explicit save control, dirty flag. Show quota/failure honestly and offer project download.
- Restore crash recovery snapshot as option, preserve original until user confirms. Duplicate/rename/delete local projects with proper confirmation. Keep no cloud storage or telemetry by default. Browser data eviction/clearing can lose local work; encourage .dottnest backups.
- Native file open/save where available and download/input fallback; Tauri permissions scoped to user-chosen paths; no broad shell command capability. Local optional converters allowlisted and invoked without shell interpolation; sandbox untrusted parsing where possible.
- Sanitize SVG XML (no scripts, event handlers, foreignObject, external resources or executable links), never inject untrusted SVG into DOM via innerHTML. Parse in inert context, render normalized trusted data. Disable network fetching of imported references. Handle parser bombs, deeply nested groups, zip bombs, recursion and huge vertex counts with configurable limits; fail gracefully. Validate JSON/project schema with no prototype pollution or arbitrary path reads.
- Bundle fonts/assets; no tracking or third-party calls. If offline web/PWA caching is implemented, cache only versioned application assets, not private file URLs; test offline restart. Desktop runs without network. Use Content Security Policy appropriate to local assets/workers/WASM.
- Optional Tauri Windows x64 packaging: installer, portable variant if practical, local dialogs, offline startup, signed builds optional (unsigned warning documented). No instruction to bypass OS security warnings.

## 12. Testing plan — required evidence

| Test area | Acceptance examples |
|---|---|
| Unit conversions | 25.4 mm = 1 in, 96 px SVG = 25.4 mm under CSS convention; PDF 72 pt = 25.4 mm; unknown units prompt |
| Curves | extrema, transformed circle/arc, flatten error bound, DXF bulges and spline support/diagnostics |
| Topology | O one hole; B two; concave L, nested islands, fill-rule, grouped i-dot review, self-intersection flagged |
| Gap | rectangles with analytically known clearance; exact boundary/touch cases; concave near collision; margin/kerf mode |
| Sheet | oversize part, keep-out, negative/NaN input, unit change (display only), sheet rotation |
| Nesting | irregular interlocking L shapes outperform rectangle baseline on chosen fixture; valid rotation, no mirror, locked positions, hole packing on/off, multi-sheet capacity, impossible placement, quantity completeness |
| Search | best score monotonic, fixed seed + fixed iterations reproducible, bounded stop, cancel restore, worker failure and stale jobs |
| Validation | deliberately overlap shapes or exceed edge; checker rejects; stale result blocks production export |
| Export | SVG/DXF/PDF import-back compare counts, dimensions, transforms, hole topology and layer metadata; raster previews not cut files; per-sheet zip |
| Editor | multi-select, select vs include, quantity, duplicate, group, transform locks, undo/redo, keyboard shortcut focus |
| Persistence | autosave, reload, recovery, migrations, quota failure, project round-trip |
| Security | malicious SVG script/external resources, huge input, invalid JSON, malformed files, recursive use/blocks |
| UI E2E | Home → import → review → parts list → include subset → settings → nest → validate → export → reopen |

Precision regression: establish per-format tolerances from explicit approximation and serialization policies; target faithful preservation of simple exact mm geometry to within 0.01 mm for exact-vector exports where supported, and bounded declared tolerance for curves requiring approximation. This is a test target, not blanket accuracy promise. Check source and output physical bounds independently; compare analytical fixtures. Record actual maximum error.

Benchmarks: predefined fixtures of 25, 100, 300 and 1000 instances with varied complexity; record hardware/browser, vertex counts, tolerance, seed, budget, runtime, memory, candidate count, placed count, utilization and validation. Set initial objective of responsive UI while running (no sustained main-thread blocking); tune after measurements. Avoid unsupported guarantees for large files. Use reference fixtures with known analytical packings and randomized property-based tests (finite coordinates, no overlaps, no missing IDs, rotation/translation invariance where applicable). Include a reproducible baseline comparison. Test malformed and degenerate inputs. Actual laser/CAM acceptance requires representative Glowison SVG/DXF files and independent verification of scale/contents; software tests alone do not certify any machine job.

## 13. Milestones and definition of done

1. Core data/units/geometry kernel, tests; migrate UI fixtures to typed contracts.
2. Real SVG import, topology, review and sidebar individual parts; native project persistence.
3. DXF and vector PDF import, format diagnostics; raster trace and conditional converter handling.
4. Real editor, selection/inclusion/quantity, shortcuts, locks, groups, history, sheet/keep-out settings.
5. True-shape candidate placer + independent validator; baseline test fixtures.
6. Multi-trial/genetic optimization, workers, cancellation/refinement, multi-sheet, metrics; benchmark.
7. SVG/DXF/vector PDF exports, native project files, PNG/JPG previews, ZIP; independent round-trip tests.
8. Offline/PWA or desktop packaging, license notices, recovery and security hardening; final UI and E2E tests.

Completion checklist:
- All UI from Phase 01 connected to actual services; remove demo adapters from production paths.
- User can upload an SVG with letters, see separate part thumbnails with holes intact, include all or chosen subset, set physical sheet size/gaps/rotation, click Start nesting, view valid optimized layouts and export.
- All supported format adapters accurately labeled; conditional AI/EPS/CDR support never overstated.
- Zero missing required instances without explicit report; zero detected overlap or boundary violations in validated layout; original sizes preserved within stated format tolerance.
- Stop/refine/cancel, manual edits, undo/redo and shortcut set work; validation gate enforces current revision.
- App works locally with no paid API; offline mode verified if advertised. Deliver README, compatibility matrix, test/benchmark report, third-party notices, known limitations and build/run instructions.
- Final commands: run typecheck, lint, unit/integration/E2E tests, production build; report actual failures and fix within scope, no fabricated pass claims. Deliver Windows installer only after packaging succeeds.

Do not call the product production-ready until representative real-world input/output has been independently checked. Keep DottNest's promise: Precision in Every Placement.
