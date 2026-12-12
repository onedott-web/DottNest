# DottNest Homepage (`/`) — Sections, Content & Color Reference

> **Source files:** [src/app/page.js](src/app/page.js), [src/app/PublicChrome.js](src/app/PublicChrome.js), [src/app/HeroDemo.js](src/app/HeroDemo.js), [src/app/ComparisonSlider.js](src/app/ComparisonSlider.js), [src/app/RecentProjectCard.js](src/app/RecentProjectCard.js), [src/app/globals.css](src/app/globals.css), [src/app/marketing.css](src/app/marketing.css), [src/config/brand.js](src/config/brand.js)

---

## 1. Centralized Color Palette (Orange & Carbon)

Defined in `src/app/globals.css` (`:root`) and used across `src/app/marketing.css`:

| Semantic Role | CSS Token | Hex / Value | Where Used |
| --- | --- | --- | --- |
| **Page Background (Floral White)** | `--dn-bg` | `#FFFCF2` | Main page background, hero band, alternating white/cream sections, footer logo pill |
| **Surface** | `--dn-surface` | `#FFFFFF` | Header, cards, tables, FAQ items, quick-launch strip, physical sheet in diagrams |
| **Subtle Surface (Warm Stone)** | `--dn-subtle` | `#F2EEE5` | Alternating section bands (`dn-section-porcelain`), diagram grid backdrop, ordinary cut parts, table headers |
| **Border** | `--dn-border` | `#CCC5B9` | Dividers, section borders, card borders, sheet edges, secondary button borders |
| **Primary Text (Carbon Black)** | `--dn-text` | `#252422` | Headlines (`H1`, `H2`, `H3`), primary labels, text/icons on orange buttons, dark showcase & footer background |
| **Secondary Text (Charcoal Brown)** | `--dn-text-secondary` | `#403D39` | Body copy, ordinary cut geometry strokes, supporting copy |
| **Muted Text** | `--dn-text-muted` | `#696259` | Captions, footnotes, technical annotations, secondary metadata |
| **Brand Accent (Primary Orange)** | `--dn-accent` | `#FB6107` | Primary CTA buttons (`Start nesting`, `Open workspace`), active placement strokes, active slider handle, step hover border |
| **Brand Hover** | `--dn-accent-hover` | `#FF7426` | Hover state for primary orange buttons, footer link hover |
| **Accent Text (Burnt Orange)** | `--dn-accent-text` | `#A63A00` | Eyebrow labels, hero subtitle, inline links, step numbers, diagram captions |
| **Selection Surface (Soft Peach)** | `--dn-selection` | `#FFECDF` | Selected/active geometry fill, `New project` / local icon badge, OneDott attribution block background, step hover background |
| **Success / Validated** | `--dn-success` | `#15803D` | Validation status text (`Validated: 0 collisions`) |
| **Warning / Keep-out** | `--dn-warning` / `--dn-warning-bg` | `#B45309` / `#FFFBEB` | Keep-out zone stroke & fill in sheet diagrams |
| **Error / Blocked** | `--dn-error` | `#DC2626` | Blocked / collision status text |
| **Footer Background** | `--dn-footer-bg` | `#252422` | Carbon Black footer with `#FFFCF2` primary text & `#CCC5B9` muted links |

---

## 2. Section-by-Section Content & Colors

### 1. Sticky Navigation (`PublicHeader` — `src/app/PublicChrome.js`)
- **Surface & Border:** `#FFFFFF` (`--dn-surface`) with `1px solid #CCC5B9` bottom border; height `68px`.
- **Left:**
  - `public/dottnest-wordmark.png` (Orange `#FB6107` & Charcoal `#252422` DottNest wordmark, linking to `/`)
  - Vertical divider + `by` + `public/onedott-logo.png` (linking to `https://www.instagram.com/onedott.web`)
- **Center / Right Links (`#403D39`, hover `#A63A00`):** `Features` (`/#features`), `How it works` (`/#workflow`), `Help` (`/help`)
- **Primary CTA:** `Open workspace` (`/workspace`) — `#FB6107` fill, `#252422` text, `#FF7426` hover.

---

