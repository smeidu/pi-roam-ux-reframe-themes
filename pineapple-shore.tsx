import { createPortal, Popover, useMessages } from "@earendil-works/pi-roam/v1/web";
import { useEffect, useRef, useState } from "react";
import { messages } from "./messages.ts";
import "./pineapple-shore.css";

// The same chat surfaces that Pineapple paints. Stay out of the transcript’s scrolling rows.
const surfaces = "[data-coding-session] div:has(> [data-transcript]), [data-transcript-session]:has([data-transcript])";

function useShores() {
	const [panes, setPanes] = useState<HTMLElement[]>([]);
	useEffect(() => {
		const scan = () => {
			const next = Array.from(document.querySelectorAll<HTMLElement>(surfaces));
			setPanes((before) =>
				before.length === next.length && before.every((pane, i) => pane === next[i]) ? before : next,
			);
		};
		const observer = new MutationObserver((changes) => {
			// Streamed text, animation and popovers don’t change which chats are mounted.
			for (const { addedNodes, removedNodes } of changes) {
				for (const nodes of [addedNodes, removedNodes]) {
					for (const node of nodes) {
						if (
							node instanceof Element &&
							(node.matches("[data-transcript]") || node.querySelector("[data-transcript]"))
						) {
							scan();
							return;
						}
					}
				}
			}
		});
		scan();
		observer.observe(document.body, { childList: true, subtree: true });
		return () => observer.disconnect();
	}, []);
	return panes;
}

export function PineappleShore() {
	const panes = useShores();
	const [runner, setRunner] = useState<HTMLElement | null>(null);
	const spent = useRef(false);
	useEffect(() => {
		if (!panes.length || spent.current) return;
		const motion = matchMedia("(prefers-reduced-motion: reduce)");
		const colors = matchMedia("(forced-colors: active)");
		let timer: ReturnType<typeof setTimeout>;
		const allowed = () => !document.hidden && !motion.matches && !colors.matches;
		function crossShore() {
			if (!allowed() || spent.current) return;
			const pane = panes.find(
				(p) => p.isConnected && p.getClientRects().length > 0 && getComputedStyle(p).visibility === "visible",
			);
			if (!pane) {
				schedule();
				return;
			}
			spent.current = true;
			setRunner(pane);
		}
		function schedule() {
			clearTimeout(timer);
			if (!allowed()) setRunner(null);
			else if (!spent.current) timer = setTimeout(crossShore, 30000 + Math.random() * 35000);
		}
		schedule();
		document.addEventListener("visibilitychange", schedule);
		motion.addEventListener("change", schedule);
		colors.addEventListener("change", schedule);
		return () => {
			clearTimeout(timer);
			document.removeEventListener("visibilitychange", schedule);
			motion.removeEventListener("change", schedule);
			colors.removeEventListener("change", schedule);
			setRunner(null);
		};
	}, [panes]);

	return panes.map((pane, i) =>
		createPortal(
			<>
				<div data-rf-shore="">
					<Bottle />
				</div>
				{pane === runner && (
					<div className="rf-runway" aria-hidden="true">
						<span
							data-rf-crab=""
							onAnimationEnd={(event) => {
								if (event.animationName === "rf-cross-shore") setRunner(null);
							}}
						>
							<span className="rf-paddler" />
						</span>
					</div>
				)}
			</>,
			pane,
			String(i),
		),
	);
}

function Bottle() {
	const { t } = useMessages(messages);
	return (
		<Popover.Root>
			<Popover.Trigger data-rf-bottle="" aria-label={t("bottle")} />
			<Popover.Portal>
				<Popover.Positioner side="top" align="end">
					<Popover.Popup data-rf-bottle-note="" aria-label={t("bottle")}>
						<Popover.Title>{t("bottle")}</Popover.Title>
						<p>{t("bottleNote")}</p>
					</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	);
}
