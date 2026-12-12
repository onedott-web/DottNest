# DottNest — Complete End-to-End Nesting Demo Video Script & Walkthrough

> **Purpose:** Scene-by-scene visual, action, and voiceover guide for creating a complete DottNest product demo video (from Homepage → Import → Parts & Sets → Sheet & Keep-out Settings → NFP Loader → Canvas Editing & Validation → Export).

---

## Scene 01 — Opening on the Homepage (`/`)
- **Visual:** Show the Porcelain & Floral White (`#FFFCF2`) homepage (`Better layouts for laser cutting.`) with the DottNest wordmark, `A product by OneDott`, and the live workspace preview on the right.
- **Action:** Click the primary orange **Open workspace →** button.
- **Voiceover / Caption:** *"Meet DottNest by OneDott — browser-based true-shape vector nesting for laser cutting and CNC sheets. Everything runs locally in your browser with no account required."*

---

## Scene 02 — Empty Workspace & File Import
- **Visual:** Clean 3-zone workspace: Carbon Black (`#252422`) left icon rail (`Parts`, `Settings`, `Keep-out`), white left sidebar, Warm Stone (`#F2EEE5`) pasteboard, and white physical sheet.
- **Action:** Click the highlighted **Import SVG / DXF / PDF / Image** button in the top toolbar (or **Load sample (A B O)** in the empty state).
  - *Note:* If importing a unitless SVG, show the **Confirm import units** modal; if importing PNG/JPG, show the **Raster trace** threshold/width dialog.
- **Result:** The file name (`sample-letters-ABO.svg`) and `SVG` badge appear at the top of the Parts sidebar, followed by all parsed parts with unclipped thumbnails, physical dimensions (`mm` or `in`), hole counts, and `cut` badges.
- **Voiceover / Caption:** *"Import SVG, ASCII DXF, Vector PDF, or trace raster images. DottNest preserves physical scale, outer contours, and enclosed holes automatically."*

---

## Scene 03 — Selecting Parts & Multiplying Kits (`Sets`)
- **Visual:** Parts list in the left sidebar.
- **Action:**
  1. Click **Include all** (or check specific parts individually).
  2. Adjust an individual part's quantity with `−` / `+` (supports `1–500`), **or** enter `6` in the **Sets** bar and click **Set all** (or **×N** to multiply mixed panel counts like `4 sides + 2 lids × 10 kits`).
  3. Click the orange **Next: Nesting Settings (18) →** button at the bottom of the Parts sidebar.
- **Voiceover / Caption:** *"Select the parts you need and scale entire kits in one click using Sets."*

---

## Scene 04 — Sheet Setup & Solver Settings (`Settings` Sidebar)
- **Visual:** The **Sheet, Solver & Export** sidebar opens.
- **Action:**
  1. Toggle **Display units** (`mm` / `in`) — all dimensions convert live.
  2. Pick a preset (**4×8 ft (Max)**, **4×4 ft**, **2×4 ft**, **600×400 mm**) or type custom **Sheet width**, **Sheet height** (up to `4 × 8 ft` / `1219.2 × 2438.4 mm`), **Edge margin**, and **Part gap**.
  3. Hover a `?` icon to show a **SettingTooltip** diagram (explaining margin, gap, kerf, or hole packing visually).
  4. Review **Solver & Clearance**:
     - **Rotation:** `0° / 90° / 180° / 270°` (or `45°`, `15°`, `None`)
     - **Budget:** `Fast (5s)` / `Balanced (30s)` / `Thorough (120s)`
     - **Objective:** `Compact corner` vs. `Minimize feed length`
     - **Kerf (mm)** & clearance mode, **Allow hole packing**, **Allow mirroring**, **Grain direction**, and **Sheet mode** (`Auto` multi-sheet overflow up to 20 sheets, or `Manual`).
- **Voiceover / Caption:** *"Set stock dimensions up to 4 by 8 feet, clearance, rotations, and search quality — with visual guides on every control."*

---

## Scene 05 — Adding a Keep-out Zone (`Keep-out` Sidebar)
- **Visual:** Dedicated **Keep-out** tab in the left rail (with live zone badge).
- **Action:**
  1. Click **Keep-out** in the left rail, then click **+ Add** (`Keep-out 1`).
  2. Drag the amber keep-out rectangle directly on the sheet canvas — live orange edge-distance lines (`From Left`, `From Right`, `From Top`, `From Bottom`) update in real time.
  3. Optionally click a quick snap preset (**TL**, **TR**, **BL**, **BR**, **Center**) or type exact distances.
- **Voiceover / Caption:** *"Block out clamps, fixtures, or damaged stock with Keep-out zones and live edge-distance measurements."*

---

## Scene 06 — Starting Nesting & Live Progress Loader
- **Visual:** Bottom of Settings sidebar + top of the canvas stage.
- **Action:** Click **Start nesting** (or press `Ctrl/Cmd + Enter`).
- **What Happens:**
  - The Web Worker NFP + Genetic Algorithm solver runs asynchronously without freezing the UI.
  - A live **Nesting Progress** bar & banner displays `Pass X/Y · placed count · elapsed time`, with a **Cancel** button (cancelling cleanly restores the previous layout).
  - Once complete, all parts appear packed tightly onto **Sheet 01** (and additional sheet tabs if `Auto` overflows), with **Validated layout** shown at the top right of the canvas.
- **Voiceover / Caption:** *"True-shape NFP and Genetic Algorithm search packs irregular shapes and concave pockets in a background Web Worker."*

---

## Scene 07 — Canvas Inspection, Locking, Collisions & Undo/Redo
- **Visual:** Nested sheet canvas + bottom metrics bar.
- **Action:**
  1. Zoom in/out (`−` / `+` / `Fit` or scroll wheel inside the canvas) and review the bottom metrics bar: `placed`, `unplaced`, `usable %`, `Used area (%)`, `Wastage area (%)`, and `feed length`.
  2. Click any placed part on the sheet (highlights in `#FB6107` orange + Soft Peach) or **right-click a part** to open its floating toolbar (**`-90°`**, **`+90°`**, **`Mirror`**, **`Lock`**).
  3. Drag a part onto another part to demonstrate real-time **Collision Alert** (colliding parts turn red `#DC2626` and appear in the right-side alert panel with **Re-check** and **×** dismiss).
  4. Press **Undo (`Ctrl/Cmd + Z`)** once to snap the part cleanly back to its valid position, or click **Lock all** in the top toolbar to freeze placements.
- **Voiceover / Caption:** *"Inspect every placement, rotate or lock parts in place, catch collisions automatically, and step cleanly with single-step Undo and Redo."*

---

## Scene 08 — Validated Production Export & Backup
- **Visual:** Top-right **Export** button (`#FB6107`) + **Export layout** dialog.
- **Action:**
  1. Confirm the green **Validated layout** status badge (exports remain blocked until validation passes).
  2. Click **Export** (`Ctrl/Cmd + E`).
  3. Enter a custom **File name** and choose **Format**:
     - **SVG — Exact curves (mm)**
     - **DXF — ASCII R2000 (mm, y-up)**
     - **Vector PDF (72 pt/in)**
     - **ZIP bundle** (all sheets + reports)
     - **JSON / CSV** layout reports or watermarked **PNG / JPG** preview
  4. Click **Download SVG** (or chosen format), and optionally click **Backup** in the left rail (`Ctrl/Cmd + S`) to save a portable `.dottnest` project file.
- **Voiceover / Caption:** *"Once validation passes, export production-ready SVG, DXF, Vector PDF, or multi-sheet ZIP cut files — or save a portable .dottnest backup anytime."*