### 2. Hero Section + Quick Launch / Resume (`src/app/page.js`, `HeroDemo.js`, `RecentProjectCard.js`)
- **Background:** `#FFFCF2` (`--dn-bg`) with subtle `40px` `#CCC5B9` (`0.3` opacity) technical grid lines.
- **Left Column Content:**
  - **Eyebrow (`#A63A00`):** `FREE BROWSER-BASED NESTING TOOL`
  - **H1 (`#252422`):** `Precision in every placement.`
  - **Subtitle (`#A63A00`):** `True-shape nesting for laser cutting.`
  - **Description (`#403D39`):** *"Arrange letters, logos and irregular vector shapes on your material sheets. Optimize layouts, control spacing and export validated cutting files — directly in your browser."*
  - **Primary CTA (`#FB6107` / `#252422`):** `Start nesting →` (`/workspace`)
  - **Secondary CTA (`#FFFFFF` / `#252422`, border `#CCC5B9`):** `How it works` (`#workflow`)
  - **Quiet Note (`#696259`):** `Local file processing · SVG, DXF & PDF · No account required`
- **Right Column (`HeroDemo`):**
  - Card (`#FFFFFF`, border `#CCC5B9`) with `#F2EEE5` top bar (`Sheet 01 · Illustrative Layout` + `Show Before` / `Show Nested` + `Replay` buttons).
  - White sheet (`#FFFFFF`, border `#CCC5B9`) with dashed margin guide, amber keep-out (`#FFFBEB` / `#B45309`), graphite ordinary parts (`#F2EEE5` / `#403D39`), and active L-bracket highlighted in Soft Peach (`#FFECDF`) + Orange (`#FB6107`).
  - Bottom spec strip: `Sheet Limit: Up to 4 × 8 ft` | `Placement: True-Shape NFP` | `Formats: SVG · DXF · PDF` | `Processing: Browser Local`.
- **Quick Launch / Resume Strip (`RecentProjectCard`):**
  - `#FFFFFF` card (`1px solid #CCC5B9`) with `New project` (`#FB6107` / `#252422`), `Open .dottnest` (`#FFFFFF` / `#252422`), and client-side IndexedDB status (`Resume latest` when a local project exists).

---

### 3. Benefit Strip
- **Background:** `#FFFFFF` (`--dn-surface`), `1px solid #CCC5B9` top border.
- **3 Typographic Items** (icons `#A63A00`, headings `#252422`, descriptions `#403D39`):
  1. **Make better use of material** — *Pack irregular contours into concave pockets and multi-sheet runs.*
  2. **Keep control of dimensions** — *Geometry stays in millimetres with mm/in conversion and explicit scale prompts.*
  3. **Work on your own device** — *Local browser parsing, Web Worker optimization, and IndexedDB autosave.*

---

### 4. True-Shape Comparison (`#features` — `ComparisonSlider.js`)
- **Background:** `#F2EEE5` (`--dn-subtle` Warm Stone).
- **Eyebrow (`#A63A00`):** `TRUE-SHAPE COMPARISON`
- **H2 (`#252422`):** `More shapes. Less wasted space.`
- **Copy (`#403D39`):** *"DottNest uses the actual shape of each part, not just its bounding box, to search for compact arrangements."* + `How the solver works` button (`/help#nesting`).
- **Interactive Split Slider:** Compares `Bounding Box` (`#FFFCF2` sheet, `#403D39` parts, dashed bounding boxes) vs. `True-Shape NFP` (`#FFFFFF` sheet, `#FFECDF` / `#FB6107` highlighted interlocking parts & concave pocket compaction) with `#FB6107` draggable handle.

---

### 5. Capabilities Editorial Grid
- **Background:** `#FFFCF2` (`--dn-bg`).
- **Eyebrow / H2:** `CAPABILITIES` / `Built for real fabrication constraints.`
- **7 Asymmetric `#FFFFFF` Cards (`1px solid #CCC5B9`, monospace technical strip `#F2EEE5`):**
  1. **True-shape nesting** (wide): NFP/IFP candidates, rotation presets (`none`, `orthogonal`, `45°`, `15°`), mirroring, grain lock, `Fast / Balanced / Thorough` budgets.
  2. **Every part, under control** (narrow): Thumbnails, quantities (`1–500`), include/exclude, cut/engrave, per-part overrides.
  3. **Build complete sets** (half): `Set all` / `×N` example (`4 sides + 2 lids × 10 kits = 40 sides + 20 lids`).
  4. **Material constraints** (half): Up to `4 × 8 ft` (`1219.2 × 2438.4 mm`), `mm/in`, margin, gap, conservative kerf, keep-outs with edge distances.
  5. **Multiple sheets** (narrow): Auto overflow or manual cap (up to `20`), explicit unplaced list.
  6. **Control every placement** (wide): Zoom `50%–1600%`, drag, contextual bar, locking, 25-state Undo/Redo.
  7. **Validate before export** (full width): Contrasts `Validated: 0 collisions` (`#15803D`) vs. `Blocked: Keep-out / overlap` (`#DC2626`).

---

