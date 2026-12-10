import { defineToolcraftPerformance, deriveToolcraftPerformancePaths, type ToolcraftPerformanceScenario } from "@/toolcraft/runtime";

import { lintonePerformanceModel } from "../lintone/lintone-performance-model";
import { appSchema } from "./app-schema";

export const lintonePerformancePaths = deriveToolcraftPerformancePaths(appSchema, lintonePerformanceModel);

export const appPerformance = defineToolcraftPerformance({
  ...lintonePerformanceModel,
  scenarios: lintonePerformancePaths.map((path, index): ToolcraftPerformanceScenario => ({
    id: `lintone-path-${index}`, pathId: path.id, coversTargets: path.targets, interaction: path.interaction,
    automated: true, automatedTestName: "lintone render plan has valid derived paths and fixtures",
    browser: true, browserTestName: `browser perf: toolcraft path ${path.id}`,
    expectedObservable: "The line-art preview, viewport or decoded artifact reflects the exact applied operation.",
    fixture: "Compiled reachable line-art workload", uiSelector: '[data-testid="lintone-output"]',
    ...(path.interaction === "export" ? { actionValue: "export.png", controlLabel: "Export PNG", completionEvidence: "download" as const } : {}),
  } as ToolcraftPerformanceScenario)),
});
