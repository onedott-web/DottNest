# DottNest — Phase 03: Product Website, Help Center & SEO

**Precision in Every Placement.**  
**A product by OneDott** • onedott.in  
Implementation-ready specification for Codex. Based on the supplied DottNest-Nesting-Features(1).md, not the original proposed feature list.

## 1. Objective and non-negotiables

The nesting workspace is complete. Redesign the public-facing homepage and Help page as a cohesive premium software product website. The homepage must explain the benefit quickly, demonstrate actual functionality visually and drive users straight into the tool. Help must be a practical searchable product manual, not a marketing page.

Inspect the existing routes, theme, actual feature implementations, shortcut handlers, project storage and assets first. Treat the supplied feature reference as the baseline; resolve any discrepancies against actual code and tests before publishing claims. Keep existing workspace functionality, validation, imports, solver, history and export contracts unchanged. Only integrate homepage actions through existing services. Do not recreate the engine, introduce login or paid services, or add unnecessary dependencies.

Use the approved angular DN monogram for DottNest and approved OneDott logo for attribution. Retain the Porcelain & Mint light-first appearance and existing dark preference. Make routine decisions autonomously. Actual product screenshots and diagrams from real fixtures are preferred over generated UI.

## 2. Minimal route structure

| Route | Role | Search indexing |
|---|---|---|
| / | Product introduction + quick launch/resume | Index |
| /workspace | Existing functional nesting application | Noindex, accessible via CTA |
| /help | User manual, reference, FAQ, troubleshooting | Index |
| /privacy | Short factual privacy & local data policy | Index |
| /terms | Usage terms, limitations and license/ownership information | Index if public |
| 404 | Branded not-found state | Real 404 status, noindex |

Privacy and terms are recommended launch essentials; owner approval required for legal policy wording. Do not add Features, About, Contact, FAQ, Pricing, Login, Dashboard or Blog pages now. Features and FAQ are homepage sections; About/contact belongs in footer and Help. Use a changelog section within Help only if real release notes exist. Maintain any existing valid route rather than break shared links.

## 3. Visual identity — distinct from the workspace

Create an editorial, precision-engineering product experience rather than a dashboard or generic SaaS template.

- White/porcelain backgrounds #FFFFFF / #F7F8F9; text #17221E; muted #59665F; borders #E1E6E9; accent #7BDCB5; accessible accent text #176B50; selected surface #E8F7F0. Use existing semantic tokens and actual contrast tests. Obsidian #101413 may appear in one deliberate product showcase or footer for depth; do not make the whole site dark.
- Use Geist for copy, Space Grotesk for display and branding, Geist Mono sparingly on dimension annotations. Hero display 68–80px desktop, 42–52px mobile; section titles 36–48px; body 16–18px, documentation 15–16px.
- Maximum content width 1320px with fluid padding; section spacing 90–120px desktop, 56–72px mobile. Use alternating full-width visual compositions, asymmetric feature layouts, thin lines, quiet surfaces and ample negative space. Avoid repeated equal-sized icon cards, huge pill tags, neon gradients, excessive glassmorphism or animated noise.
- Lucide React for line icons, except official brand marks and geometry visuals. Instagram should use a legitimate recognizable social icon from an appropriate approved icon source; no text glyph placeholders. Accessible icon labels and focus states.
- Use subtle scroll reveal, 120–200ms micro-interactions, one purposeful hero animation via CSS/SVG. Respect reduced motion and avoid scroll hijacking. Content must remain visible with animations disabled.
- Responsive at desktop, tablet and mobile. No horizontal overflow, no tiny mobile text, no giant sticky header.

## 4. Homepage section-by-section — copy and design

### 4.1 Navigation

