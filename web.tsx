import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { ErrorLine, pageHold, SwitchRow, useAction } from "@earendil-works/pi-roam/v1/web";
import { messages as chrome } from "@earendil-works/pi-roam/v1/web/chrome";
import { type PreferenceControlProps, preferenceView, usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { useLayoutEffect } from "react";
import { ChatVisibility } from "./chat-visibility.tsx";
import { ReframeEnabled, ReframeTheme } from "./contract.ts";
import { DarkRailHost } from "./dark-rail-host.ts";
import { messages } from "./messages.ts";
import { compactModelLabels } from "./model-label.ts";
import { installMoreMenus } from "./more-menus.tsx";
import { PineappleShore } from "./pineapple-shore.tsx";
import { installSmeiduDesktop } from "./smeidu-desktop.ts";
import { ThemePicker } from "./theme-picker.tsx";
import "./reframe.css";
import "./pineapple.css";
import "./smeidu-desktop.css";

export default defineFacet((_host, self) => {
	self.contribute(Translations, messages.translations);
	preferenceView(self, {
		preference: ReframeEnabled,
		group: chrome.message("appearance"),
		title: messages.message("title"),
		description: messages.message("description"),
		component: ReframeSwitch,
	});
	preferenceView(self, {
		preference: ReframeTheme,
		group: chrome.message("appearance"),
		title: messages.message("uiTheme"),
		description: messages.message("themeNote"),
		component: ThemePicker,
	});

	installMoreMenus(self);
	pageHold(self, ReframeAppearance);
});

function ReframeSwitch({ label, description }: PreferenceControlProps) {
	const [enabled, setEnabled] = usePreference(ReframeEnabled);
	const save = useAction();
	return (
		<>
			<SwitchRow
				label={label}
				description={description}
				checked={enabled}
				disabled={save.pending}
				data={{ "data-reframe-switch": "" }}
				onChange={(on) => save.run((ctx) => setEnabled(on, ctx))}
			/>
			{save.error === undefined ? null : (
				<li>
					<ErrorLine text={save.error} />
				</li>
			)}
		</>
	);
}

// Keep the page in sync even with Preferences closed. Remove our styles on unload.
function ReframeAppearance() {
	const [enabled] = usePreference(ReframeEnabled);
	const [theme] = usePreference(ReframeTheme);
	useLayoutEffect(() => {
		const root = document.documentElement;
		root.toggleAttribute("data-smeidu-reframe", enabled);
		if (enabled && theme !== "elanor") root.dataset.rfTheme = theme;
		const restoreLabels = enabled ? compactModelLabels() : undefined;
		const restoreSmeiduDesktop = enabled && theme === "smeidu" ? installSmeiduDesktop() : undefined;
		return () => {
			restoreSmeiduDesktop?.();
			restoreLabels?.();
			root.removeAttribute("data-smeidu-reframe");
			delete root.dataset.rfTheme;
		};
	}, [enabled, theme]);
	if (!enabled) return null;
	if (theme === "pineapple")
		return (
			<>
				<DarkRailHost />
				<PineappleShore />
				<ChatVisibility />
			</>
		);
	return theme === "eink" ? <DarkRailHost /> : null;
}
