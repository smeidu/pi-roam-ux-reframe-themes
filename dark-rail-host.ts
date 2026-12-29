import { LinkBase, useRegistry } from "@earendil-works/pi-roam/v1/web";
import { HostNeedsSeparateBar, Theme } from "@earendil-works/pi-roam/v1/web/chrome";
import { usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { useLayoutEffect, useRef } from "react";

type Scheme = "system" | "light" | "dark";
type Channel = { postMessage(message: unknown): void };

// The machine switcher is outside the page. Use only the host bridge v1
// appearance message; Pi owns the handshake and the stored preference.
function appearanceChannel(native: boolean, base: string | null | undefined) {
	if (native) {
		const host = window as Window & {
			webkit?: { messageHandlers?: { piHost?: Channel } };
			chrome?: { webview?: Channel };
		};
		const channel = host.webkit?.messageHandlers?.piHost ?? host.chrome?.webview;
		if (typeof channel?.postMessage === "function") return channel;
	}
	// LinkBase is validated by Pi against the origin of the framing host.
	if (!base || window.parent === window) return;
	const origin = new URL(base).origin;
	return {
		postMessage(message: unknown) {
			window.parent.postMessage({ channel: "pi-host", message }, origin);
		},
	};
}

export function DarkRailHost() {
	const native = useRegistry(HostNeedsSeparateBar) === true;
	const base = useRegistry(LinkBase);
	const [scheme] = usePreference(Theme);
	const restore = useRef(scheme);

	const reapply = useRef<() => void>(undefined);
	useLayoutEffect(() => {
		const channel = appearanceChannel(native, base);
		if (!channel) return;
		const root = document.documentElement;
		const send = (preference: Scheme) => channel.postMessage({ kind: "appearance", version: 1, preference });
		let frame = 0;
		const refresh = () => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(() => {
				// Pi publishes this property only once the host has answered hello.
				if (!root.style.getPropertyValue("--titlebar-area-height")) return;
				send("dark");
				root.setAttribute("data-rf-dark-host", "");
			});
		};
		const appHello = (e: Event) => {
			if ((e as CustomEvent).detail?.kind === "hello") refresh();
		};
		const shellHello = (e: MessageEvent) => {
			if (
				e.source === window.parent &&
				base &&
				e.origin === new URL(base).origin &&
				e.data?.channel === "pi-host" &&
				e.data.message?.kind === "hello"
			)
				refresh();
		};
		if (native) window.addEventListener("pi-host", appHello);
		else window.addEventListener("message", shellHello);
		reapply.current = refresh;
		refresh();
		return () => {
			reapply.current = undefined;
			cancelAnimationFrame(frame);
			window.removeEventListener("pi-host", appHello);
			window.removeEventListener("message", shellHello);
			if (root.hasAttribute("data-rf-dark-host")) {
				root.removeAttribute("data-rf-dark-host");
				send(restore.current);
			}
		};
	}, [native, base]);

	// Pi sends the underlying preference on change. Reapply after that
	// update, and restore the latest choice, not the one at mount.
	useLayoutEffect(() => {
		restore.current = scheme;
		reapply.current?.();
	}, [scheme]);
	return null;
}
