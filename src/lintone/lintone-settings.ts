export const IMAGE_TARGET = "source.image";
export const BACKGROUND_TARGET = "appearance.background";

export type WarpFrom = "auto" | "silhouette" | "tone" | "both";
export type WarpMode = "flat" | "relief" | "lens";

/**
 * Parallel lines cross the frame at `angle`. Each line is bent by the warp field (Relief lifts it over
 * the subject, Lens bows it away from the subject's centre) plus a sine wave, and its width follows the
 * darkness of the image under it. Lengths are in canvas pixels.
 */
export type LintoneSettings = {
  warpFrom: WarpFrom;
  invert: boolean;
  scale: number;
  angle: number;
  spacing: number;
  thickness: number;
  base: number;
  lineColor: string;
  bias: number;
  contrast: number;
  smoothing: number;
  mode: WarpMode;
  bulge: number;
  softness: number;
  distort: boolean;
  waveTop: number;
  waveBottom: number;
  frequency: number;
  phase: number;
  crumble: number;
  dashLength: number;
  seed: number;
  showLines: boolean;
  showOriginal: boolean;
  originalOpacity: number;
};

export const lintoneDefaults: LintoneSettings & { background: string } = {
  warpFrom: "auto",
  invert: false,
  scale: 100,
  angle: 0,
  spacing: 9,
  thickness: 95,
  base: 0,
  lineColor: "#111111",
  bias: 0,
  contrast: 1.25,
  smoothing: 1.5,
  mode: "relief",
  bulge: 45,
  softness: 40,
  distort: false,
  waveTop: 0,
  waveBottom: 0,
  frequency: 3,
  phase: 0,
  crumble: 10,
  dashLength: 26,
  seed: 7,
  showLines: true,
  showOriginal: false,
  originalOpacity: 35,
  background: "#F4F7BE",
};

export const sourceTargets = ["source.warpFrom", "source.invert", "source.scale"] as const;
export const lineTargets = ["lines.angle", "lines.spacing", "lines.thickness", "lines.base", "lines.color"] as const;
export const toneTargets = ["tone.bias", "tone.contrast", "tone.smoothing"] as const;
export const warpTargets = ["warp.mode", "warp.bulge", "warp.softness", "warp.distort"] as const;
export const waveTargets = ["waves.top", "waves.bottom", "waves.frequency", "waves.phase"] as const;
export const breakupTargets = ["breakup.crumble", "breakup.length", "breakup.seed"] as const;
export const displayTargets = ["display.lines", "display.original", "display.opacity"] as const;

export function readLintoneSettings(values: Readonly<Record<string, unknown>>): LintoneSettings {
  const d = lintoneDefaults;
  const n = (target: string, fallback: number) => {
    const v = values[target];
    return typeof v === "number" && Number.isFinite(v) ? v : fallback;
  };
  const s = (target: string, fallback: string) => (typeof values[target] === "string" ? (values[target] as string) : fallback);
  const b = (target: string, fallback: boolean) => (typeof values[target] === "boolean" ? (values[target] as boolean) : fallback);
  const warpFrom = s("source.warpFrom", d.warpFrom);
  const mode = s("warp.mode", d.mode);
  return {
    warpFrom: warpFrom === "silhouette" || warpFrom === "tone" || warpFrom === "both" ? warpFrom : "auto",
    invert: b("source.invert", d.invert),
    scale: Math.max(1, n("source.scale", d.scale)),
    angle: n("lines.angle", d.angle),
    spacing: Math.max(1, n("lines.spacing", d.spacing)),
    thickness: Math.max(0, n("lines.thickness", d.thickness)),
    base: Math.max(0, n("lines.base", d.base)),
    lineColor: s("lines.color", d.lineColor),
    bias: n("tone.bias", d.bias),
    contrast: Math.max(0, n("tone.contrast", d.contrast)),
    smoothing: Math.max(0, n("tone.smoothing", d.smoothing)),
    mode: mode === "flat" || mode === "lens" ? mode : "relief",
    bulge: n("warp.bulge", d.bulge),
    softness: Math.max(1, n("warp.softness", d.softness)),
    distort: b("warp.distort", d.distort),
    waveTop: Math.max(0, n("waves.top", d.waveTop)),
    waveBottom: Math.max(0, n("waves.bottom", d.waveBottom)),
    frequency: Math.max(0, n("waves.frequency", d.frequency)),
    phase: n("waves.phase", d.phase),
    crumble: Math.min(100, Math.max(0, n("breakup.crumble", d.crumble))),
    dashLength: Math.max(1, n("breakup.length", d.dashLength)),
    seed: Math.round(n("breakup.seed", d.seed)),
    showLines: b("display.lines", d.showLines),
    showOriginal: b("display.original", d.showOriginal),
    originalOpacity: Math.min(100, Math.max(0, n("display.opacity", d.originalOpacity))),
  };
}

/** Largest backing edge the preview allocates. */
export const MAX_BACKING_EDGE = 4096;

/** Preview pixels per scene pixel: twice the on-screen density, capped at MAX_BACKING_EDGE. */
export function backingScale(width: number, height: number, zoom: number, dpr: number): number {
  const wanted = 2 * Math.max(zoom, 0.01) * Math.max(dpr, 1);
  const cap = MAX_BACKING_EDGE / Math.max(width, height, 1);
  return Math.max(0.05, Math.min(wanted, cap));
}
