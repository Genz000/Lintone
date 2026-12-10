import type { ToolcraftControlSchema } from "@/toolcraft/runtime";

import { BACKGROUND_TARGET, IMAGE_TARGET, lintoneDefaults as d } from "./lintone-settings";

const always = { applicability: { mode: "always" } } as const;
const live = {
  ...always, performanceRole: "responsiveness",
  performanceReason: "Rebuilds every line of one Canvas 2D frame from the cached brightness and warp maps.",
} as const;
const slider = { sliderValueKind: "continuous" } as const;
const when = (all: readonly { target: string; equals?: unknown; notEquals?: unknown; greaterThan?: number }[]) =>
  ({ applicability: { mode: "conditional", all }, performanceRole: "responsiveness",
    performanceReason: "Rebuilds every line of one Canvas 2D frame from the cached brightness and warp maps." }) as const;
const whenWarp = when([{ target: "warp.mode", notEquals: "flat" }]);
const whenOriginal = when([{ target: "display.original", equals: true }]);
/** Controls that re-run a blur over the source: still one frame, plus one cached map rebuild. */
const remap = {
  performanceRole: "responsiveness",
  performanceReason: "Re-blurs one cached source map, then rebuilds the lines of one Canvas 2D frame.",
} as const;

export const backgroundControls = {
  include: { ...live, type: "switch", target: "export.includeBackground", label: "Background", defaultValue: true },
  color: { ...live, type: "color", target: BACKGROUND_TARGET, label: "Background color", defaultValue: d.background },
} as const satisfies Record<string, ToolcraftControlSchema>;

export const imageControls = {
  image: {
    ...always, type: "fileDrop", target: IMAGE_TARGET, label: false, assetKind: "image", multiple: false, defaultValue: [],
    description: "The picture the lines are drawn from. PNG cutouts with a transparent background work best.",
    performanceRole: "workload",
    performanceReason: "A new image is decoded once (long edge up to 1400 px) into brightness and alpha maps.",
  },
} as const satisfies Record<string, ToolcraftControlSchema>;

export const sourceControls = {
  scale: {
    ...live, ...slider, type: "slider", target: "source.scale", label: "Image size", defaultValue: d.scale,
    min: 10, max: 200, step: 1, unit: "%", editableRange: { hardMin: 1 },
    description: "Size of the image inside the canvas. 100% fits the whole image.",
  },
  warpFrom: {
    ...always, ...remap, type: "select", target: "source.warpFrom", label: "Warp shape", defaultValue: d.warpFrom,
    description: "What bends the lines. Auto uses the silhouette when the image has transparency and the brightness otherwise.",
    options: [
      { label: "Auto", value: "auto" }, { label: "Silhouette", value: "silhouette" },
      { label: "Brightness", value: "tone" }, { label: "Both", value: "both" },
    ],
  },
  invert: {
    ...always, ...remap, type: "switch", target: "source.invert", label: "Invert", defaultValue: d.invert,
    description: "Light areas get the thick lines instead of dark ones.",
  },
} as const satisfies Record<string, ToolcraftControlSchema>;

export const lineControls = {
  angle: {
    ...live, ...slider, type: "slider", target: "lines.angle", label: "Angle", defaultValue: d.angle,
    min: -90, max: 90, step: 1, unit: "°", editableRange: { hardMin: -180, hardMax: 180 },
    description: "Direction of the lines. 0° is horizontal.",
  },
  spacing: {
    ...live, ...slider, type: "slider", target: "lines.spacing", label: "Spacing", defaultValue: d.spacing,
    min: 3, max: 40, step: 0.5, unit: "px", editableRange: { hardMin: 2 },
    description: "Distance between neighbouring lines.",
  },
  thickness: {
    ...live, ...slider, type: "slider", target: "lines.thickness", label: "Thickness", defaultValue: d.thickness,
    min: 5, max: 160, step: 1, unit: "%", editableRange: { hardMin: 1 },
    description: "Width of a line in the darkest areas, as a share of the spacing. Above 100% neighbouring lines merge.",
  },
  base: {
    ...live, ...slider, type: "slider", target: "lines.base", label: "Base line", defaultValue: d.base,
    min: 0, max: 3, step: 0.05, unit: "px", editableRange: { hardMin: 0 },
    description: "Minimum width, so a thin line also runs through light and empty areas. 0 leaves them blank.",
  },
  color: { ...live, type: "color", target: "lines.color", label: "Line color", defaultValue: d.lineColor },
} as const satisfies Record<string, ToolcraftControlSchema>;

