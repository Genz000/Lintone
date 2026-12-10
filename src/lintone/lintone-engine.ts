import type { LintoneSettings } from "./lintone-settings";

/** Brightness and alpha of the decoded source, one float per pixel. */
export type LintoneFields = {
  key: string;
  width: number;
  height: number;
  lum: Float32Array;
  alpha: Float32Array;
  hasAlpha: boolean;
};

/** Source pixel (sx, sy) lands at frame (ox + sx·f, oy + sy·f). */
export type Placement = { ox: number; oy: number; f: number };

/** One line is a list of strokes; a stroke packs (x, y, nx, ny, width) per kept point. */
export type LintoneGeometry = { lines: Float32Array[][]; strokes: number; points: number };

type WarpField = { m: Float32Array; gw: number; gh: number; s: number; cx: number; cy: number; r: number };

/** Fills lum/alpha from RGBA bytes and reports whether more than 1% of the pixels are see-through. */
export function fillFields(fields: LintoneFields, rgba: Uint8ClampedArray): void {
  const n = fields.width * fields.height;
  let clear = 0;
  for (let i = 0, j = 0; i < n; i++, j += 4) {
    const r = rgba[j]! / 255, g = rgba[j + 1]! / 255, b = rgba[j + 2]! / 255, a = rgba[j + 3]! / 255;
    fields.lum[i] = Math.sqrt(0.2126 * r * r + 0.7152 * g * g + 0.0722 * b * b);
    fields.alpha[i] = a;
    if (a < 0.98) clear++;
  }
  fields.hasAlpha = clear > n * 0.01;
}

/** The image is fitted inside the frame, centred, then scaled by `scale` percent. */
export function placeImage(width: number, height: number, frameW: number, frameH: number, scale: number): Placement {
  const f = Math.min(frameW / width, frameH / height) * (scale / 100);
  return { f, ox: (frameW - width * f) / 2, oy: (frameH - height * f) / 2 };
}

/* ------------------------------------------------------------------ fields */

function blurPass(a: Float32Array, b: Float32Array, w: number, h: number, r: number, horizontal: boolean) {
  const inv = 1 / (2 * r + 1);
  const len = horizontal ? w : h, lines = horizontal ? h : w;
  const stride = horizontal ? 1 : w;
  for (let l = 0; l < lines; l++) {
    const o = horizontal ? l * w : l;
    let s = 0;
    for (let k = -r; k <= r; k++) s += a[o + Math.min(len - 1, Math.max(0, k)) * stride]!;
    for (let k = 0; k < len; k++) {
      b[o + k * stride] = s * inv;
      s += a[o + Math.min(len - 1, k + r + 1) * stride]! - a[o + Math.max(0, k - r) * stride]!;
    }
  }
}

/** Three box passes each way: close to a gaussian with sigma ≈ radius. Blurs `a` in place. */
function blur(a: Float32Array, w: number, h: number, radius: number) {
  const r = Math.round(radius);
  if (r < 1) return;
  const tmp = new Float32Array(a.length);
  for (let p = 0; p < 3; p++) {
    blurPass(a, tmp, w, h, r, true);
    blurPass(tmp, a, w, h, r, false);
  }
}

const rawDark = (fields: LintoneFields, i: number, invert: boolean) => {
  let v = 1 - fields.lum[i]!;
  if (invert) v = 1 - v;
  return fields.hasAlpha ? v * fields.alpha[i]! : v;
};

const darkCache = new Map<string, Float32Array>();
const warpCache = new Map<string, WarpField>();
const remember = <T,>(cache: Map<string, T>, key: string, value: T) => {
  if (cache.size > 6) cache.clear();
  cache.set(key, value);
  return value;
};

/** Darkness map (0 light / transparent … 1 black), smoothed by `smoothing` canvas pixels. */
function darkMap(fields: LintoneFields, settings: LintoneSettings, f: number): Float32Array {
  const radius = Math.round(settings.smoothing / f);
  const key = `${fields.key}|${settings.invert}|${radius}`;
  const hit = darkCache.get(key);
  if (hit) return hit;
  const d = new Float32Array(fields.width * fields.height);
  for (let i = 0; i < d.length; i++) d[i] = rawDark(fields, i, settings.invert);
  blur(d, fields.width, fields.height, radius);
  return remember(darkCache, key, d);
}