Left: DN logo + DottNest wordmark; small 'by OneDott' label with attribution link where space allows. Center: Features (#features), How it works (#workflow), Help (/help). Right: theme toggle if supported; primary **Open workspace**. Mobile: compact menu with same links. Sticky header 64–72px, white with subtle border; no oversized menu or clutter.

### 4.2 Hero — product in action

Eyebrow: Free browser-based nesting tool (only if current release is freely accessible; no paid tier claims).  
H1: **Precision in every placement.**  
Supporting line: **True-shape nesting for laser cutting.**  
Description: "Arrange letters, logos and irregular vector shapes on your material sheets. Optimize layouts, control spacing and export validated cutting files — directly in your browser."  
Primary CTA: **Start nesting** → existing workspace launch.  
Secondary CTA: **How it works** → #workflow.  
Quiet reassurance: "Local file processing · SVG, DXF & PDF · No account required" (verify no-account behavior).

Visual direction: a high-quality custom SVG diagram showing the same letters and irregular shapes before and after placement inside a bounded sheet. Stage on a light gray technical grid with white sheet, graphite cut contours, mint selection, dimension labels. Use a controlled replay animation: disorder → move and rotate → compact arrangement. Use real solver output for a validated sample or label it "Illustrative layout"; never fake a utilization comparison. Keep original shapes and quantities identical. Provide a static reduced-motion fallback; SVG aria title and text explanation. Optional actual workspace screenshot below the hero rather than another competing visual.

### 4.3 Quick launch / Resume

Compact utility strip adjacent to hero or immediately below:
- New project → launches the existing workspace's new-project flow.
- Open project → uses native .dottnest import.
- Resume latest project → only if IndexedDB actually contains one, show project name and local last-modified info. Load client-side after hydration. If none, show a single helpful empty state.
Use existing unsaved-change safeguards. Do not accidentally overwrite current project. Do not render private project names server-side, in metadata or analytics. Provide useful empty/failed storage fallback.

### 4.4 Benefit strip

Three typographic benefits with understated small icons: "Make better use of material", "Keep control of dimensions", "Work on your own device". No invented numbers, logos, ratings, user counts or claimed savings.

### 4.5 Signature interactive comparison (#features)

H2: **More shapes. Less wasted space.**  
Copy: "DottNest uses the actual shape of each part, not just its bounding box, to search for compact arrangements."

Build an original split before/after with draggable comparison slider or button toggle. Same source parts, same sheet, margins and gap; include a real concave L/J/U example and optional hole packing demonstration. For real solver output show actual utilization, sheet count and units calculated from existing metrics; distinguish unused area from reusable material. Otherwise use no numerical claims and label illustration. Show a technical caption for true-shape placement, NFP/IFP candidate generation and iterative search without implying certified globally optimal packing.

### 4.6 Feature editorial grid

Avoid a wall of identical feature cards. Use one wide primary feature and three smaller asymmetric panels with meaningful vector or actual UI snippets; add another full-width split section.

| Heading | Copy / actual visual |
|---|---|
| True-shape nesting | Search placement candidates around irregular outlines, pockets and optional internal holes; visualize concave parts fitting |
| Every part, under control | Separate thumbnails for imported parts, quantity, include/exclude, cut/engrave and rotation controls; crop actual sidebar |
| Build complete sets | Show 'Set all' and '×N' with example 4 sides + 2 lids × 10 kits = 40 sides + 20 lids; actual behavior/targets from code |
| Material constraints | Width/height up to 4 × 8 ft, mm/in, margin, gap, kerf modes, rectangular keep-outs; diagram with dimension arrows |
| Multiple sheets | Auto overflow or manual cap (up to 20), report unplaced items; real sheet tabs visual |
| Control every placement | Drag, rotate, mirror, lock, pan/zoom, undo/redo; contextual toolbar crop |
| Validate before export | Existing collision checker, bounds, margins, keep-outs, gap, stale/unplaced checks; contrast one valid and invalid sample |

Use exact supported behavior. Rotation none, orthogonal, 45° and 15°; optional mirror and grain lock. Quality Fast/Balanced/Thorough are search budgets, not advertised completion time. No claims of arbitrary angles, thermal analysis, machine control or unlimited sheet size.

### 4.7 Workflow (#workflow)

H2: **From design to cutting layout.**
Five steps in a horizontal timeline desktop / vertical on mobile:
1. Import designs — SVG, DXF, vector PDF, or trace PNG/JPG.
2. Choose parts — include required shapes, adjust quantities or multiply sets.
3. Set up your sheet — width/height, margins, clearance, orientation, keep-outs and sheet mode.
4. Start nesting — choose search quality, inspect layout, adjust or cancel/restore.
5. Validate and export — review collision alerts, export vectors or multi-sheet ZIP.

Each step has an actual product crop or an original accurate mini SVG showing the corresponding action. Add deep links to /help#quick-start and relevant guides. CTA Start nesting.

### 4.8 Format compatibility (#formats)

H2: **Designed for your existing files.**  
Use a well-spaced native table, not invented format badges.

| Format | Import | Export |
|---|---|---|
| SVG | Supported vector shapes and physical scale | Vector cut/engrave |
| DXF | Supported ASCII 2D entities | ASCII R2000 |
| Vector PDF | Supported vector paths | Vector PDF |
| PNG / JPG | Contour tracing with physical width review | Watermarked preview only |
| .dottnest | Restore project | Project backup |
| ZIP | — | Sheets + reports |
| JSON / CSV | — | Layout reports |

Small note: Native CDR/AI/EPS not advertised as supported; export to supported SVG/DXF/vector PDF from original design application. Not all constructs are supported; see Help. Raster previews are not production cutting files.

### 4.9 Real workspace showcase

H2: **A workspace made for precision.**  
Use a real captured product screenshot with sample letters, parts list, sheet, settings and validated layout where available. Do not create a contradictory mock interface. Frame with a subtle white app-window border against mint-tinted background or a single obsidian band. Optional callouts for parts, sheet and nesting controls; accessible text alternative. Asset optimized, dimensions fixed, responsive image. Link to workspace. No false live-demo label.

### 4.10 Use cases

Three compact compositions: Signage & lettering (individual letters, logos), Workshop sheet cutting (MDF/acrylic/plywood parts), Repeated kits & panels (mixed quantities, bulk sets). These are intended workflows, not guarantees of material/machine suitability. No claim of direct laser integration.

### 4.11 Local-first & trust

H2: **Your designs stay on your device.**  
Explain browser-side parsing and worker optimization, IndexedDB autosave, downloadable .dottnest project backup and no account required if verified. Explain that clearing browser data can remove saved projects. Do not claim internet-free startup unless offline cache/installation is actually verified. Review analytics/network calls before promising files never leave device; distinguish processing from normal site requests.

### 4.12 FAQ

Use accessible accordions with server-rendered text:
- What is true-shape nesting? Actual irregular outlines guide placement rather than rectangular packing; best-found layout, not guaranteed global optimum.
- Can I use CorelDRAW or Illustrator files? Export supported SVG/DXF/vector PDF; native formats not advertised.
- How large can my sheet be? Current maximum 4×8 ft (48×96 in / 1219.2×2438.4 mm); multi-sheet cap up to 20.
- Can I nest multiple copies of a design? Quantity per part 1–500, bulk Set all and ×N; verify actual upper bounds and targets.
- Will it change my design size? Geometry stored in mm; units convert for display; confirm imported physical scale and verify exported file in CAM.
- Can I export files for laser cutting? SVG, DXF and vector PDF after validation; check actual machine software and setup before cutting.
- Where are projects saved? Local browser storage; download .dottnest backup.
- Is DottNest free? Answer based on actual current product access, not promise of perpetual free service.

### 4.13 OneDott attribution and final CTA

A deliberate brand story block, not tiny hidden credit. DottNest mark and OneDott logo in balanced lockup.
Heading: **Designed and developed by OneDott.**  
Copy: "DottNest is a OneDott product, created to simplify precision design and material optimization with thoughtful digital tools."
Primary CTA: Open workspace. Secondary: Explore OneDott → https://onedott.in/.
Show contact email and Instagram username/link as real clickable text with mail and social icons when confirmed. Keep brand attribution visible in Help and footer too.
Contact email and Instagram handle were not confirmed in the supplied files or prior details. Read actual existing brand config/repository and verified OneDott website links if available; otherwise create nullable placeholders in config and omit unconfirmed public links. Do not invent addresses/handles, use '#' links or publish fake placeholder contact information.

### 4.14 Footer

White or intentional obsidian footer with DN logo, one-line product description and **A product by OneDott**. Columns: Product (Features, Workflow, Workspace), Resources (Help, Shortcuts, Formats, Privacy, Terms), OneDott (website, confirmed email, confirmed Instagram). Copyright year, version from actual release source. External link labels explicit. No fake social channels.

## 5. Help page — a real documentation center

Top: compact branding/navigation consistent with homepage. H1 "How can we help?" + subtitle "Learn to import, arrange, validate and export your designs with DottNest." Search field with local index (titles, aliases, content); accessible keyboard interaction, useful no-match state. Search does not send private project information. All guide content must exist in rendered HTML even when search is idle; use anchored sections and internal links.

Desktop layout: 240px sticky left topic navigator, 760–860px reading column, optional 180px on-page TOC at large screen. Mobile topic drawer and compact search. Use readable heading hierarchy, numbered steps, callouts with semantic information/warning labels, format table and screenshots from actual release. Sticky section anchors account for header. Add copyable anchor links and previous/next links within same page, not separate routes. Include Open workspace CTA at start/end.

| Anchor | Content requirements |
|---|---|
| #quick-start | Six practical steps: import, review units, include parts, configure sheet and gap, run nesting, validate/export; link to workspace |
| #import | SVG physical units/viewBox, 96/72/90 PPI selector and unitless scale prompt; ASCII DXF supported entities, line stitch tolerance; vector PDF scale; PNG/JPG threshold, invert, channel and target width; .dottnest schema 2 projects |
| #parts | Thumbnails, outer contours/holes/islands, cut/engrave, include/exclude, per-part quantity 1–500, duplicate/delete, rotation and mirror overrides |
| #sets | Set all N vs ×N distinction; worked mixed kit example; targets follow included/selected semantics as implemented, fallback all when none included; single undo step |
| #sheets | Max 4×8 ft exact conversion; mm/in, margin, auto/manual sheet counts cap 20, unplaced list, rectangular keep-outs and edge distances |
| #spacing | Gap versus margin versus kerf: gap mode kerf informational; conservative gap = gap + kerf; avoid double compensation; verify final size and CAM settings |
| #nesting | Rotation modes, grain direction lock, optional mirroring, hole packing; Fast 5s/8 trials, Balanced 30s/24, Thorough 120s/48 as nominal configured limits; compact and horizontal strip objectives; population/mutation/seed; worker operation and cancel restores previous layout |
| #canvas | Pan/zoom 50–1600%, fit, click/drag, context toolbar, rotate/mirror/lock/duplicate/inspect, Lock All; undo/redo up to 25 history snapshots |
| #validation | Bounds, margins, keep-outs, clearance, stale/unplaced checks; red collision outlines; exact violations, Re-check and Dismiss (dismiss does not resolve collision or authorize invalid export) |
| #export | SVG, ASCII R2000 DXF y-up, vector PDF, ZIP, report JSON/CSV, preview PNG/JPG watermarked 150 DPI default; validation requirements and verification in CAM |
| #projects | IndexedDB autosave, latest local resume, downloadable .dottnest backup, storage clearing/quota/private browsing warnings |
| #shortcuts | Actual current key mapping, verified against code; copyable keycaps and context rules |
| #troubleshooting | Units wrong; missing/unsupported paths; oversized part; collision after drag; unplaced parts; nesting too slow; export unavailable; lost local project |
| #faq | Concise practical questions not just marketing repetition |
| #contact | OneDott attribution, confirmed email, confirmed Instagram and website, what to include in issue report (format, settings, browser, steps; do not send sensitive customer designs without permission) |

### Shortcut table — current reference, not old Phase 01 proposals

| Shortcut | Action |
|---|---|
| Ctrl/Cmd + Z | Undo |
| Ctrl/Cmd + Y | Redo |
| Ctrl/Cmd + S | Download .dottnest backup |
| Ctrl/Cmd + E | Export modal |
| Ctrl/Cmd + Enter | Start nesting |
| R / Shift + R | Rotate ±90° |
| M | Mirror selected part |
| L | Lock/unlock selected part |
| Arrow keys | Nudge selected part |

Audit actual handler registry and append other shortcuts only if working. Do not use old Phase 01 mapping M = Measure or Ctrl+Shift+E unless code confirms. Right-click on part opens context toolbar, empty canvas keeps browser context menu. Show focus/context limitations and browser-reserved keys.

### Troubleshooting copy

- Wrong imported dimensions: verify source physical units; confirm PPI for px SVG; use mm/in display conversion; compare known physical length before nesting.
- Parts not fitting: check max sheet size, margin, gap, keep-outs and orientation constraints; use auto multiple sheets or reduce quantity deliberately; never auto-scale.
- Layout collision: move part, review highlighted violation, re-check; dismissing alert alone does not fix geometry.
- Slow search: select Fast budget or fewer orientations, reduce job complexity if appropriate; cancel restores prior layout.
- Export disabled: resolve validation errors, stale or unplaced conditions; export only through actual validated flow.
- Raster trace missing holes: review threshold and inversion and confirm physical width.
- Project missing: check same browser/profile/site origin; reopen .dottnest backup; no promise of recovering cleared browser data.

## 6. SEO — implement, not just write keywords

Use existing Next.js routing convention. Public pages should be server-rendered or statically generated with useful text and links; client-only islands for animations, resume, theme and Help search. Do not import heavy workspace geometry or worker bundle into public route JS. Canonical origin must be actual DottNest deployment URL configured centrally; do not assume dottnest.onedott.in or use OneDott homepage as DottNest canonical.

| Route | Title | Meta description |
|---|---|---|
| / | DottNest — Free Laser Cutting Nesting Tool | Arrange letters and irregular shapes with DottNest. Optimize material sheets, control spacing and export validated SVG, DXF and vector PDF layouts. |
| /help | DottNest Help — Nesting, File Formats & Shortcuts | Learn how to import SVG and DXF, set sheet dimensions, manage parts, optimize nesting, resolve collisions and export cutting layouts. |
| /workspace | DottNest Workspace — Shape Nesting | Import designs and arrange parts on your material sheet. |
| /privacy | Privacy & Local Data | Learn how DottNest handles local design files, browser storage and project backups. |
| /terms | Terms of Use | Read DottNest usage conditions and software limitations. |

Use "Free" title only if current access verified. Set one visible H1 per public page, descriptive H2s, unique titles and descriptions, self-canonical URLs for indexable routes, metadataBase, language en, OG and Twitter summary-large-image. Use 1200×630 branded OG artwork with real/illustrative clearly labeled sheet graphic, logo and tagline. Add correct favicon/app icon from approved mark, image alt text, responsive sizes, no fake rankings, keyword stuffing or meta-keywords tag.

- Next.js App Router as applicable: route metadata, app/sitemap.js or .ts, app/robots.js or .ts, app/opengraph-image asset or generator; use actual framework version and static export compatibility. Include only canonical public pages in sitemap, no workspace/projects/query URLs. Set workspace noindex via route metadata, leave crawl allowed so crawler can read noindex; noindex is not access control. Actual privacy from local-only data handling.
- JSON-LD: SoftwareApplication or WebApplication with real name, description, URL, applicationCategory (e.g. DesignApplication or appropriate verified category), browser requirements, publisher Organization (OneDott, https://onedott.in/); if actual free access confirmed, offers price 0/currency as appropriate. WebSite and publisher details may supplement. Add sameAs only verified official social URLs. Do not fabricate ratings/reviews, version, supported OS or commercial claims. Structured data must match visible content; no promise of rich results. FAQ content is useful regardless of rich result eligibility.
- Internal links: homepage sections to relevant Help anchors; Help guides to workspace and home; footer legal and brand links. Use native anchor links rather than only click handlers.
- Natural content topics: laser cutting nesting software, true shape nesting, letter nesting, SVG nesting, DXF nesting, material sheet optimization, sign making and acrylic/MDF layout. Write for users; no doorway pages for each keyword.
- Factual answer-first FAQ/Help, concise definitions and format tables improve usefulness for both search engines and AI systems. No need for invented llms.txt guarantees.
- Performance: responsive image compression, explicit dimensions, local/subset fonts, lazy below-fold images, avoid animation dependencies if CSS works, split workspace bundles. Target LCP ≤2.5s, CLS ≤0.1, INP ≤200ms in appropriate measurement; record actual lab/field distinction. Avoid blocking first paint on IndexedDB.
- Production verification: actual canonical HTTP origin, robots/sitemap reachable, no accidental noindex on home/help, workspace noindex present, links/404 correct, social preview metadata, schema validation, mobile screenshots, Lighthouse and accessible keyboard test. Search Console domain verification and sitemap submission require owner access and final deployment URL; prepare instructions without inventing verification codes.

Official reference:
- https://developers.google.com/search/docs/fundamentals/get-started-developers
- https://developers.google.com/search/docs/fundamentals/seo-starter-guide
- https://developers.google.com/search/docs/appearance/title-link
- https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag

## 7. OneDott config and legal policy boundaries

Centralize single source of truth (e.g. src/config/brand.js):
productName: DottNest; tagline: Precision in Every Placement.; publisherName: OneDott; publisherWebsite: https://onedott.in/; contactEmail: null until confirmed; instagramHandle: null until confirmed; instagramUrl: null until confirmed; siteOrigin: actual production env; version: actual release.
Reuse across homepage header/footer, Help contact, metadata and structured data. Use mailto for verified email and real Instagram URL for verified handle. Do not invent brand assets or connect unrelated account.

Privacy page should accurately describe actual local file parsing, storage, normal hosting/network requests, any real analytics, cookies, backup and deletion. Terms should explain current usage, ownership, acceptable use and workflow limitations; do not claim a license or liability terms without owner review. DottNest provides nesting layout, not direct laser control; verify dimensions, cut order, material and machine-specific settings in actual CAM before use. Draft policy wording for owner approval before public launch.

## 8. Implementation and acceptance

1. Audit routes, code, assets, version, live shortcut mapping and feature reference; preserve workspace.
2. Create brand config, shared public header/footer, metadata helpers and token extensions; make home static content + local resume client island.
3. Build hero, original layout demo, workflow, editorial features, real workspace visual, formats, use cases, privacy, FAQ and OneDott attribution.
4. Build Help layout, search, anchored guides, screenshots, troubleshooting, actual shortcuts and contact section; ensure content accessible without JS search.
5. Prepare privacy/terms drafts and coherent 404. Configure SEO metadata, sitemap, robots, schema, icons and social preview.
6. Test all links and CTAs, resume with/without IndexedDB data, project import, browser back navigation, no unintended overwrite, mobile keyboard, reduced motion, both themes, public pages no workspace bundle bloat. Ensure current workspace stays unchanged except necessary route/branding hooks.
7. Run lint/typecheck/build/tests and visually inspect 1920×1080, 1440×900, 1024×768 and 390×844. Capture actual screenshots. Report real results, missing contacts and domain configuration separately.

Completion: visitors can understand the product within seconds, try the tool in one click, view real supported capabilities, find detailed help, recognize OneDott as developer and see verified contact links. No invented features or benchmark figures. SEO-ready public pages, functional accessible links, no unnecessary routes, no workspace regressions.
