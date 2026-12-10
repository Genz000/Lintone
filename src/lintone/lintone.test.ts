import { describe, expect, it } from "vitest";

import { breakupNoise, buildGeometry, placeImage, simplify, strokePathData, type LintoneFields } from "./lintone-engine";
import { lintoneDefaults, readLintoneSettings } from "./lintone-settings";

const base = readLintoneSettings({});

/** A dark disc on a transparent square. */
function discFields(size = 200): LintoneFields {
  const n = size * size;
  const fields: LintoneFields = { key: `disc-${size}`, width: size, height: size, lum: new Float32Array(n), alpha: new Float32Array(n), hasAlpha: true };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const inside = Math.hypot(x - size / 2, y - size / 2) < size * 0.35;
      fields.lum[y * size + x] = 0.1;
      fields.alpha[y * size + x] = inside ? 1 : 0;
    }
  }
  return fields;
}

describe("lintone settings", () => {
  it("falls back to the defaults, with no base line", () => {
    expect(base.spacing).toBe(lintoneDefaults.spacing);
    expect(base.base).toBe(0);
    expect(base.mode).toBe("relief");
  });
});

describe("lintone geometry", () => {
  it("draws nothing without an image", () => {
    expect(buildGeometry(base, null, 400, 400).strokes).toBe(0);
  });

  it("draws strokes only over the subject when the base line is 0", () => {
    const geometry = buildGeometry({ ...base, crumble: 0, mode: "flat" }, discFields(), 400, 400);
    expect(geometry.strokes).toBeGreaterThan(10);
    for (const line of geometry.lines) {
      for (const stroke of line) {
        for (let i = 0; i < stroke.length; i += 5) {
          expect(Math.hypot(stroke[i]! - 200, stroke[i + 1]! - 200)).toBeLessThan(400 * 0.35 + 12);
        }
      }
    }
  });

  it("lifts lines over the subject in Relief mode", () => {
    const flat = buildGeometry({ ...base, crumble: 0, mode: "flat" }, discFields(), 400, 400);
    const relief = buildGeometry({ ...base, crumble: 0, mode: "relief", bulge: 30 }, discFields(), 400, 400);
    const topY = (g: typeof flat) => Math.min(...g.lines.flat().map((s) => s[1]!));
    expect(topY(relief)).toBeLessThan(topY(flat));
  });

  it("fits the image inside the frame", () => {
    expect(placeImage(200, 100, 400, 400, 100)).toEqual({ f: 2, ox: 0, oy: 100 });
  });
});

describe("lintone helpers", () => {
  it("keeps both ends and drops points on a straight run", () => {
    const xs = [0, 1, 2, 3, 4, 5], ys = [0, 0, 0, 0, 0, 0], ws = [1, 1, 1, 1, 1, 1];
    expect(simplify(xs, ys, ws, 0, 5)).toEqual([0, 5]);
  });

  it("writes a closed outline with two round ends", () => {
    const d = strokePathData(new Float32Array([0, 0, 0, 1, 2, 10, 0, 0, 1, 2]));
    expect(d.startsWith("M")).toBe(true);
    expect(d.match(/A/g)).toHaveLength(2);
    expect(d.endsWith("Z")).toBe(true);
  });

  it("keeps breakup noise inside 0…1", () => {
    for (let i = 0; i < 200; i++) {
      const v = breakupNoise(i * 0.37, 5, 7);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
  });
});
