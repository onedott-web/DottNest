# DottNest — Phase 01: Complete UI & UX Blueprint

**Precision in Every Placement.**  
A OneDott product • Obsidian & Mint • Offline-first laser-cutting nesting workspace  
**Audience:** Codex / implementation developer  
**Order:** Finish this document before implementing the engine in Phase 02.

## 1. Master implementation instruction

Build DottNest as a polished, original, desktop-first vector nesting application. The main goal is to turn imported letters, logos and irregular shapes into an efficient arrangement on a user-defined material sheet. It should feel like professional precision-design software, not an admin dashboard, a generic AI-generated template or a clone of another application.

In this phase, deliver the complete interface, navigation, component system, responsive behavior and interactive UI states. Use clearly labeled deterministic demo data behind typed service interfaces; do not claim that demonstration placements are calculated, production-valid or export-ready. No real nesting algorithms in this phase. Implement actual canvas navigation, selection and panel behaviors where possible, but reserve geometric processing, persistence and production exports for Phase 02. Keep the contracts consistent with the second document.

Inspect an existing repository before changing it; if empty, initialize it. Make reasonable decisions autonomously, run builds and tests, correct issues, and only ask questions for genuine blockers or destructive changes. Do not add authentication, billing, cloud databases, external AI services, or unnecessary pages.

## 2. Product map — only three routes

| Route | Purpose |
|---|---|
| / | Homepage, quick start, recent local projects, product introduction |
| /workspace | Main tool; optional local project ID in query string |
| /help | Compact usage guide, file compatibility, shortcut reference, about and licenses |

Settings, project management, imports, sheet setup, export, results and keyboard shortcuts are dialogs, drawers or workspace panels, not standalone pages. Include a minimal branded 404 with Home and Open workspace actions. No marketing navigation in the workspace; use a dedicated full-screen application shell.

## 3. Design language

### 3.1 Colors

| Token | Dark (default) | Light (optional) |
|---|---|---|
| accent | #7BDCB5 | #237D59 |
| accent-hover | #98E8C8 | #196346 |
| on-accent | #101413 | #FFFFFF |
| app-bg | #101413 | #F1F5F3 |
| panel | #1A201E | #FFFFFF |
| canvas | #141917 | #E8EEEA |
| raised | #222B27 | #F5F8F6 |
| border | #2B3531 | #D6E0DB |
| text | #F0F5F2 | #17241E |
| muted | #8B9C95 | #53675D |
| warning | #E8BC70 | #805300 |
| error | #F08080 | #B52F36 |
| information | #82B4EC | #285C9D |
| disabled | #46534D | #B3C0B9 |

Use CSS custom properties and semantic tokens; do not scatter hex codes in components. Selected geometry uses mint outlines and subtle fills; invalid geometry uses red outline plus an icon or label. Distinguish selection from validation. Ensure WCAG AA contrast for text and keyboard focus; adjust non-text colors for visibility.

### 3.2 Typography and components

- Space Grotesk for wordmark and major homepage heading; Geist for interface; Geist Mono for coordinates, dimensions, angles and counts. Bundle appropriately licensed local fonts, with system fallbacks.
- 13–14px workspace text; 11–12px labels; 16–20px section headings; homepage heading 48–64px responsive.
- Spacing scale 4/8/12/16/24/32/48; 6–8px controls, 10–14px dialogs; 1px borders. Compact and deliberate, never excessive whitespace.
- Lucide icons, consistent 16–20px stroke-based glyphs. Tooltip every icon-only action, with assigned shortcut.
- Standard components: Button (primary, secondary, ghost, danger), IconButton, Input, UnitInput, NumericStepper, Select, Checkbox, Switch, SegmentedControl, Tabs, Badge, SearchField, Tooltip, Popover, Menu, Dialog, Drawer, Toast, Progress, EmptyState, InlineAlert, Skeleton, ResizablePanel, VirtualList, CommandPalette.
- No glass effects, rainbow gradients, endless rounded cards or oversized dashboard metrics. Tiny mint accents, subtle hierarchy, technical grid and original vector illustrations.
- 120–180ms transitions; respect reduced motion. Use semantic labels, visible focus, focus trapping/restoration and keyboard navigation.

