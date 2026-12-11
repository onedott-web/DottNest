# DottNest — Complete Nesting & Workspace Feature Reference

> **Canonical Coordinate System:** All internal geometry is stored in **millimetres (mm)** with a **top-left origin** (`x` right, `y` down). Display units (`mm` / `in`) convert cleanly across all inputs, rulers, and readouts without mutating underlying geometry.

---

## 1. Multi-Format Design Import

DottNest supports local, browser-side parsing and geometry extraction across four input categories:

| Format | Capabilities | Notes |
| --- | --- | --- |
| **SVG** | Cubic/quadratic Bezier curves (`CurvePath`), transforms, viewBox & physical unit detection (`mm`, `cm`, `in`, `pt`, `pc`, `px`), CSS PPI selector (`96` CSS, `72` Illustrator, `90` legacy Inkscape), containment tree (outer contour + holes + islands), `cut` / `engrave` path separation | Unitless SVGs prompt for scale rather than guessing; active/external scripts/handlers are rejected |
| **DXF** | ASCII DXF `LWPOLYLINE` (including arc bulges), `POLYLINE`, `LINE` stitching (configurable `stitchToleranceMm`), `CIRCLE`, `ARC`, `ELLIPSE` | Explicit unit handling; supports DXF unit conversion |
| **Vector PDF** | Vector path extraction converted at `72 pt/in` to millimetres | Preserves physical scale |
| **Raster (PNG / JPG)** | Binary contour tracing with configurable threshold, invert toggle, color channel selection, and target physical width (`mm`) | Extracts outer contours and enclosed holes |
| **`.dottnest` Project** | Portable JSON project file (`PROJECT_SCHEMA_VERSION = 2`) | Restores parts, sheet, settings, keep-outs, and locks |

---

## 2. Parts Management & Bulk Sets

- **Unclipped Vector Thumbnails (`PolygonPreview`)**: Automatic `8%` proportional `viewBox` padding with `preserveAspectRatio="xMidYMid meet"` so wide, tall, or thin parts never clip inside the parts list.
- **Per-Part Controls**:
  - Include / exclude checkbox (`Include all` / `Clear` bulk toggles)
  - Individual quantity stepper (`1–500`)
  - Operation type (`cut` / `engrave`)
  - Duplicate part & delete part
  - Per-part rotation policy / mirror override and net area readout
- **Bulk Sets / Kit Multiplier (`Sets`)**:
  - Enter a multiplier or count (`1–500`) in the **Sets** bar below `Include all` / `Clear`:
    - **`Set all`** (or `Enter`): Sets every targeted part's quantity to `N`.
    - **`×N`**: Multiplies each targeted part's existing quantity by `N` (ideal for assemblies/kits such as 30× boxes with mixed panel counts).
  - Automatically targets selected/included parts when `includedCount > 0`, or all parts when none are selected, and records as a single Undo step.

---

## 3. Sheet Configuration & Constraints

- **Sheet Dimensions & Units**:
  - Live toggle between **Millimetres (`mm`)** and **Inches (`in`)** with automatic conversion of sheet width, height, margins, gap, kerf, and tolerances.
  - **Maximum Sheet Size**: **4 × 8 ft** (`48 × 96 in` / `1219.2 × 2438.4 mm`).
- **Sheet Count Modes**:
  - **Auto (`sheetMode: "auto"`)**: Automatically overflows remaining parts across as many sheets as needed (`maxSheets` safety cap up to 20).
  - **Explicit (`sheetMode: "manual"`)**: Caps nesting to a user-specified number of sheets; any parts that do not fit are reported in `unplaced`.
- **Margin, Part Gap & Kerf**:
  - **Sheet Margin (`marginMm`)**: Inset perimeter around all four edges of the sheet.
  - **Part Gap (`gapMm`)**: Minimum clearance maintained between neighboring part contours.
  - **Kerf (`kerfMm`) & Clearance Mode**: `"gap"` (informational kerf) or `"conservative"` (`effectiveGap = gapMm + kerfMm`).
- **Keep-Out Zones**:
  - Add rectangular exclusion zones for clamps, fixtures, or damaged stock.
  - Drag directly on the canvas or edit width, height, and live **edge-distance measurements** (distance from top/bottom/left/right sheet edges).
  - Clamped inside sheet bounds with hairline borders and collision revalidation.

---

## 4. True-Shape NFP + Genetic Algorithm Nesting Engine

Implemented in `src/features/nesting/engine.js` and `src/features/nesting/nfp.js`, executed asynchronously in a dedicated **Web Worker** (`nesting.worker.js`) so the UI remains responsive and cancellable.

### Core Solver Features
- **No-Fit Polygon (NFP) & Inner-Fit (IFP) Candidate Generation**:
  - Sheet corner and occupied-frontier anchors
  - `12 × 12` open-space grid probing for large sheets
  - Keep-out boundary alignment candidates
  - True-shape vertex-to-vertex contacts using bounding extremes (`minX`, `maxX`, `minY`, `maxY`) + evenly sampled convex-hull points
  - **Inner-pocket AABB quadrant probes** for concave shapes (`J`, `L`, `U`, `C`, etc.)