export const toneControls = {
  bias: {
    ...live, ...slider, type: "slider", target: "tone.bias", label: "Tonal bias", defaultValue: d.bias,
    min: -1, max: 1, step: 0.01,
    description: "Moves the balance between light and dark. Positive values thicken the mid-tones.",
  },
  contrast: {
    ...live, ...slider, type: "slider", target: "tone.contrast", label: "Contrast", defaultValue: d.contrast,
    min: 0.5, max: 3, step: 0.05, editableRange: { hardMin: 0 },
    description: "Separates thick and thin lines more strongly.",
  },
  smoothing: {
    ...always, ...remap, ...slider, type: "slider", target: "tone.smoothing", label: "Smoothing", defaultValue: d.smoothing,
    min: 0, max: 10, step: 0.5, unit: "px", editableRange: { hardMin: 0 },
    description: "Softens the image before it is sampled, so line widths change gradually.",
  },
} as const satisfies Record<string, ToolcraftControlSchema>;

export const warpControls = {
  mode: {
    ...live, type: "segmented", target: "warp.mode", label: "Mode", defaultValue: d.mode,
    description: "Relief lifts the lines over the subject. Lens bows them outward from its centre. Flat keeps them straight.",
    options: [{ label: "Flat", value: "flat" }, { label: "Relief", value: "relief" }, { label: "Lens", value: "lens" }],
  },
  bulge: {
    ...whenWarp, ...slider, type: "slider", target: "warp.bulge", label: "Bulge", defaultValue: d.bulge,
    min: -200, max: 200, step: 1, unit: "px", editableRange: { hardMin: -1000, hardMax: 1000 },
    description: "How far the lines move over the subject. Negative values push the other way.",
  },
  softness: {
    ...whenWarp, ...remap, ...slider, type: "slider", target: "warp.softness", label: "Softness", defaultValue: d.softness,
    min: 2, max: 160, step: 1, unit: "px", editableRange: { hardMin: 1 },
    description: "How far the bend spreads past the edge of the subject.",
  },
  distort: {
    ...whenWarp, type: "switch", target: "warp.distort", label: "Bend image", defaultValue: d.distort,
    description: "The picture follows the bent lines instead of staying in place.",
  },
} as const satisfies Record<string, ToolcraftControlSchema>;

export const waveControls = {
  top: {
    ...live, ...slider, type: "slider", target: "waves.top", label: "Top amplitude", defaultValue: d.waveTop,
    min: 0, max: 80, step: 0.5, unit: "px", editableRange: { hardMin: 0 },
    description: "Wave height of the lines at the top of the canvas.",
  },
  bottom: {
    ...live, ...slider, type: "slider", target: "waves.bottom", label: "Bottom amplitude", defaultValue: d.waveBottom,
    min: 0, max: 80, step: 0.5, unit: "px", editableRange: { hardMin: 0 },
    description: "Wave height of the lines at the bottom; heights in between blend from top to bottom.",
  },
  frequency: {
    ...live, ...slider, type: "slider", target: "waves.frequency", label: "Frequency", defaultValue: d.frequency,
    min: 0, max: 20, step: 0.1, editableRange: { hardMin: 0 },
    description: "Number of waves across the canvas.",
  },
  phase: {
    ...live, ...slider, type: "slider", target: "waves.phase", label: "Phase", defaultValue: d.phase,
    min: 0, max: 360, step: 1, unit: "°",
    description: "Shifts the waves along the lines.",
  },
} as const satisfies Record<string, ToolcraftControlSchema>;

export const breakupControls = {
  crumble: {
    ...live, ...slider, type: "slider", target: "breakup.crumble", label: "Crumble", defaultValue: d.crumble,
    min: 0, max: 100, step: 1, unit: "%", editableRange: { hardMin: 0, hardMax: 100 },
    description: "Breaks lines into dashes and dots, starting in light areas.",
  },
  length: {
    ...live, ...slider, type: "slider", target: "breakup.length", label: "Dash length", defaultValue: d.dashLength,
    min: 3, max: 150, step: 1, unit: "px", editableRange: { hardMin: 1 },
    description: "Typical length of the pieces between gaps.",
  },
  seed: {
    ...live, sliderValueKind: "discrete", type: "slider", target: "breakup.seed", label: "Seed", defaultValue: d.seed,
    min: 1, max: 99, step: 1,
    description: "Picks a different pattern of gaps.",
  },
} as const satisfies Record<string, ToolcraftControlSchema>;

export const displayControls = {
  lines: { ...live, type: "switch", target: "display.lines", label: "Line art", defaultValue: d.showLines },
  original: {
    ...live, type: "switch", target: "display.original", label: "Original", defaultValue: d.showOriginal,
    description: "Draws the source image over the lines. PNG only; the SVG keeps the lines alone.",
  },
  opacity: {
    ...whenOriginal, ...slider, type: "slider", target: "display.opacity", label: "Opacity", defaultValue: d.originalOpacity,
    min: 0, max: 100, step: 1, unit: "%",
  },
} as const satisfies Record<string, ToolcraftControlSchema>;
