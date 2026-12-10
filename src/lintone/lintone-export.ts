import type { ToolcraftProductExportRenderer, ToolcraftProductSvgExportRenderer } from "@/toolcraft/runtime";

import { buildGeometry, paintLintone, placeImage, strokePathData } from "./lintone-engine";
import { exportPass } from "./lintone-pipeline";
import { readLintoneSettings } from "./lintone-settings";
import { cachedImage, imageFields, imageSource, imageSurface } from "./lintone-source";

const round = (v: number) => Math.round(v * 100) / 100;
const NOT_READY = "The image is still loading. Try the export again in a moment.";

/** Same lines as the preview, built for the export frame and drawn into the runtime's 2D context. */
export const lintoneRasterExport: ToolcraftProductExportRenderer = {
  baseFileName: "lintone",
  async renderFrame({ context, frame, state, rendererPipeline, signal }) {
    const render = () => {
      signal.throwIfAborted();
      const settings = readLintoneSettings(state.values);
      const source = imageSource(state.mediaAssets);
      const image = cachedImage(source);
      if (source && !image) throw new Error(NOT_READY);
      const fields = image ? imageFields(image.key) : null;
      const surface = image ? imageSurface(image.key) : undefined;
      const geometry = buildGeometry(settings, fields, frame.width, frame.height);
      context.save();
      context.translate(frame.x, frame.y);
      context.beginPath();
      context.rect(0, 0, frame.width, frame.height);
      context.clip();
      paintLintone(context, settings, geometry, image && surface
        ? { surface, width: image.width, height: image.height, place: placeImage(image.width, image.height, frame.width, frame.height, settings.scale) }
        : null);
      context.restore();
      signal.throwIfAborted();
    };
    if (rendererPipeline) await rendererPipeline.runPass(exportPass, undefined, render);
    else render();
  },
};

const SVG_NS = "http://www.w3.org/2000/svg";
const CLIP_ID = "lintone-frame";

/**
 * Editable vector frame: one filled <path> per line, every stroke an outline with round ends,
 * clipped to the canvas. The original-image overlay is not part of the vector output.
 */
export const lintoneSvgExport: ToolcraftProductSvgExportRenderer = {
  baseFileName: "lintone",
  renderFrame({ container, frame, state, signal }) {
    signal.throwIfAborted();
    const settings = readLintoneSettings(state.values);
    const source = imageSource(state.mediaAssets);
    const image = cachedImage(source);
    if (source && !image) throw new Error(NOT_READY);
    const geometry = buildGeometry(settings, image ? imageFields(image.key) : null, frame.width, frame.height);
    const doc = container.ownerDocument;
    const root = doc.createElementNS(SVG_NS, "g");
    root.setAttribute("data-lintone-lines", "true");
    root.setAttribute("transform", `translate(${round(frame.x)} ${round(frame.y)})`);
    const defs = doc.createElementNS(SVG_NS, "defs");
    const clip = doc.createElementNS(SVG_NS, "clipPath");
    clip.setAttribute("id", CLIP_ID);
    const box = doc.createElementNS(SVG_NS, "rect");
    box.setAttribute("width", String(round(frame.width)));
    box.setAttribute("height", String(round(frame.height)));
    clip.append(box);
    defs.append(clip);
    root.append(defs);
    if (settings.showLines) {
      const group = doc.createElementNS(SVG_NS, "g");
      group.setAttribute("fill", settings.lineColor);
      group.setAttribute("clip-path", `url(#${CLIP_ID})`);
      for (const line of geometry.lines) {
        signal.throwIfAborted();
        const path = doc.createElementNS(SVG_NS, "path");
        path.setAttribute("d", line.map(strokePathData).join(""));
        group.append(path);
      }
      root.append(group);
    }
    container.append(root);
  },
};
