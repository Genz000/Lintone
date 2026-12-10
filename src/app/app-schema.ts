import { defineToolcraft, imageExportModule, mediaSourceModule, svgExportModule } from "@/toolcraft/runtime";

import {
  backgroundControls, breakupControls, imageControls, displayControls, lineControls, sourceControls, toneControls, warpControls, waveControls,
} from "../lintone/lintone-controls";
import { SAMPLE_DATA_URL } from "../lintone/lintone-sample";
import { IMAGE_TARGET } from "../lintone/lintone-settings";
import appDefaults from "./app-defaults.json" with { type: "json" };
import { appIdentity } from "./app-identity";

export const appSchema = defineToolcraft({
  defaults: appDefaults,
  base: {
    canvas: {
      enabled: true,
      upload: true,
      size: { width: 1400, height: 1400, unit: "px" },
      sizing: { mode: "editable-output" },
    },
    identity: appIdentity,
    media: {
      defaultAssets: [
        {
          id: "sample-spheres", assetKind: "image", dataUrl: SAMPLE_DATA_URL, fileName: "sample-spheres.png", mimeType: "image/png",
          sourceTarget: IMAGE_TARGET, ingressPolicy: "prepared-source", position: { x: 0, y: 0 }, sourceSize: { width: 800, height: 800, unit: "px" },
        },
      ],
    },
    panels: {
      controls: {
        sections: [
          { id: "runtime.setup", title: "Settings", controls: backgroundControls },
          { id: "image", title: "Image", controls: imageControls },
          { id: "source", title: "Source", controls: sourceControls },
          { id: "lines", title: "Lines", controls: lineControls },
          { id: "tone", title: "Tone", controls: toneControls },
          { id: "warp", title: "Warp", controls: warpControls },
          { id: "waves", title: "Waves", controls: waveControls },
          { id: "breakup", title: "Breakup", controls: breakupControls },
          {
            id: "display", title: "Display", controls: displayControls,
            layoutGroups: [{ layout: "inline", columns: 2, controls: ["lines", "original"] }],
          },
        ],
        title: "Controls",
      },
    },
    toolbar: {
      history: true,
      radar: true,
      theme: true,
      zoom: true,
    },
  },
  modules: [
    mediaSourceModule(),
    imageExportModule(),
    svgExportModule(),
  ],
});
