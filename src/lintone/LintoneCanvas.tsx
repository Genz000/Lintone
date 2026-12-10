import { useEffect, useLayoutEffect, useMemo, useRef } from "react";

import {
  useToolcraftDispatch, useToolcraftMediaPresentationUrls, useToolcraftPipelinePass, useToolcraftProductSceneFrame,
  useToolcraftSelector, useToolcraftViewportInteractionActive,
} from "@/toolcraft/runtime/react";

import { buildGeometry, paintLintone, placeImage } from "./lintone-engine";
import { framePass, sourcePass } from "./lintone-pipeline";
import { backingScale, readLintoneSettings } from "./lintone-settings";
import { imageFields, imageSource, imageSurface, loadImage, sourceKey, type LintoneImage } from "./lintone-source";
import styles from "./lintone.module.css";

export function LintoneCanvas() {
  const frame = useToolcraftProductSceneFrame();
  const values = useToolcraftSelector((state) => state.values);
  const media = useToolcraftSelector((state) => state.mediaAssets);
  const zoom = useToolcraftSelector((state) => state.canvas.zoom);
  const dispatch = useToolcraftDispatch();
  const viewportActive = useToolcraftViewportInteractionActive();
  const settings = useMemo(() => readLintoneSettings(values), [values]);

  // The runtime restores a collapsed panel from the last visit; Lintone always opens with its controls in view.
  const controlsPanel = useToolcraftSelector((state) => state.panels.controls);
  const panelOpened = useRef(false);
  useEffect(() => {
    if (panelOpened.current) return;
    panelOpened.current = true;
    if (controlsPanel.collapsed || controlsPanel.hidden) {
      dispatch({ type: "panels.update", panelId: "controls", patch: { collapsed: false, hidden: false } });
    }
  }, [controlsPanel, dispatch]);

  const source = useMemo(() => imageSource(media), [media]);
  const urls = useToolcraftMediaPresentationUrls(media);
  const url = source ? urls.get(source.id) : undefined;
  const key = source && url ? sourceKey(source) : "none";
  const loaded = useToolcraftPipelinePass(sourcePass, { resources: key }, () => (source && url ? loadImage(source, url) : null));
  const image = loaded.status === "success" ? (loaded.result as LintoneImage | null) : null;

  const rect = frame.kind === "ready" ? frame.rect : null;
  const fields = image ? imageFields(image.key) : null;
  const geometry = useMemo(
    () => buildGeometry(settings, fields, rect?.width ?? 0, rect?.height ?? 0),
    [settings, fields, rect?.width, rect?.height],
  );

  // Backing follows the on-screen size at 2x; during a pan/zoom gesture the previous resolution is kept.
  const heldScale = useRef(0);
  const liveScale = rect ? backingScale(rect.width, rect.height, zoom / 100, globalThis.devicePixelRatio || 1) : 0;
  if (!viewportActive || !heldScale.current) heldScale.current = liveScale;
  const scale = heldScale.current;
  const backingW = rect ? Math.round(rect.width * scale) : 0;
  const backingH = rect ? Math.round(rect.height * scale) : 0;
  const frameKey = `${backingW}x${backingH}#${rect?.width}x${rect?.height}#${image?.key ?? ""}#${JSON.stringify(settings)}`;
  const drawn = useToolcraftPipelinePass(framePass, { frame: frameKey }, () => frameKey);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !rect || !backingW || !backingH) return;
    if (canvas.width !== backingW) canvas.width = backingW;
    if (canvas.height !== backingH) canvas.height = backingH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, backingW, backingH);
    const k = backingW / rect.width;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    const surface = image ? imageSurface(image.key) : undefined;
    const original = image && surface
      ? { surface, width: image.width, height: image.height, place: placeImage(image.width, image.height, rect.width, rect.height, settings.scale) }
      : null;
    paintLintone(ctx, settings, geometry, original);
  }, [settings, geometry, image, backingW, backingH, rect?.width, rect?.height]);

  if (!rect) return null;
  return (
    <canvas
      ref={canvasRef}
      className={styles.output}
      data-testid="lintone-output"
      data-toolcraft-product-output=""
      data-frame-ready={drawn.status === "success" ? "true" : "false"}
      data-image-ready={image ? "true" : "false"}
      data-strokes={geometry.strokes}
      aria-label="Line art preview"
    />
  );
}
