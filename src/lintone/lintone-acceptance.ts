import type { ToolcraftComponentAcceptance } from "../app/acceptance/types";
import { appSchema } from "../app/app-schema";

import {
  breakupControls, displayControls, lineControls, sourceControls, toneControls, warpControls, waveControls,
} from "./lintone-controls";
import { IMAGE_TARGET } from "./lintone-settings";

type Budget = "standard" | "extended-io";
type Row = ToolcraftComponentAcceptance;

const FOOTER = "actions.output";

const browser = (file: string, testName: string, budget: Budget = "standard") =>
  ({ file: `e2e/${file}.spec.ts` as `e2e/${string}.spec.ts`, testName, budget });

const optionsOf = (control: { options?: readonly { value: string }[] }) => control.options?.map((o) => o.value);

const productControls = {
  ...sourceControls, ...lineControls, ...toneControls, ...warpControls, ...waveControls, ...breakupControls, ...displayControls,
};

const controlRows: Row[] = Object.values(productControls).map((control) => {
  const options = "options" in control ? optionsOf(control) : undefined;
  const target = control.target;
  return {
    id: target, target, kind: "control", componentType: control.type, interactionId: `${target}-property`,
    automated: true, automatedTestName: `lintone parameter ${target}`,
    browser: browser("product-lintone-controls", `browser: lintone parameter ${target}`),
    evidence: "product-output",
    fixture: "Built-in sample image with default settings.",
    userAction: `Change ${control.label} through the real control.`,
    expectedObservable: "The line-art canvas pixels change according to the setting.",
    ...(options ? { optionCoverage: options } : {}),
  } as Row;
});

const runtimeRow = (id: string, target: string, evidence: Row["evidence"], file: string, testName: string, extra: Partial<Row>, budget: Budget = "standard"): Row => ({
  id, target, kind: "runtime", componentType: id, automated: true, automatedTestName: `lintone contract ${id}`,
  browser: browser(file, testName, budget), evidence,
  fixture: "Built-in sample image and real Toolcraft controls.",
  userAction: `Exercise ${id} through the visible UI.`,
  expectedObservable: `The line-art output and runtime workspace implement ${id}.`,
  ...extra,
});

export const lintoneAcceptance: readonly Row[] = [
  {
    id: IMAGE_TARGET, target: IMAGE_TARGET, kind: "control", componentType: "fileDrop", interactionId: "source.image-collection",
    automated: true, automatedTestName: "lintone contract source.image",
    browser: browser("product-lintone-image", "browser: lintone image upload, clear and reset", "extended-io"),
    evidence: "media-lifecycle", mediaLifecycleCoverage: ["upload", "remove", "reset", "default-remove", "default-reset", "rotate", "flip", "transform-output"],
    fixture: "Built-in sample image, then a PNG cutout.",
    userAction: "Remove the sample, use section Reset, upload a PNG cutout, rotate and flip it, then remove it.",
    expectedObservable: "The lines follow the uploaded image and its rotation and flip; the canvas is empty after removal and the sample returns after Reset.",
  },
  ...controlRows,
  {
    ...controlRows[0]!, id: "appearance.background", target: "appearance.background", componentType: "color", interactionId: undefined,
    automatedTestName: "lintone contract appearance.background",
    browser: browser("product-lintone-background", "browser: lintone background color changes output"),
    userAction: "Change Background color.", optionCoverage: undefined,
  },
  runtimeRow("background.output", "export.includeBackground", "product-output", "product-lintone-background",
    "browser: lintone background output follows runtime semantics",
    { kind: "control", componentType: "switch", backgroundOutputCoverage: "all-required-background-output" }),
  {
    id: "export.image.format", target: "export.image.format", kind: "control", componentType: "select",
    automated: true, automatedTestName: "lintone contract export.image.format",
    browser: browser("product-lintone-export", "browser: lintone still export delivers PNG, JPG and SVG", "extended-io"),
    evidence: "exported-bytes", optionCoverage: ["png", "jpg", "svg"],
    fixture: "Built-in sample image.", userAction: "Select each format and export.",
    expectedObservable: "The downloaded file has the selected format; SVG holds one filled path per line.",
  },
  {
    id: "export.image.resolution", target: "export.image.resolution", kind: "control", componentType: "select",
    automated: true, automatedTestName: "lintone contract export.image.resolution",
    browser: browser("product-lintone-export", "browser: lintone still export delivers PNG, JPG and SVG", "extended-io"),
    evidence: "exported-bytes", optionCoverage: ["2k", "4k", "8k"],
    fixture: "Built-in sample image.", userAction: "Select each resolution and export PNG.",
    expectedObservable: "The PNG long edge matches the selected resolution.",
  },
  runtimeRow("export.image", FOOTER, "exported-bytes", "product-lintone-export",
    "browser: lintone still export delivers PNG, JPG and SVG",
    { componentType: "panelActions", actionCoverage: ["export.png"], exportArtifactCoverage: "all-required-image-export-behavior", infinityCanvasCoverage: "scene-bounds-image-export" }, "extended-io"),
  runtimeRow("export.svg", FOOTER, "exported-bytes", "product-lintone-export",
    "browser: lintone still export delivers PNG, JPG and SVG",
    { componentType: "panelActions", actionCoverage: ["export.svg"], exportArtifactCoverage: "all-required-svg-export-behavior", infinityCanvasCoverage: "scene-bounds-svg-export" }, "extended-io"),
  runtimeRow("export.actions", FOOTER, "exported-bytes", "product-lintone-export",
    "browser: lintone footer exports PNG and SVG",
    {
      kind: "control", componentType: "panelActions", actionCoverage: ["export.png", "export.svg"],
      exportArtifactCoverage: ["all-required-image-export-behavior", "all-required-svg-export-behavior"],
    }, "extended-io"),
  runtimeRow("canvas.size", "canvas.size.width", "product-output", "product-lintone-workspace",
    "browser: lintone canvas sizing changes output", {}),
  runtimeRow("canvas.infinity", "canvas.infinity", "viewport-side-effect", "product-lintone-workspace",
    "browser: lintone infinity preserves scene and viewport", { infinityCanvasCoverage: "mode-continuity-and-restoration" }),
  runtimeRow("persistence.reload", "canvas.size.width", "persistence-state", "product-lintone-persistence",
    "browser: lintone restores values and workspace after reload",
    { persistenceCoverage: "reload", persistenceSlices: appSchema.persistence.storage === "localStorage" ? appSchema.persistence.include : [] }, "extended-io"),
];
