import { bool, oneOf } from "@earendil-works/pi-roam/v1";
import { reframePlugin } from "./plugin.ts";

/** All UX-reframe features must respect this person's opt-in. */
export const ReframeEnabled = reframePlugin.preference<boolean>("enabled", {
	version: 1,
	schema: bool(),
	default: false,
});

export const themes = ["elanor", "eink", "smeidu", "pineapple"] as const;
export type ThemeId = (typeof themes)[number];

/** Separate from pi.chrome.theme: UX-reframe palettes never overwrite the native colour scheme. */
export const ReframeTheme = reframePlugin.preference<ThemeId>("ui-theme", {
	version: 1,
	schema: oneOf(...themes),
	default: "elanor",
});