## 4. Homepage (/)

The homepage is useful even offline. Use a restrained product landing page, not a long SaaS sales site.

1. **Header:** DottNest geometric mark + wordmark, Workspace, Help, theme control. Primary action Open workspace.
2. **Hero:** left: small label VECTOR NESTING WORKSPACE, headline “Make every millimetre count.”, tagline “Precision in Every Placement.”, short description about arranging shapes while preserving original size. Primary Start new project; secondary Open project. Right: original interactive-looking sheet diagram showing several letters and contours fitting closely, with subtle rulers and a visibly separated unused area. Mark demonstration illustrative; render directly using SVG or CSS. No fake efficiency claims.
3. **Quick start:** Import design (SVG/DXF/vector PDF), Set your sheet, Start nesting. Clicking import opens workspace import dialog; other cards open the relevant workspace state.
4. **Recent projects:** compact list with name, thumbnail, modified date, sheet dimensions, item count, Open and overflow (rename, duplicate, delete with confirmation). Empty state invites first project. No dummy entries presented as real saved projects.
5. **Feature strip:** true-shape packing, preserved vector curves, adjustable spacing, offline processing, multi-sheet export. Distinguish upcoming features in Phase 01.
6. **Footer:** OneDott, Help, About & licenses, app version. No login, pricing, or unrelated pages.

## 5. Main workspace — exact layout

At 1440×900, occupy full viewport height; avoid body scroll. Three resizable regions below a compact two-row header and above status bar; each list/panel scrolls internally.

| Region | Default sizing | Contents |
|---|---|---|
| App bar | 48px high | Brand/home, project name, unsaved indicator, File/Edit/View/Nest/Help menus, theme, save, export |
| Action toolbar | 44px | Import, undo/redo, selection tools, group/ungroup, rotate, duplicate, fit, units, validation status |
| Parts sidebar | 290px, min 240 | Imported file tree, item previews, selection, quantities |
| Canvas | Flexible remainder | rulers, sheet tabs, interactive workspace, zoom controls, stage overlays |
| Inspector | 320px, min 280 | Sheet, Nesting, Properties tabs; fixed bottom Start nesting area |
| Status bar | 28px | tool hint, selected count, cursor X/Y, zoom, units, job state |

Left/right panel widths adjustable with handles and collapse buttons; remember preferences when Phase 02 connects persistence. Main action visible without scrolling. Workspace top bar never turns into a website navbar.

### 5.1 Import workflow — mandatory core experience

1. Open a new project: central drop zone “Drop your vector file here” with Browse files and Try sample. Button Import remains available.
2. Import dialog supports choosing multiple files at once, drag/drop and append/replace mode. Display per-file type, size and processing status. The supported-format list must reflect actual adapters (Phase 01 labels placeholders). File errors inline, preserving good files.
3. Import review: file names, detected units, dimensions, number of recognized parts, paths and warnings. If units unknown choose mm/in, show physical size before accepting; never silently fit or scale. Options: retain source grouping, split into individual parts, review group boundaries; preserve holes. Open paths, unresolved text and raster tracing require user review.
4. Upon confirm, populate the left sidebar with **each detected letter or shape as a separate part row whenever confidently separable**. Do not just show the entire SVG as one image. A letter A, B or O is one part with its holes nested inside it, not independent parts for holes. Label anonymous outlines Part 01 etc., never pretend to recognize letters from outlines. Keep original file groups and allow rename/merge/split review.
5. Imported items appear on canvas in a staging area, initially unplaced. All eligible parts included by default for quick start; user can select all/none or a subset for nesting.
6. User configures sheet size, spacing, rotation, quality and optional advanced settings in right inspector.
7. Start nesting uses included part instances only. Show progress and keep current best visible. Results update the sheet canvas, placement list and statistics.
8. User can refine, adjust manually, validate and export. Unplaced parts remain visible; never silently discard them.