- **Two-Order Placement Compaction (`compactPlacement`)**:
  - Evaluates both `slideX → slideY` and `slideY → slideX` (coarse + fine passes down to `0.1 mm`) and picks the tighter valid `(x, y)` position, allowing parts to tuck into L- and J-shaped pockets.
- **Rotation Policies & Grain Direction**:
  - `none` (`0°`)
  - `orthogonal` (`0°, 90°, 180°, 270°`)
  - `45deg` (8 angles)
  - `15deg` (24 angles)
  - Grain direction lock (`x` or `y`) restricts rotations to `[0, 180]` (or `[0]` when `none`).
- **Mirroring (`allowMirror`)**: Optional X-axis mirroring (global or per-part).
- **Hole-in-Part Packing (`holePacking`)**: Places smaller parts inside enclosed holes of larger parts when clearance permits.
- **Genetic Algorithm Search & Objectives**:
  - Configurable **Population** (`gaPopulation`), **Mutation Rate** (`gaMutationRate`), **Seed** (`seed`), and **Time/Trial Budget**:
    - `fast` (`5s`, up to `8` trials)
    - `balanced` (`30s`, up to `24` trials)
    - `thorough` (`120s`, up to `48` trials)
  - **Objectives**:
    - `compact`: Minimizes bounding extent `maxX + maxY` and sheet count.
    - `strip`: Minimizes horizontal feed length `maxX` for roll/strip stock.
- **Cancel & Restore**: Cancelling an active run terminates the worker and restores the pre-nest snapshot cleanly.

---

## 5. Interactive Canvas, Part Locking & Undo/Redo

- **Pan & Zoom**:
  - Scroll/pinch inside the canvas stage zooms **only the sheet canvas** (`50%–1600%`) without zooming the browser page.
  - Fit-to-view button and zoom percentage readout.
- **Direct Part Manipulation**:
  - Left-click to select (highlighted with a crisp dark outline) and drag to reposition.
  - **Right-click on a part** opens a floating context action bar (Rotate `±90°`, Mirror, Lock/Unlock, Duplicate/Inspect); right-clicking empty canvas preserves the browser context menu.
  - **Part Locking (`L` or Lock All)**: Locked parts stay fixed at their exact coordinates/rotation across subsequent nesting runs.
- **Undo / Redo (`Ctrl/Cmd + Z` / `Y`)**:
  - Single-step, StrictMode-safe history stack (`past` up to 25 snapshots + `future`) covering part edits, bulk sets, sheet settings, keep-outs, drags, rotations, mirrors, and locks.

---

## 6. Independent Layout Validation & Collision Alerts

Before any production export is permitted, `validatePlacements` (`src/features/nesting/validate.js`) independently verifies:
1. Sheet bounds & usable margin compliance
2. Keep-out zone clearance
3. Part-to-part minimum gap / polygon intersection
4. Unplaced or stale-revision checks

- Colliding parts are highlighted in **red** on the canvas (never used in the normal part color palette).
- A right-side **Collision Alert** panel lists exact violation details and provides **Re-check** and **Dismiss (`×`)** actions.

---

## 7. Production & Report Exports

Once layout validation passes, DottNest exports:
- **SVG (`.svg`)**: Millimetre-accurate vector cut & engrave paths (`exportSheetToSvg`).
- **DXF (`.dxf`)**: ASCII R2000 DXF (`mm`, y-up) (`exportSheetToDxf`).
- **Vector PDF (`.pdf`)**: `72 pt/in` vector cut file (`exportSheetToPdf`).
- **Multi-Sheet ZIP Bundle (`.zip`)**: Packages all sheets plus reports in one archive (`buildZipArchive`).
- **Layout Reports (`.json` / `.csv`)**: Sheet utilization, used area, wastage area, feed length, and placement coordinates (`buildJsonReport`, `buildCsvReport`, `computeSheetMetrics`).
- **Raster Preview (`.png` / `.jpg`)**: Watermarked preview image (`150 DPI` default).

---

## 8. Persistence, Notifications & Keyboard Shortcuts

- **Offline IndexedDB Autosave**: Automatically saves active project state locally in `src/features/project/storage.js`; Home page detects and offers 1-click resume for the latest local project.
- **Toast Notifications**: Non-blocking top-right toast stack for `info`, `success`, `warning`, and `error` feedback with severity-based auto-dismiss, hover-to-pause, and deduplication.
- **Keyboard Shortcuts**:
  - `Ctrl/Cmd + Z` / `Ctrl/Cmd + Y`: Undo / Redo
  - `Ctrl/Cmd + S`: Download `.dottnest` backup
  - `Ctrl/Cmd + E`: Open Export modal
  - `Ctrl/Cmd + Enter`: Start nesting
  - `R` / `Shift + R`: Rotate selected part `±90°`
  - `M`: Mirror selected part
  - `L`: Lock / unlock selected part
  - `Arrow keys`: Nudge selected part
