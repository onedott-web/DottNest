# DottNest Help Center (`/help`) — Structure, Content & Color Reference

> **Source files:** [src/app/help/page.js](src/app/help/page.js), [src/app/help/layout.js](src/app/help/layout.js), [src/app/PublicChrome.js](src/app/PublicChrome.js), [src/app/globals.css](src/app/globals.css), [src/app/marketing.css](src/app/marketing.css), [src/config/brand.js](src/config/brand.js)

---

## 1. Route & SEO Metadata (`src/app/help/layout.js`)

- **Route:** `/help` (static/prerendered, indexed in `sitemap.xml`)
- **Title:** `DottNest Help — Nesting, File Formats & Shortcuts`
- **Meta Description:** `Learn how to import SVG and DXF, set sheet dimensions, manage parts, optimize nesting, resolve collisions and export cutting layouts.`
- **Canonical URL:** `getCanonicalUrl("/help")`

---

## 2. Color Palette & Visual Treatment

Uses the centralized **Orange & Carbon** tokens from `src/app/globals.css` and `src/app/marketing.css`:

| Element | Token / Hex | Role |
| --- | --- | --- |
| **Page Background** | `#FFFCF2` (`--dn-bg`) | Floral White main page background |
| **Hero Band & Search Keycaps** | `#F2EEE5` (`--dn-subtle`) | Warm Stone header band (`dn-help-hero`) & shortcut `<kbd>` background |
| **Reading Cards & TOC** | `#FFFFFF` (`--dn-surface`) | Guide cards (`dn-guide-card`), sticky left TOC (`dn-help-toc`), search input |
| **Borders & Dividers** | `#CCC5B9` (`--dn-border`) | Card borders, hero bottom border, search border |
| **Headings & Strong Labels** | `#252422` (`--dn-text`) | `H1`, `H2`, primary labels, text on orange buttons |
| **Body Copy** | `#403D39` (`--dn-text-secondary`) | Guide paragraphs and list items |
| **Muted Captions & Anchor Tags** | `#696259` (`--dn-text-muted`) | Search icon, `#anchor` copy buttons |
| **Links & Eyebrow** | `#A63A00` (`--dn-accent-text`) | Eyebrow (`PRODUCT MANUAL · DOTTNEST`), inline underlined links |
| **Active TOC / Focus Highlight** | `#FFECDF` (`--dn-selection`) + `#FB6107` (`--dn-accent`) | Active/hovered TOC link left border & background, focus ring |
| **Primary CTA (`Open workspace`)** | `#FB6107` / hover `#FF7426` | Primary action button in header, hero toolbar, and bottom CTA strip |
| **Warning Callouts** | `#FFFBEB` (`--dn-warning-bg`) + `#B45309` (`--dn-warning`) | Kerf double-compensation, validation dismissal, and IndexedDB storage warnings |
| **Footer** | `#252422` (`--dn-footer-bg`) + `#FFFCF2` / `#CCC5B9` | Carbon Black footer with `#FB6107` `DottNest` wordmark pill & `onedott-logo-dark.png` |

---

## 3. Page Layout & Interactive Features

1. **Header (`PublicHeader`):** Shared sticky `#FFFFFF` header with `dottnest-wordmark.png`, `by OneDott` (`onedott-logo.png`), `Features`, `How it works`, `Help` (active), and `Open workspace`.
2. **Help Hero (`dn-help-hero`):**
   - Eyebrow: `PRODUCT MANUAL · DOTTNEST`
   - `H1`: `How can we help?`
   - Subtitle: `Learn to import, arrange, validate and export your designs with DottNest.`
   - **Local Search Input (`Ctrl/Cmd + K`):** Filters visible cards client-side across titles, aliases, descriptions, steps, and bullets while keeping **all 15 sections in rendered HTML** (`is-hidden` class when filtered out, plus a clear-search empty state when no topics match).
   - Quick `Open workspace →` CTA.
