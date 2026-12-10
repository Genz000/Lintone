import type { ToolcraftEnvelopePerformanceConfig, ToolcraftPerformanceFixtureAdapter } from "@/toolcraft/runtime";

import { lintonePipeline } from "./lintone-pipeline";
import { SOURCE_MAX_EDGE } from "./lintone-source";

const numeric = (dimensionId: string): ToolcraftPerformanceFixtureAdapter => ({ dimensionId, apply: (value) => value, observe: (value) => Number(value) });
const resolutionValues: Record<string, number> = { "2k": 2048, "4k": 4096, "8k": 8192 };

export const lintonePerformanceModel = {
  usesCustomRenderer: true,
  rendererStrategy: "canvas-2d",
  rendererPipeline: lintonePipeline,
  scenarios: [],
  rendererTechnique: {
    sourceRepresentation: "image-media",
    productRepresentation: "vector",
    previewRenderer: "canvas-2d",
    exportRenderer: "svg",
    rendererStrategy: "canvas-2d",
    previewExportDifferenceReason: "Preview and PNG fill the same stroke outlines with Canvas 2D; SVG export writes those outlines as one path per line.",
    whyNotAlternativeStrategies: [
      "An SVG DOM preview would rebuild hundreds of long paths on every slider move.",
      "WebGL would need the variable-width outlines triangulated and gains little for a few hundred filled paths.",
    ],
    fidelityRisks: [
      "Very tight bends at large bulge can fold a stroke outline onto itself; the fold is filled, as in the preview.",
    ],
    performanceRisks: [
      "Cost grows with canvas area divided by line spacing; very small spacing on a large canvas raises the sample count.",
    ],
    layers: [
      { id: "lines", kind: "product-foreground", content: ["geometry", "dense-pattern", "bitmap-media"], renderer: "canvas-2d", primitiveCount: "high", exportMode: "included", uiSelector: '[data-testid="lintone-output"]' },
    ],
  },
  workloadEnvelope: {
    dimensions: [
      { id: "sourcePixels", unit: "source pixels", source: { kind: "schema-target", target: "source.image" }, mapping: "area", defaultValue: SOURCE_MAX_EDGE * SOURCE_MAX_EDGE, interactiveMax: SOURCE_MAX_EDGE * SOURCE_MAX_EDGE, batchMax: SOURCE_MAX_EDGE * SOURCE_MAX_EDGE },
      { id: "lineSamples", unit: "line samples", source: { kind: "external-input", id: "line-samples" }, mapping: "direct", defaultValue: 250000, interactiveMax: 1200000, batchMax: 4000000 },
      { id: "pixels", unit: "backing pixels", source: { kind: "external-input", id: "canvas-backing" }, mapping: "area", defaultValue: 2400 * 2400, interactiveMax: 4096 * 4096, batchMax: 4096 * 4096 },
      { id: "resolution", unit: "long-edge pixels", source: { kind: "schema-target", target: "export.image.resolution" }, mapping: "area", defaultValue: 4096, batchMax: 8192 },
    ],
  },
  fixtureAdapters: {
    dimensions: {
      sourcePixels: numeric("sourcePixels"),
      lineSamples: numeric("lineSamples"),
      pixels: numeric("pixels"),
      resolution: {
        dimensionId: "resolution", kind: "exhaustive-discrete",
        domain: { kind: "schema-options", target: "export.image.resolution", optionValues: ["2k", "4k", "8k"] },
        entries: Object.entries(resolutionValues).map(([appliedValue, value]) => ({ appliedValue, value })),
        apply: (value) => Object.keys(resolutionValues).find((key) => resolutionValues[key] === value)!,
        observe: (value) => resolutionValues[String(value)]!,
      },
    },
  },
} as const satisfies ToolcraftEnvelopePerformanceConfig;
