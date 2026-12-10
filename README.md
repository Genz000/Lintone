# Lintone

Warped halftone line art from an image. Parallel lines run across the picture, bend around the subject's silhouette and get thicker where the image is dark. Light and transparent areas thin out or break into dashes. Exports PNG, JPG or editable SVG.

**Try it:** https://genz000.github.io/Lintone/ (desktop browser, window at least 1024 px wide)

![Lintone example: three spheres drawn in warped halftone lines](examples/spheres.png)

| Source | Relief warp (default) | Lens warp with waves |
| --- | --- | --- |
| ![Source image](examples/source-spheres.png) | ![Relief](examples/spheres.png) | ![Lens and waves](examples/lens-waves.png) |

The SVG of the default render is in [`examples/spheres.svg`](examples/spheres.svg).

## What it does

- **Image:** upload a picture, or drag it onto the canvas. PNG cutouts with a transparent background work best. A sample image is loaded at the start; remove it or use Reset to bring it back. Rotate and flip buttons sit under the uploader.
- **Source:** image size inside the canvas, what bends the lines (silhouette, brightness or both), and Invert.
- **Lines:** angle, spacing, thickness (as a share of the spacing), an optional base line that keeps thin lines running through light areas, and line colour.
- **Tone:** tonal bias shifts the balance between dark and light, contrast sharpens it, smoothing softens the image before it is sampled.
- **Warp:** Relief lifts the lines over the subject, Lens bows them outward from its centre, Flat keeps them straight. Bulge sets the amount and Softness how far the bend spreads past the edge. Bend image makes the picture follow the lines instead of staying in place.
- **Waves:** a sine wave on every line, with separate heights at the top and bottom of the canvas, frequency and phase.
- **Breakup:** Crumble breaks lines into dashes and dots, starting in light areas. Dash length and Seed change the pattern.
- **Display:** show or hide the line art, and lay the original image over it at a chosen opacity.
- **Settings and export:** background colour or a transparent background, canvas size, and PNG or JPG (2K, 4K, 8K) or SVG with one filled path per line. The original-image overlay is included in PNG and JPG only.

Every stroke is drawn as a filled outline with round ends, so the preview, the PNG and the SVG match.

## How to use

1. Drop an image on the canvas, or click the uploader in **Image**.
2. Set **Angle** and **Spacing** in **Lines**, then adjust **Thickness**.
3. Pick a **Mode** in **Warp** and raise **Bulge**.
4. Use **Tonal bias** and **Contrast** until the subject reads well.
5. Add **Waves** or **Crumble** if you want them, set the colours, choose a format in **Image Export** and use the export button at the bottom of the panel.

## Run locally

```bash
npm install
npm run dev
```

## Author

Made by Nader Boulaich — [naderboulaich.net](https://naderboulaich.net).

Third-party code included in this repository keeps its own license; see `LICENSE.md` and `NOTICE.md`.