### 6. 5-Step Workflow (`#workflow`)
- **Background:** `#F2EEE5` (`--dn-subtle`).
- **Header:** `WORKFLOW` / `From design to cutting layout.` + `Start nesting →` (`#FB6107`).
- **5 `#FFFFFF` Step Cards** (hover `#FFECDF` fill + `#FB6107` border, linking to `/help#...`):
  1. `STEP 01` **Import designs** (`/help#import`)
  2. `STEP 02` **Choose parts** (`/help#sets`)
  3. `STEP 03` **Set up your sheet** (`/help#sheets`)
  4. `STEP 04` **Start nesting** (`/help#nesting`)
  5. `STEP 05` **Validate and export** (`/help#export`)

---

### 7. File Compatibility (`#formats`)
- **Background:** `#FFFCF2` (`--dn-bg`).
- **Header:** `FILE COMPATIBILITY` / `Designed for your existing files.` + `Import & export guide` (`/help#import`).
- **Native `#FFFFFF` Table (`1px solid #CCC5B9`, `#F2EEE5` header):** Covers `SVG`, `DXF`, `Vector PDF`, `PNG / JPG`, `.dottnest`, `ZIP`, and `JSON / CSV` with explicit note on unsupported `CDR / AI / EPS` and watermarked raster previews.

---

### 8. Workspace Showcase (Deliberate Dark Band)
- **Background:** `#252422` (Carbon Black) with `#FFFCF2` headings and `#CCC5B9` copy; eyebrow `#FB6107`.
- **Content:** `WORKSPACE` / `A workspace made for precision.`
- **Framed Workspace Preview (`#FFFFFF` frame, `#F2EEE5` chrome bar with `#A63A00` `Open workspace →` link):** Illustrates Parts (`#FFECDF` / `#FB6107` selected), Sheet (`#FFFFFF`, `#FFFBEB` keep-out, `#F2EEE5` / `#403D39` & `#FFECDF` / `#FB6107` parts), and Settings (`#FB6107` `Start nesting` button).
- **3 Callouts (`#403D39` cards, `#FB6107` titles, `#FFFCF2` copy):** `Parts & Sets`, `Interactive Sheet`, `Validated Export`.

---

### 9. Intended Workflows (Use Cases)
- **Background:** `#F2EEE5` (`--dn-subtle`).
- **3 `#FFFFFF` Cards:** `Signage & lettering`, `Workshop sheet cutting`, `Repeated kits & panels`.

---

### 10. Local-First Architecture
- **Background:** `#FFFCF2` (`--dn-bg`).
- **Content:** `LOCAL-FIRST ARCHITECTURE` / `Your designs stay on your device.` + `Read privacy policy` (`/privacy`).

---

### 11. FAQ (`#faq`)
- **Background:** `#F2EEE5` (`--dn-subtle`).
- **8 Accessible `<details>` Accordions (`#FFFFFF`, `#A63A00` `+/−` indicator):** True-shape nesting, CorelDRAW/Illustrator, `4 × 8 ft` & 20-sheet limit, multiple copies, design scale, laser cutting exports, IndexedDB/backups, and free browser access.

---

### 12. OneDott Attribution & Final CTA
- **Card Surface:** `#FFECDF` (`--dn-selection` Soft Peach) with `#F5CBA7` border, `#252422` heading, `#403D39` copy.
- **Lockup:** `public/dottnest-wordmark.png` × `public/onedott-logo.png`.
- **Heading & Copy:** `Designed and developed by OneDott.` — *"DottNest is a OneDott product, created to simplify precision design and material optimization with thoughtful digital tools."*
- **Verified Contact Links (`#A63A00`):** `helloonedott@gmail.com` (`mailto:`) and `@onedott.web` (`https://www.instagram.com/onedott.web`).
- **CTAs:** `Open workspace →` (`#FB6107` / `#252422`) and `@onedott.web` (`#FFFFFF` / `#252422`).

---

### 13. Footer (`PublicFooter` — `src/app/PublicChrome.js`)
- **Background:** `#252422` (Carbon Black) with `#FFFCF2` headings, `#CCC5B9` links, and `#FF7426` link hover.
- **Brand Column:** `public/dottnest-wordmark.png` inside a `#FFFCF2` Floral White pill (`.dn-footer-logo-pill`), one-line description, and `A product by` + `public/onedott-logo-dark.png`.
- **Columns:**
  - **Product:** `Features`, `Workflow`, `Workspace`
  - **Resources:** `Help Center`, `Shortcuts`, `Formats`, `Privacy`, `Terms`
  - **OneDott:** `@onedott.web` (Instagram), `helloonedott@gmail.com`
- **Bottom Line:** `© <year> OneDott. DottNest v0.1.0` | `Local-first browser geometry · Always verify cut paths in CAM`.
