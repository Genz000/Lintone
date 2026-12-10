import { getToolcraftFiniteArtboardRect } from "@/toolcraft/runtime";
import { composeToolcraftApp } from "@/toolcraft/runtime/react";

import { LintoneCanvas } from "../lintone/LintoneCanvas";
import { lintoneRasterExport, lintoneSvgExport } from "../lintone/lintone-export";
import { lintonePipeline } from "../lintone/lintone-pipeline";
import { appSchema } from "./app-schema";

export const appComposition = composeToolcraftApp(appSchema, {
  scene: {
    canvasContent: <LintoneCanvas />,
    renderDefaultCanvasMedia: false,
    sceneBoundsProvider: ({ state }) => [getToolcraftFiniteArtboardRect(state.canvas.size)],
    rasterFrameRenderer: lintoneRasterExport,
    vectorFrameRenderer: lintoneSvgExport,
  },
  renderer: { pipelineRegistration: lintonePipeline },
});
