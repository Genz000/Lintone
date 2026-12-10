# Lintone

Warped halftone line art from an image. Parallel lines run across the picture, bend around the subject's silhouette and get thicker where the image is dark. Light and transparent areas thin out or break into dashes. Exports PNG or SVG.

**Try it:** https://genz000.github.io/Lintone/

![Lintone example: three spheres drawn in warped halftone lines](examples/spheres.png)

| Source | Relief warp (default) | Lens warp with waves |
| --- | --- | --- |
| ![Source image](examples/source-spheres.png) | ![Relief](examples/spheres.png) | ![Lens and waves](examples/lens-waves.png) |

The SVG of the default render is in [`examples/spheres.svg`](examples/spheres.svg).

## What it does

- **Source:** upload, drag and drop, or paste an image. PNG cutouts with a transparent background work best. A built-in sample loads when no image is set. The warp shape can come from the silhouette (alpha), from brightness, or from both.
- **Lines:** angle, spacing, thickness (as a share of the spacing) and an optional base line that keeps thin lines running through light areas.
- **Tone:** tonal bias shifts the balance between dark and light, contrast sharpens it, smoothing softens the source before sampling.
- **Warp:** Relief lifts the lines over the subject, Lens bows them outward from its centre, Flat turns the warp off. Bulge sets the amount and Softness how far the bend spreads past the edge. "Distort image with the lines" makes the picture bend with the lines instead of staying in place.
- **Waves:** a sine wave on every line, with separate amplitude for the top and bottom of the frame, frequency and phase.
- **Breakup:** Crumble breaks lines into dashes and dots, starting in light areas. Dash length and seed change the pattern.
- **Color & layers:** line and background colour (default `#111111` on `#F4F7BE`), transparent background, show or hide the lines, and an overlay of the original image with its own opacity.
- **Export:** PNG at 1×, 2× or 4×, and SVG with one filled path per line.

Every stroke is drawn as a filled outline with round ends, so the result looks the same in the preview, the PNG and the SVG.

## How to use

1. Drop an image on the window, or click **Upload image**.
2. Set **Angle** and **Spacing** in **Lines**, then adjust **Thickness**.
3. Pick a mode in **Warp** and raise **Bulge**.
4. Use **Tonal bias** and **Contrast** until the subject reads well.
5. Add **Waves** or **Crumble** if you want them, set the colours, and export.

Preview: drag to pan, pinch or ⌘/Ctrl + scroll to zoom, double-click or press **F** to fit, **1** for actual size. Double-click a slider to reset it.

## Run locally

Lintone is a single HTML file with no dependencies. Open `index.html` in a browser, or serve the folder:

```bash
node server.js
```

Then open http://localhost:5550.

## Author

Made by Nader Boulaich — [naderboulaich.net](https://naderboulaich.net).
