import type { ToolcraftComponentAcceptance } from "./acceptance/types";
import { lintoneAcceptance } from "../lintone/lintone-acceptance";
import { lintoneReadiness, lintoneSectionInventory, lintoneTransferMode } from "../lintone/lintone-inventory";

export const appTransferMode = lintoneTransferMode;

export const appProductReadiness = lintoneReadiness;

export const appAcceptance: readonly ToolcraftComponentAcceptance[] = lintoneAcceptance;

// Product entries use the same explicit stable section IDs as appSchema.
export const appControlSectionInventory = lintoneSectionInventory;
