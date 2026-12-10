import { registerToolcraftRendererPipeline, type ToolcraftRendererPipelinePassContract } from "@/toolcraft/runtime";

import type { LintoneImage } from "./lintone-source";
import {
  breakupTargets, displayTargets, IMAGE_TARGET, lineTargets, sourceTargets, toneTargets, warpTargets, waveTargets,
} from "./lintone-settings";

const STAGE = {
  kind: "intrinsic",
  reason: "The lines are generated to fill the canvas frame; strokes leaving the frame are clipped by it, so nothing is drawn outside.",
} as const;

const canvasTargets = ["canvas.size.width", "canvas.size.height"];
const sourceInputs = [IMAGE_TARGET];
export const frameTargets = [
  ...sourceTargets, ...lineTargets, ...toneTargets, ...warpTargets, ...waveTargets, ...breakupTargets, ...displayTargets,
] as string[];
const frameInputs = [...frameTargets, ...canvasTargets];
const finiteTargets = ["source.warpFrom", "source.invert", "warp.mode", "warp.distort", "display.lines", "display.original"];

export const lintonePipeline = registerToolcraftRendererPipeline<{
  source: ToolcraftRendererPipelinePassContract<LintoneImage | null>;
  frame: ToolcraftRendererPipelinePassContract<string>;
  export: ToolcraftRendererPipelinePassContract<void>;
}>()({
  runtimeId: "lintone-v1",
  passes: [
    {
      id: "source", kind: "preprocess", inputs: sourceInputs, invalidatedBy: sourceInputs, cacheKey: ["resources"],
      runsOn: "main", output: "intermediate", quality: "full", sceneBounds: STAGE,
      cost: { dimensions: ["sourcePixels"], relationship: "linear", frequency: "discrete" },
      lifecycle: { cache: "memoized", resourceScope: "source" },
    },
    {
      id: "frame", kind: "composite", inputs: frameInputs, invalidatedBy: frameInputs, cacheKey: ["frame"],
      runsOn: "main", output: "preview", quality: "full", sceneBounds: STAGE,
      cost: { dimensions: ["lineSamples", "pixels"], relationship: "linear", frequency: "frame" },
      lifecycle: { cache: "memoized", resourceScope: "renderer" },
    },
    {
      id: "export", kind: "export", inputs: [...sourceInputs, ...frameInputs, "export.image.resolution", "export.image.format"],
      invalidatedBy: ["export.image", "export.svg"], runsOn: "export-only", output: "export", quality: "export",
      cost: { dimensions: ["lineSamples", "resolution"], relationship: "linear", frequency: "batch" },
      lifecycle: { cache: "none", resourceScope: "call" },
    },
  ],
  interactionInvalidation: [
    { interaction: "initial-render", targets: ["canvas"], invalidates: ["source", "frame"] },
    { interaction: "media-import", targets: [IMAGE_TARGET], invalidates: ["source", "frame"], mustNotInvalidate: [] },
    { interaction: "control-drag", targets: frameTargets.filter((t) => !finiteTargets.includes(t) && t !== "lines.color"), invalidates: ["frame"], mustNotInvalidate: ["source"] },
    { interaction: "control-change", targets: [...frameTargets, ...canvasTargets], invalidates: ["frame"], mustNotInvalidate: ["source"] },
    {
      interaction: "control-change",
      targets: ["appearance.background", "export.includeBackground", "canvas.infinity", "canvas.workspaceBackground",
        "export.image.format", "export.image.resolution"],
      invalidates: [], mustNotInvalidate: ["source", "frame"],
    },
    { interaction: "viewport-drag", targets: ["canvas"], invalidates: [], mustNotInvalidate: ["source", "frame"] },
    // Zoom changes the supersampled backing resolution once the gesture ends.
    { interaction: "viewport-zoom", targets: ["canvas"], invalidates: ["frame"], mustNotInvalidate: ["source"] },
    { interaction: "export", targets: ["export.image", "export.svg"], invalidates: ["export"], mustNotInvalidate: ["source", "frame"] },
  ],
});

export const sourcePass = lintonePipeline.getPass("source");
export const framePass = lintonePipeline.getPass("frame");
export const exportPass = lintonePipeline.getPass("export");