3. **2-Column Reading Layout (`dn-help-layout`):**
   - **Left Sticky Topic Navigator (`240px`, `dn-help-toc`):** Links to all 15 `#anchor` sections.
   - **Right Reading Column (`820px` max, `dn-guide-list`):** Numbered/titled cards with **copyable `#anchor` link buttons** (`Copied` feedback) and semantic warning callouts.

---

## 4. All 15 Anchored Guide Sections

| Anchor | Title | Summary of Content |
| --- | --- | --- |
| `#quick-start` | **Quick start** | 6-step workflow from file import and unit check to nesting, validation, and export |
| `#import` | **Importing files** | Local browser parsing for SVG (curves, 96/72/90 PPI, unitless prompt), ASCII DXF (`LWPOLYLINE` bulges, `LINE` stitching, `CIRCLE`, `ARC`, `ELLIPSE`), Vector PDF (`72 pt/in`), PNG/JPG binary tracing, and `.dottnest` schema v2 |
| `#parts` | **Parts list & overrides** | Unclipped thumbnails, outer/hole/island containment, `cut`/`engrave`, include/exclude, quantities `1–500`, duplicate/delete, rotation/mirror overrides |
| `#sets` | **Bulk Sets & kit multiplier** | `Set all` vs. `×N` (with `4 sides + 2 lids × 10 kits = 40 sides + 20 lids` example), selected/all fallback scope, single undo step |
| `#sheets` | **Sheets, units & keep-outs** | Internal `mm` storage, `mm`/`in` display conversion, `4 × 8 ft` (`1219.2 × 2438.4 mm`) max, Auto vs. Manual sheet modes (up to `20`), unplaced list, keep-out zones & edge distances |
| `#spacing` | **Margin, part gap & kerf** | Margin vs. part gap vs. `Gap` (informational kerf) / `Conservative` (`gap + kerf`) + warning against double kerf compensation in CAM |
| `#nesting` | **Nesting engine & search budgets** | Web Worker NFP/IFP + GA search, rotation policies (`none`, `orthogonal`, `45°`, `15°`), grain lock, mirror, hole packing, `Fast` (5s/8), `Balanced` (30s/24), `Thorough` (120s/48), `Compact`/`Strip` objectives, cancel/restore |
| `#canvas` | **Canvas editing & locking** | Zoom `50%–1600%`, fit-to-view, drag, right-click part context bar vs. empty canvas browser menu, `Lock` / `Lock all`, 25-snapshot Undo/Redo |
| `#validation` | **Validation & collision alerts** | Bounds, margins, keep-outs, clearance, stale/unplaced checks, red highlights, `Re-check` & `Dismiss` warning (dismissing does not authorize invalid export) |
| `#export` | **Exporting cut files & reports** | `SVG` (`mm`), `DXF` (ASCII R2000 `y-up`), `Vector PDF` (`72 pt/in`), `ZIP`, `JSON`/`CSV` reports, watermarked `PNG`/`JPG` previews (`150 DPI`) |
| `#projects` | **Local storage & backups** | IndexedDB autosave, homepage resume, `.dottnest` backups, warning about clearing browser data / private browsing |
| `#shortcuts` | **Keyboard & mouse shortcuts** | Full 10-item shortcut grid (`Ctrl/Cmd+Z`, `Ctrl/Cmd+Y`, `Ctrl/Cmd+S`, `Ctrl/Cmd+E`, `Ctrl/Cmd+Enter`, `R / Shift+R`, `M`, `L`, `Arrow keys`, `Right-click`) |
| `#troubleshooting` | **Troubleshooting** | 7 practical fixes: wrong dimensions, parts not fitting, layout collision, slow search, export disabled, raster missing holes, missing local project |
| `#faq` | **Frequently asked questions** | Search optimality vs. best-found, CDR/AI/EPS export path, CAM verification requirement |
| `#contact` | **OneDott & issue reporting** | `OneDott` attribution, `helloonedott@gmail.com`, `@onedott.web` (`https://www.instagram.com/onedott.web`), and issue report checklist |