### 5.2 Left sidebar — Parts

Header: Parts (unique definitions count) + Import button + overflow. Search by filename, part label or layer. Filter All / Included / Excluded / Unplaced / Issues. Select all tri-state checkbox and separate “Select all on canvas” action.

Group rows by imported filename, collapse/expand; show count of parts and instances. Every row contains inclusion checkbox, 40px silhouette thumbnail (show holes), editable name, W × H in units, quantity stepper, rotate lock indicator and overflow. Clicking a row selects it; checkbox controls inclusion, not selection. Shift selects range; Ctrl/Cmd toggles selection. Clear focus on canvas background without changing included items.

Bulk action strip on multi-selection: include/exclude, quantity, rotation restrictions, duplicate, group, remove. Context menu: rename, inspect dimensions, locate on canvas, lock rotation, set operation, duplicate definition, delete. Show source and validation badges. Thumbnail should not look like a rectangle if part is irregular. Virtualize long lists; separate excluded items and unresolved imports. Footer summary “12 parts · 18 copies · 16 included” with actual counts.

### 5.3 Central canvas

- Sheet geometry visually fills available space; display origin, axis rulers, fixed physical units, zoom-dependent grid, edge margin guide. Use high contrast on dark background, with sheet subtly lighter than surrounding pasteboard.
- Outline and optional translucent fill for parts; holes clearly cut out; selection handles only for transform modes. No default scale handle for physical parts. Rotation handle, positional arrows and dimensions.
- Sheet selector tab row with dimensions, sheet index, utilization indicator and add sheet; separate Unplaced/Staging view. Placeable parts outside sheet boundary remain visually distinct.
- Floating canvas controls: Select, Pan, Measure; Fit sheet, Fit selection, Actual zoom reference (not guaranteed physical screen size), zoom +/−, zoom input, grid/ruler toggles.
- Drag to move selected instance/group, marquee selection, Ctrl/Cmd-click toggle, wheel zoom around pointer, Space/ middle-button pan. Right-click menu; touch pinch and pan.
- View modes: outline, silhouette, validation, optional operation color view. Guides are non-exportable. Display margin, keep-outs, gap overlay only if toggled.
- Show material metrics as compact overlay (hideable), never cover geometry. Conditional empty overlay, import issues overlay, running optimization overlay and result banner. Use non-color cues for collisions and warnings.

### 5.4 Right inspector

Use three tabs, with Sheet and Nesting accessible even while parts selected. Numeric inputs support units, validation, reset. Phase 02 defaults must use same model.

**Sheet tab**

| Field | Initial value |
|---|---|
| Material preset | Custom; acrylic, MDF, plywood, ACP presets editable |
| Width × height | 1220 × 2440 mm (editable, not machine default) |
| Units | mm / inch display |
| Edge margin | 5 mm all sides, optional per-edge |
| Sheet quantity | Auto / explicit maximum |
| Objective | Minimum sheets / minimize occupied length |
| Origin display | Top-left UI, export convention shown |
| Keep-outs | Add rectangular or polygon zone; list/remove |
| Rotate sheet | Swap width/height, confirm stale result |

Preset names never imply safe settings for a particular laser. No cutting power/speed controls.

**Nesting tab**

| Field | Initial value / options |
|---|---|
| Part gap | 2 mm |
| Kerf width | 0 mm (informational unless clearance mode enabled) |
| Clearance basis | Finished contour spacing / conservative tool-center clearance |
| Rotation | 0°/90°/180°/270° default; Auto 15° samples, custom increment, per-part lock |
| Allow mirroring | Off; explicit opt-in because letters can reverse |
| Use holes | Off until explicitly enabled |
| Grain / direction | None; constrained orientations when enabled |
| Quality | Fast / Balanced / Thorough; advanced time budget |
| Placement direction | Top-left / bottom-left / user choice |
| Multi-sheet | Enabled; maximum count configurable |
| Reproducible seed | Auto or fixed under Advanced |
| Curve tolerance | 0.05 mm provisional approximation setting, editable advanced |
| Keep locked placements | On |

