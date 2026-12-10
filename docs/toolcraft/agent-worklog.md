# Toolcraft App Agent Worklog

## Status

Mode: product

Active change: lintone-1

## Decision Trail

### Change ID: lintone-1

- Entry type: first-delivery
- Request: the user's brief for a "Warped Halftone Line Art" tool (image upload with drag and drop and a built-in sample fallback; angle, spacing, thickness, tonal bias, wave warp/bulge and frequency, smoothing, breakup sliders; original overlay toggle, background and line colour, Export PNG and Export SVG), first built as a single HTML file and published as Lintone, then "i want you to use in the ui craftool".
- Task type: port of an existing single-file tool to the Toolcraft runtime — custom Canvas 2D renderer, SVG vector export, schema/controls, image upload with a default sample asset. No timeline.
- User-visible result: Lintone draws parallel lines across the canvas that bend around the subject of the image (Relief or Lens) and get thicker where the image is dark. Waves, breakup and an original-image overlay are available. Exports PNG/JPG and editable SVG.
- Source/reference checked: the earlier single-file Lintone (Desktop/Claudio/halftone-lines/index.html, the user's own approved tool). Its engine was moved into src/lintone/lintone-engine.ts with the same maths and defaults (base line 0, as the user asked).
- Reference inputs: None.
- Docs/contracts read: AGENTS.md; core/media-upload.md (default assets, empty source state); schema-reference.md (media defaults); component-rules.md (sliders, segmented, select); Gridium as the working pattern for this runtime version.
- Contract rules applied: runtime-shell-required, canvas-no-app-ui, interaction-surface-ownership, output-export-required, controls-section-inventory-required, renderer-technique-inventory, persistence-policy-explicit.
- Default source: the brief explicitly asks for "a built-in sample/demo shape fallback if no image is uploaded yet", so the sample spheres PNG is declared as media.defaultAssets (removable, restored by Reset), not drawn by the renderer.
- View interaction intent: non-spatial — flat 2D line art.
- Interaction ownership: every value is a global panel property-edit; the image is a panel collection-edit. Canvas shows output only.
- Decision: lengths are canvas pixels; the image is fitted inside the canvas and scaled by Image size. Brightness/alpha maps are decoded once per image (long edge 1400 px); smoothing and warp blurs are cached per radius, so slider drags only rebuild the lines.
- Alternatives rejected: SVG DOM preview (rebuilding hundreds of long paths per drag); WebGL (variable-width outlines would need triangulation). The original-image overlay is PNG/JPG only because the runtime SVG policy forbids embedded raster images.
- State/output mapping: source.* → image placement and maps; lines.* → line grid and colour; tone.* → width mapping; warp.* → bend field; waves.* → sine offset; breakup.* → gaps; display.* → which layers are drawn; appearance.background/export.includeBackground → runtime background.
- Verification: typecheck passes; src/lintone unit tests pass; in the browser pane the sample renders, Lens mode changes the output, Export PNG delivered a 4096×4096 PNG and Export SVG an SVG with one path per line (115 paths, no NaN).
- Risks: Risk: verify:delivery and the Playwright browser specs were not run (no Playwright browsers installed). Risk: ai:check may flag the SVG renderer's createElementNS/setAttribute calls and the typed-array helpers in the engine, as in Gridium and Printium.

## Decisions

### Renderer

- Decision: Canvas 2D preview and PNG export share paintLintone (one filled outline per stroke with round ends); SVG export writes the same outlines as path data, one path per line.
- Reason: a few hundred filled paths per frame stay fast in Canvas 2D; the SVG stays editable.
- Evidence: lintone-engine.ts, lintone-export.ts, lintone.test.ts.

### View Interaction

- Decision: non-spatial.
- Reason: flat 2D output with no camera.
- Evidence: lintoneReadiness.viewInteraction.

### Interaction Ownership

- Decision: all controls in the panel; canvas is output only.
- Reason: global settings with no spatial meaning on the canvas.
- Evidence: lintoneReadiness.interactionOwnership.

### Timeline

- Decision: none.
- Reason: the output is a still image; nothing animates.
- Evidence: schema has no timelineModule; animationIntent none.

### Layers

- Decision: none.
- Reason: no layer workflow was requested; "Line art" and "Original image" are display switches.
- Evidence: schema has no layersModule.

### Controls

- Decision: Settings, Source, Lines, Tone, Warp, Waves, Breakup, Display sections.
- Reason: grouped by what the user adjusts, in the order of the brief.
- Evidence: lintoneSectionInventory.

### Export

- Decision: PNG/JPG (runtime default) plus SVG (user-requested "Export PNG and Export SVG buttons").
- Reason: explicit request.
- Evidence: lintoneReadiness.exportIntent; captured downloads of lintone.png and lintone.svg.

### Performance

- Decision: workload dimensions source pixels, line samples, backing pixels, export resolution; spacing hard minimum 2 px bounds the sample count.
- Reason: cost is one sample per 1–2.5 px along every line.
- Evidence: lintone-performance-model.ts.

## Evidence

- Source reviewed: the single-file Lintone already published at genz000.github.io/Lintone (v1.0.0).

## Verification

See lintone-1 Verification above.

## Risks

- Risk: see lintone-1 Risks above.