/** Soft, normalised shape that bends the lines, on a grid 4 source pixels apart. */
function warpField(fields: LintoneFields, settings: LintoneSettings, f: number): WarpField {
  const s = 4;
  const from = settings.warpFrom === "auto" ? (fields.hasAlpha ? "silhouette" : "tone") : settings.warpFrom;
  const radius = Math.round(settings.softness / f / s);
  const key = `${fields.key}|${from}|${settings.invert}|${radius}`;
  const hit = warpCache.get(key);
  if (hit) return hit;
  const { width: w, height: h } = fields;
  const gw = Math.ceil(w / s), gh = Math.ceil(h / s);
  const m = new Float32Array(gw * gh);
  for (let gy = 0; gy < gh; gy++) {
    for (let gx = 0; gx < gw; gx++) {
      let acc = 0, count = 0;
      for (let y = gy * s; y < Math.min(h, gy * s + s); y++) {
        for (let x = gx * s; x < Math.min(w, gx * s + s); x++) {
          const i = y * w + x, a = fields.alpha[i]!;
          const d = rawDark(fields, i, settings.invert);
          acc += from === "silhouette" ? a : from === "tone" ? d : a * (0.35 + 0.65 * d);
          count++;
        }
      }
      m[gy * gw + gx] = acc / count;
    }
  }
  blur(m, gw, gh, radius);
  let max = 0, sum = 0, cx = 0, cy = 0;
  for (let gy = 0; gy < gh; gy++) {
    for (let gx = 0; gx < gw; gx++) {
      const v = m[gy * gw + gx]!;
      if (v > max) max = v;
      sum += v; cx += v * (gx + 0.5) * s; cy += v * (gy + 0.5) * s;
    }
  }
  if (max > 0) for (let i = 0; i < m.length; i++) m[i] = m[i]! / max;
  const area = (sum / (max || 1)) * s * s;
  return remember(warpCache, key, {
    m, gw, gh, s,
    cx: sum ? cx / sum : w / 2, cy: sum ? cy / sum : h / 2,
    r: Math.max(40, Math.sqrt(area / Math.PI)),
  });
}

function bilerp(a: Float32Array, w: number, h: number, x: number, y: number) {
  if (x < 0) x = 0; else if (x > w - 1) x = w - 1;
  if (y < 0) y = 0; else if (y > h - 1) y = h - 1;
  const x0 = x | 0, y0 = y | 0, x1 = Math.min(x0 + 1, w - 1), y1 = Math.min(y0 + 1, h - 1);
  const fx = x - x0, fy = y - y0;
  const a0 = a[y0 * w + x0]! + (a[y0 * w + x1]! - a[y0 * w + x0]!) * fx;
  const a1 = a[y1 * w + x0]! + (a[y1 * w + x1]! - a[y1 * w + x0]!) * fx;
  return a0 + (a1 - a0) * fy;
}

/* ------------------------------------------------------------------ noise */

function hash(i: number, j: number, seed: number) {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(seed, 982451653)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}
function valueNoise(x: number, j: number, seed: number) {
  const i = Math.floor(x), t = x - i, s = t * t * (3 - 2 * t);
  return hash(i, j, seed) * (1 - s) + hash(i + 1, j, seed) * s;
}
/** Two octaves along one line, stretched to cover 0…1 evenly enough for a threshold. */
export function breakupNoise(x: number, line: number, seed: number) {
  const v = 0.65 * valueNoise(x, line, seed) + 0.35 * valueNoise(x * 2.3 + 17.1, line + 7919, seed);
  return Math.min(1, Math.max(0, (v - 0.5) * 1.9 + 0.5));
}

/* ------------------------------------------------------------------ geometry */

const MIN_WIDTH = 0.12;

/**
 * Builds every line across the frame. Without an image (`fields` null) there is nothing dark to
 * draw, so the result is empty.
 */