Advanced settings collapsible with plain-language descriptions; reset to defaults. Before running, show included instance count and sheet size; blocking errors state exact fix. Primary mint **Start nesting** button anchored to bottom; on run becomes Stop (keep best). Export elsewhere remains disabled until current layout validated. Settings edits while running disabled or queued with explicit restart action.

**Properties tab** for selected instances: name, source file, original W/H, area, quantity (definition only), X/Y (instance), rotation, operation Cut/Engrave/Ignore, included flag, lock placement, lock rotation. Preserve physical dimensions; no automatic scaling. Multi-selection shows shared attributes or Mixed.

### 5.5 Results and progress

Running state: elapsed time, best score, attempts, placed vs requested; use indeterminate progress unless meaningful total is known. Actions Stop & keep best / Cancel & restore previous. No fabricated progress. Update best layout only when candidate improves and is valid.

Results: compact summary with used sheets, utilized area %, leftover area, occupied length (if strip objective), placed/total, warnings. Per-sheet result tabs, unplaced list with reason, “Refine nesting” (longer search), “Start over”, “Validate layout”, “Export”. Distinguish no valid result, partial valid result, validated complete result and stale result. Manual edits or settings changes invalidate prior validation. Optionally compare current vs previous material metrics with explicit units and no invented savings.

## 6. Dialogs and flows

| Dialog | Contents / behavior |
|---|---|
| New project | Name, sheet preset, units; unsaved changes guard |
| Open project | Local recent projects or .dottnest project file; recovery prompt |
| Import / review | Multi-format file picker, unit confirmation, issue review, add/replace |
| Part grouping review | Tree/preview, merge or split contours; hole association warning |
| Material presets | Add/edit/delete local presets; confirm |
| Export | Format SVG/DXF/vector PDF/PNG/JPG/project, sheet range, per-sheet vs bundle, layer mapping, units, preview, validation and limitations |
| Validation report | Errors/warnings, clickable affected parts, overlap/spacing/boundary/open path issues |
| Settings | Appearance, default units, grid/rulers, autosave, performance, shortcut preferences |
| Shortcuts | Searchable key table by category, reset and conflict detection |
| Confirm | Replace/import destructive changes, delete, discard changes |
| About | Version, third-party notices and offline/privacy statement |

Use inline notices for actionable information, modest bottom-right toasts for saved/imported/exported confirmations, not modal spam. Export of illustrative fixture or invalid production layout must be disabled.

## 7. Keyboard shortcuts — shared contract

Use Ctrl on Windows/Linux, Cmd on macOS for Ctrl/Cmd commands. Prevent browser defaults only inside workspace when supported; expose equivalent UI actions (browser may reserve some keys). Don't intercept typing, native select, modal or IME input. Tab order and Escape follow accessibility expectations.

| Shortcut | Action |
|---|---|
| Ctrl/Cmd+N | New project (where available; menu always available) |
| Ctrl/Cmd+O | Open project |
| Ctrl/Cmd+I | Import design |
| Ctrl/Cmd+S | Save project locally |
| Ctrl/Cmd+Shift+S | Save project copy / download |
| Ctrl/Cmd+Shift+E | Export dialog |
| Ctrl/Cmd+Z | Undo |
| Ctrl/Cmd+Shift+Z / Ctrl+Y | Redo |
| Ctrl/Cmd+A | Select all in active context (not include all) |
| Ctrl/Cmd+D | Duplicate selected instances |
| Ctrl/Cmd+C/X/V | Copy/cut/paste selected instances internally |
| Delete / Backspace | Remove selected instances with undo |
| Ctrl/Cmd+G | Group selection |
| Ctrl/Cmd+Shift+G | Ungroup |
| V | Select tool |
| H | Pan tool |
| Hold Space | Temporary pan |
| M | Measure tool |
| R / Shift+R | Rotate +90° / −90° if allowed |
| L | Toggle placement lock |
| Arrow keys | Move selection by 1 mm (display converted as needed) |
| Shift+Arrow | Move by 10 mm |
| + / − | Zoom in/out |
| 0 | Fit sheet |
| 1 | Fit selection |
| 2 | Fit all sheets |
| G | Toggle grid |
| Ctrl/Cmd+Enter | Start/refine nesting if valid |
| Escape | Close dialog / cancel current interaction / deselect (no silent job discard) |
| Ctrl/Cmd+K | Command palette |
| ? | Shortcut reference |
| Tab / Shift+Tab | Standard accessible focus navigation |

