import type {
  ToolcraftControlSectionInventoryEntry, ToolcraftProductReadiness, ToolcraftTransferMode,
} from "../app/acceptance/types";

import {
  breakupTargets, displayTargets, IMAGE_TARGET, lineTargets, sourceTargets, toneTargets, warpTargets, waveTargets,
} from "./lintone-settings";

/** The parts of the user's requests in this session that define the product, verbatim. */
export const ORIGINAL_REQUEST_TEXT =
  "Build a single-file interactive web app (HTML, CSS, JavaScript using HTML5 Canvas and/or SVG export) that creates a \"Warped Halftone Line Art\" effect from an uploaded image (supporting transparent PNGs/cutouts). [...] Image upload + drag-and-drop + a built-in sample/demo shape fallback if no image is uploaded yet. [...] Show Original Overlay toggle + Background Color picker + Export PNG and Export SVG buttons. [...] i want you to use in the ui craftool";
const SESSION_REF = "/Users/nader/.claude/projects/-Users-nader-Desktop-Claudio/5bbc07e5-77c6-4a6a-9829-b15acd2b38f5.jsonl";

export const lintoneTransferMode: ToolcraftTransferMode = {
  mode: "new-toolcraft-app",
  referenceInputs: [],
  animationIntent: { mode: "none" },
};

export const lintoneSectionInventory = [
  {
    id: "runtime.setup", title: "Settings", entityId: "background", entity: "Output background",
    targets: ["export.includeBackground", "appearance.background"],
    groupingReason: "One output background; runtime relocates this source pair into Settings.",
    finiteSelectors: [{ target: "export.includeBackground", role: "parameter", reason: "Controls background visibility and PNG/SVG transparency; the colour stays editable in both states." }],
  },
  {
    id: "image", title: "Image", entityId: "image", entity: "Source image", targets: [IMAGE_TARGET],
    groupingReason: "The picture the lines are drawn from; the runtime gives the uploader its own block.",
    finiteSelectors: [],
  },
  {
    id: "source", title: "Source", entityId: "source", entity: "Image placement and reading", targets: [...sourceTargets],
    groupingReason: "The image's size in the canvas and how it is read into line widths and warp.",
    finiteSelectors: [
      { target: "source.warpFrom", role: "parameter", reason: "Only changes which map bends the lines." },
      { target: "source.invert", role: "parameter", reason: "Only swaps which tones get thick lines." },
    ],
  },
  {
    id: "lines", title: "Lines", entityId: "lines", entity: "Line grid", targets: [...lineTargets],
    groupingReason: "Direction, spacing, width and colour of the parallel lines.",
    finiteSelectors: [],
  },
  {
    id: "tone", title: "Tone", entityId: "tone", entity: "Tone mapping", targets: [...toneTargets],
    groupingReason: "How image brightness turns into line width.",
    finiteSelectors: [],
  },
  {
    id: "warp", title: "Warp", entityId: "warp", entity: "Subject warp", targets: [...warpTargets],
    groupingReason: "How the lines bend around the subject.",
    finiteSelectors: [
      { target: "warp.mode", role: "branch", affectedTargets: [], reason: "Flat hides Bulge, Softness and Bend image; Relief and Lens show them." },
      { target: "warp.distort", role: "parameter", reason: "Only changes where the image is sampled." },
    ],
  },
  {
    id: "waves", title: "Waves", entityId: "waves", entity: "Line waves", targets: [...waveTargets],
    groupingReason: "The sine wave added to every line.",
    finiteSelectors: [],
  },
  {
    id: "breakup", title: "Breakup", entityId: "breakup", entity: "Line breakup", targets: [...breakupTargets],
    groupingReason: "Gaps that break lines into dashes and dots.",
    finiteSelectors: [],
  },
  {
    id: "display", title: "Display", entityId: "display", entity: "Visible layers", targets: [...displayTargets],
    groupingReason: "Which of the line art and the original image are shown.",
    finiteSelectors: [
      { target: "display.lines", role: "parameter", reason: "Shows or hides the line art." },
      { target: "display.original", role: "branch", affectedTargets: [], reason: "On shows the original image and its Opacity." },
    ],
  },
  {
    id: "runtime.image-export", title: "Image Export", entityId: "image-export", entity: "Still image output",
    targets: ["export.image.format", "export.image.resolution"], groupingReason: "Runtime-owned still format (PNG, JPG or SVG) and raster resolution govern one exported artifact.",
    finiteSelectors: [
      { target: "export.image.format", role: "branch", affectedTargets: [], reason: "Selects PNG, JPG or editable SVG; SVG hides the raster resolution." },
      { target: "export.image.resolution", role: "parameter", reason: "Selects the raster long-edge pixel size." },
    ],
  },
] as const satisfies readonly ToolcraftControlSectionInventoryEntry[];

const panelProperty = (target: string) => ({
  id: `${target}-property`, target, capability: "property-edit" as const, surface: "panel" as const,
  selectionScope: { mode: "global" as const },
  evidence: { source: "user-request" as const, detail: "The request lists every setting as a slider, toggle or picker in a controls panel." },
  reason: "A global setting of the whole line art with no selected entity.",
  alternative: { surface: "canvas" as const, reason: "Canvas handles would cover the line art being judged and have no spatial meaning for these values." },
});

export const lintoneReadiness: ToolcraftProductReadiness = {
  mode: "product",
  productName: "Lintone",
  productSummary: "Warped halftone line art: parallel lines bend around the subject of an image and thicken in its dark areas, with waves, breakup, an original-image overlay and PNG or editable SVG export.",
  requestedBehavior: ORIGINAL_REQUEST_TEXT,
  exportIntent: {
    image: { mode: "toolcraft-default" },
    svg: {
      mode: "user-requested",
      evidence: { source: "user-message", messageRef: SESSION_REF, messageText: ORIGINAL_REQUEST_TEXT, quote: "Export PNG and Export SVG buttons" },
    },
    video: { mode: "not-requested" },
  },
  viewInteraction: { mode: "non-spatial", reason: "The output is flat 2D line art with no camera or 3D scene." },
  interactionOwnership: [
    {
      id: "source.image-collection", target: IMAGE_TARGET, capability: "collection-edit", surface: "panel",
      evidence: { source: "user-request", detail: "The request asks for image upload with drag and drop." },
      reason: "Uploading and removing the image is file management, not spatial editing.",
      alternative: { surface: "canvas", reason: "Upload chrome on the canvas would cover the line art." },
    },
    ...[...sourceTargets, ...lineTargets, ...toneTargets, ...warpTargets, ...waveTargets, ...breakupTargets, ...displayTargets].map(panelProperty),
  ],
} as ToolcraftProductReadiness;