export function buildGeometry(settings: LintoneSettings, fields: LintoneFields | null, frameW: number, frameH: number): LintoneGeometry {
  const empty: LintoneGeometry = { lines: [], strokes: 0, points: 0 };
  if (!fields || frameW <= 0 || frameH <= 0) return empty;
  const place = placeImage(fields.width, fields.height, frameW, frameH, settings.scale);
  const dark = darkMap(fields, settings, place.f);
  const warp = settings.mode === "flat" || !settings.bulge ? null : warpField(fields, settings, place.f);
  const { width: sw, height: sh } = fields;
  const toSrcX = (x: number) => (x - place.ox) / place.f, toSrcY = (y: number) => (y - place.oy) / place.f;
  const sampleDark = (x: number, y: number) => {
    const sx = toSrcX(x), sy = toSrcY(y);
    if (sx < 0 || sy < 0 || sx > sw - 1 || sy > sh - 1) return 0;
    return bilerp(dark, sw, sh, sx, sy);
  };
  const sampleWarp = (x: number, y: number) =>
    warp ? bilerp(warp.m, warp.gw, warp.gh, toSrcX(x) / warp.s - 0.5, toSrcY(y) / warp.s - 0.5) : 0;

  const th = (settings.angle * Math.PI) / 180;
  const tx = Math.cos(th), ty = Math.sin(th), nx = -ty, ny = tx;
  const cx = frameW / 2, cy = frameH / 2, D = Math.hypot(frameW, frameH), half = D / 2;
  const sp = settings.spacing, step = Math.min(2.5, Math.max(1, sp / 4));
  const maxW = (sp * settings.thickness) / 100, base = settings.base;
  const bulge = warp ? settings.bulge : 0, lens = settings.mode === "lens";
  const ext = Math.abs(bulge) * (lens ? 1.6 : 1) + Math.max(settings.waveTop, settings.waveBottom) + maxW;
  const nU = Math.ceil(D / step) + 1;
  const gamma = Math.pow(2, -settings.bias * 1.6);
  const crumble = settings.crumble / 100;
  const phase = (settings.phase * Math.PI) / 180, freq = (settings.frequency * Math.PI * 2) / D;
  const centreX = warp ? place.ox + warp.cx * place.f : cx, centreY = warp ? place.oy + warp.cy * place.f : cy;
  const vc = (centreX - cx) * nx + (centreY - cy) * ny, R = warp ? warp.r * place.f : 1;
  const pad = maxW + 2;

  const X = new Float32Array(nU), Y = new Float32Array(nU), W = new Float32Array(nU);
  const lines: Float32Array[][] = [];
  let strokes = 0, points = 0;
  const kStart = Math.floor((-half - ext) / sp), kEnd = Math.ceil((half + ext) / sp);
  for (let k = kStart; k <= kEnd; k++) {
    const v0 = k * sp;
    const tf = Math.min(1, Math.max(0, (v0 + half) / D));
    const amp = settings.waveTop + (settings.waveBottom - settings.waveTop) * tf;
    let any = false;
    for (let i = 0; i < nU; i++) {
      const u = -half + i * step;
      const bx = cx + u * tx + v0 * nx, by = cy + u * ty + v0 * ny;
      let dv = 0;
      if (bulge) {
        const m = sampleWarp(bx, by);
        dv = lens ? bulge * m * Math.max(-1.6, Math.min(1.6, (v0 - vc) / R)) : -bulge * m;
      }
      if (amp) dv += amp * Math.sin(freq * (u + half) + phase);
      const px = bx + dv * nx, py = by + dv * ny;
      X[i] = px; Y[i] = py;
      if (px < -pad || py < -pad || px > frameW + pad || py > frameH + pad) { W[i] = 0; continue; }
      const d = settings.distort ? sampleDark(bx, by) : sampleDark(px, py);
      let t = (Math.pow(d, gamma) - 0.5) * settings.contrast + 0.5;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      let w = base + (maxW - base) * t;
      if (crumble > 0 && breakupNoise(u / settings.dashLength, k * 131 + 3, settings.seed) < crumble * (1 - 0.85 * t)) w = 0;
      W[i] = w >= MIN_WIDTH ? w : 0;
      if (W[i]) any = true;
    }
    if (!any) continue;

    const line: Float32Array[] = [];
    let i = 0;
    while (i < nU) {
      while (i < nU && !W[i]) i++;
      if (i >= nU) break;
      const a = i;
      while (i < nU && W[i]) i++;
      const kept = simplify(X, Y, W, a, i - 1);
      const stroke = new Float32Array(kept.length * 5);
      for (let q = 0; q < kept.length; q++) {
        const j = kept[q]!;
        const j0 = Math.max(0, j - 1), j1 = Math.min(nU - 1, j + 1);
        let dx = X[j1]! - X[j0]!, dy = Y[j1]! - Y[j0]!;
        const len = Math.hypot(dx, dy) || 1;
        dx /= len; dy /= len;
        stroke.set([X[j]!, Y[j]!, -dy, dx, W[j]!], q * 5);
      }
      line.push(stroke);
      strokes++;
      points += kept.length;
    }
    lines.push(line);
  }
  return { lines, strokes, points };
}