Define shortcut registry in code, reuse for menus, tooltips, help and command palette. If a shortcut cannot operate in browser, display explanation and alternative. Destructive actions should be undoable or confirmed.

## 8. Help (/help)

Single searchable guide: Quick start (import → select → configure → nest → validate → export), supported versus conditional formats, units and dimensions, holes and grouping, spacing vs kerf, optimization modes, manual editing, validation and export, shortcuts, troubleshooting, offline storage, compatibility limits, version and license notices. Provide “Open workspace” action. Include explicit reminder to check exported size, cut paths and material setup in actual CAM/laser control software.

## 9. Responsive and accessible behavior

- ≥1200px: full three-panel layout.
- 900–1199px: collapsible side panels, icon toolbar overflow, canvas prioritized.
- 600–899px: Parts and Settings as drawers, fixed action bar and canvas.
- <600px: support project review/import and basic settings; touch-friendly canvas, 44px interactive touch targets, no horizontal page overflow. Show that precision editing is best on desktop, not a blocked mobile page.
- Keyboard-accessible panel resize/collapse, menus, dialogs; provide textual selected geometry summary alongside canvas.
- At 100% and 200% zoom, essential controls remain reachable.

## 10. Implementation architecture

Use Next.js + TypeScript, React Konva for canvas, Zustand for app state, CSS modules or a controlled utility system with design tokens, Lucide React and local fonts. Keep static-export-compatible routes; no server dependency for local operations. Tauri wrapper optional in Phase 02. Confirm actual package licenses before committing dependencies.

Suggested folders:
- app/ (home, workspace, help, not-found, layout)
- components/ui/, components/home/, components/workspace/{toolbar,parts,canvas,inspector,results}, components/dialogs/
- features/project/, features/import/, features/nesting/, features/export/, features/validation/
- core/geometry/, core/contracts/, core/units/, services/ (interfaces and fixture adapters)
- workers/, stores/, hooks/, styles/, assets/, tests/

Shared types (implement detailed models in Phase 02): Project, SourceFile, PartDefinition, PartInstance, SheetDefinition, NestSettings, NestJob, LayoutResult, ValidationReport. Store geometry in model coordinates (mm), not canvas pixels. Store selection, inclusion and placement locks separately. Use selectors rather than rerendering entire workspace. Avoid persisted binary or large geometry in React state duplication.

## 11. Phase 01 build order and acceptance

1. Bootstrap tokens, fonts, root layout, component library and shortcut registry.
2. Build home, help, 404.
3. Build workspace shell, resizable panels, toolbar, canvas grid/rulers and navigation.
4. Build sample import review, parts tree, selection/inclusion/quantity editing and inspector.
5. Build UI for job lifecycle, results, manual transform interactions, validation and export dialogs with fixture adapters.
6. Implement responsive, accessibility, loading/empty/error/stale states and visual polish.
7. Test at 1920×1080, 1440×900, 1024×768, 768×1024, 390×844. Run lint, typecheck, build and UI tests.

Acceptance: all three routes functional; no broken links; all controls have labels and intentional behavior; demo clearly marked; no misleading production claims; sidebar lists individual parts with holes intact in fixture; select-all inclusion works; settings persist within session; shortcut registry matches menus; canvas interaction smooth; empty, failure, running, partial and complete demo states testable; project service contracts ready for Phase 02. Deliver implementation notes, screenshots if available, tests and actual limitations. Stop after Phase 01; use the second document to replace fixture services rather than redesigning the interface.
