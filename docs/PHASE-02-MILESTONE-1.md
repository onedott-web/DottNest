# DottNest Phase 02 implementation status

## Implemented

- Physical dimension conversion using the CSS 96 px/in convention. SVG import accepts a valid viewBox without physical dimensions (assumes CSS pixels), or physical width and height without a viewBox (uses the default CSS pixel coordinate system). A missing single dimension is derived from the viewBox aspect ratio; inconsistent scales are rejected.
- Multi-file local SVG import with append behavior and per-file errors. Scripts, external references, unsafe XML and unsupported rendering features are rejected.
- SVG polygons, polylines, rectangles, circles, ellipses, open lines (reported/rejected as cut geometry), and path commands M/L/H/V/C/S/Q/T/A/Z. Curves flatten at a declared 0.05 mm tolerance. Affine transforms and nested group transforms are applied before geometry enters the project.
- Multiple closed subpaths and holes inferred from contour containment plus fill-rule/winding. Islands inside holes and ambiguous cross-element nesting are rejected. Hole contours are preserved in previews and SVG exports. The nest checker treats the outer contour as occupied, so it does not pack pieces into holes.
- ASCII DXF import for closed straight-segment LWPOLYLINE and CIRCLE with INSUNITS conversion; unsupported DXF entities and unitless files fail explicitly.
- Browser-local project JSON save/open, include/exclude, quantities, sheet dimensions/gap, canvas zoom, SVG export, and bounded polygon placement with an independent boundary/gap/completeness pass.

## Remaining Phase 02 work

- DXF bulge arcs, LINE stitching, blocks, splines, PDF/raster import and DXF/PDF/PNG/JPG/ZIP export.
- Robust boolean/offset geometry, exact source-curve preservation, island/group review, kerf policy, keep-outs and hole packing.
- NFP/IFP or equivalent candidate generation, multi-order search, multi-sheet optimization, workers, cancellation and refinement.
- Full editor tools, transforms/locks/groups, undo/redo, shortcut coverage and manual placement.
- IndexedDB autosave/recovery, schema migrations, richer project data validation, metrics/reports and export round-trip checks.
- Broad malformed-input, security, benchmark and CAM compatibility evidence. This workspace is not certified for machine cutting.

The 2 mm grid solver is deterministic and bounded at 100,000 candidate checks. A missed placement is not proof that the part cannot fit. Curve flattening is an approximation, and the export retains the polygonized curves rather than exact source Béziers/arcs.

## Verification

The automated suite covers unit conversion, polygon geometry, curve/arc parsing, scientific notation, SVG transforms and viewport sizing, ASCII DXF units/entities, quantities, and nesting validation. The browser smoke flow imports a viewBox-only compound SVG with a hole, nests, validates, and exports without capturing screenshots. Run `npm test`, `npm run lint`, and `npm run build`.