/** Drops points that sit within 0.12 px of the chord (and within 0.05 px of the interpolated width). */
export function simplify(X: ArrayLike<number>, Y: ArrayLike<number>, W: ArrayLike<number>, a: number, b: number): number[] {
  const out = [a];
  if (b === a) return out;
  const tol = 0.12, wtol = 0.05, maxSpan = 14;
  let last = a;
  for (let j = a + 2; j <= b; j++) {
    let ok = j - last <= maxSpan;
    if (ok) {
      const x0 = X[last]!, y0 = Y[last]!, dx = X[j]! - x0, dy = Y[j]! - y0, len = Math.hypot(dx, dy) || 1;
      for (let m = last + 1; m < j; m++) {
        const dist = Math.abs((X[m]! - x0) * dy - (Y[m]! - y0) * dx) / len;
        const wd = Math.abs(W[m]! - (W[last]! + (W[j]! - W[last]!) * ((m - last) / (j - last))));
        if (dist > tol || wd > wtol) { ok = false; break; }
      }
    }
    if (!ok) { out.push(j - 1); last = j - 1; }
  }
  out.push(b);
  return out;
}

/* ------------------------------------------------------------------ drawing */

type PathSink = Pick<CanvasPath, "moveTo" | "lineTo" | "arc" | "closePath">;

/** One stroke as a filled outline: left edge forward, round end, right edge back, round start. */
export function traceStroke(g: PathSink, r: Float32Array) {
  const n = r.length / 5;
  if (n === 1) {
    const rad = r[4]! / 2;
    g.moveTo(r[0]! + rad, r[1]!);
    g.arc(r[0]!, r[1]!, rad, 0, Math.PI * 2);
    return;
  }
  for (let i = 0; i < n; i++) {
    const o = i * 5, hw = r[o + 4]! / 2;
    const x = r[o]! + r[o + 2]! * hw, y = r[o + 1]! + r[o + 3]! * hw;
    if (i) g.lineTo(x, y); else g.moveTo(x, y);
  }
  const e = (n - 1) * 5;
  const end = Math.atan2(r[e + 3]!, r[e + 2]!);
  g.arc(r[e]!, r[e + 1]!, r[e + 4]! / 2, end, end - Math.PI, true);
  for (let i = n - 1; i >= 0; i--) {
    const o = i * 5, hw = r[o + 4]! / 2;
    g.lineTo(r[o]! - r[o + 2]! * hw, r[o + 1]! - r[o + 3]! * hw);
  }
  const start = Math.atan2(r[3]!, r[2]!);
  g.arc(r[0]!, r[1]!, r[4]! / 2, start + Math.PI, start, true);
  g.closePath();
}

const fmt = (v: number) => String(Math.round(v * 100) / 100);

/** The same outline as SVG path data; both round ends are counter-clockwise half arcs. */
export function strokePathData(r: Float32Array): string {
  const n = r.length / 5;
  if (n === 1) {
    const rad = r[4]! / 2;
    return `M${fmt(r[0]! - rad)} ${fmt(r[1]!)}a${fmt(rad)} ${fmt(rad)} 0 1 0 ${fmt(rad * 2)} 0a${fmt(rad)} ${fmt(rad)} 0 1 0 ${fmt(-rad * 2)} 0Z`;
  }
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const o = i * 5, hw = r[o + 4]! / 2;
    out.push(`${i ? "L" : "M"}${fmt(r[o]! + r[o + 2]! * hw)} ${fmt(r[o + 1]! + r[o + 3]! * hw)}`);
  }
  const e = (n - 1) * 5, he = r[e + 4]! / 2;
  out.push(`A${fmt(he)} ${fmt(he)} 0 0 0 ${fmt(r[e]! - r[e + 2]! * he)} ${fmt(r[e + 1]! - r[e + 3]! * he)}`);
  for (let i = n - 2; i >= 0; i--) {
    const o = i * 5, hw = r[o + 4]! / 2;
    out.push(`L${fmt(r[o]! - r[o + 2]! * hw)} ${fmt(r[o + 1]! - r[o + 3]! * hw)}`);
  }
  const hs = r[4]! / 2;
  out.push(`A${fmt(hs)} ${fmt(hs)} 0 0 0 ${fmt(r[0]! + r[2]! * hs)} ${fmt(r[1]! + r[3]! * hs)}Z`);
  return out.join("");
}

/** Lines first (one fill per line), then the original image on top at its overlay opacity. */
export function paintLintone(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  settings: LintoneSettings,
  geometry: LintoneGeometry,
  original: { surface: CanvasImageSource; place: Placement; width: number; height: number } | null,
) {
  if (settings.showLines) {
    ctx.fillStyle = settings.lineColor;
    for (const line of geometry.lines) {
      ctx.beginPath();
      for (const stroke of line) traceStroke(ctx, stroke);
      ctx.fill();
    }
  }
  if (settings.showOriginal && original) {
    const { place } = original;
    ctx.save();
    ctx.globalAlpha = settings.originalOpacity / 100;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(original.surface, place.ox, place.oy, original.width * place.f, original.height * place.f);
    ctx.restore();
  }
}
