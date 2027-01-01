import { createPortal, useMessages, VisibilityIcon, VisibilityOffIcon } from "@earendil-works/pi-roam/v1/web";
import { useLayoutEffect, useState } from "react";
import { messages } from "./messages.ts";
import "./chat-visibility.css";

const tabs = '[data-pane-tab="transcript"][data-active], [data-coding-chip="transcript"][data-active]';
const surfaces = "[data-transcript], [data-pane-tabs], [data-coding-strip]";

type Place = { key: number; transcript: HTMLElement; band: HTMLElement };

export function ChatVisibility() {
	const [places, setPlaces] = useState<Place[]>([]);
	useLayoutEffect(() => {
		let key = 0;
		const scan = () => {
			const next: Place[] = [];
			for (const tab of document.querySelectorAll(tabs)) {
				const band = tab.closest<HTMLElement>("[data-pane-tabs], [data-coding-strip]");
				const group = band?.parentElement;
				const transcript = group?.querySelector<HTMLElement>(
					':scope > [data-pane="transcript"] > [data-pane-element]:not([data-pane-kept]) [data-transcript], :scope > [data-coding-strip-body="transcript"] [data-transcript]',
				);
				if (band && transcript) next.push({ key: key++, transcript, band });
			}
			setPlaces((old) => next.map((p) => old.find((o) => o.transcript === p.transcript && o.band === p.band) ?? p));
		};
		const observer = new MutationObserver((changes) => {
			for (const change of changes) {
				if (change.type === "attributes") {
					if (
						change.target instanceof Element &&
						change.target.matches('[data-pane-tab="transcript"], [data-coding-chip="transcript"]')
					)
						return scan();
					continue;
				}
				for (const node of [...change.addedNodes, ...change.removedNodes]) {
					if (node instanceof Element && (node.matches(surfaces) || node.querySelector(surfaces))) return scan();
				}
			}
		});
		scan();
		observer.observe(document.body, { childList: true, subtree: true, attributeFilter: ["data-active"] });
		return () => observer.disconnect();
	}, []);
	return places.map(({ key, transcript, band }) => <ChatButton key={key} transcript={transcript} band={band} />);
}

function ChatButton({ transcript, band }: Omit<Place, "key">) {
	const { t } = useMessages(messages);
	const [hidden, setHidden] = useState(false);
	const [slot] = useState(() => document.createElement("span"));
	useLayoutEffect(() => {
		// Outside the tablist (and its arrow-key navigation), before Add and the overflow menu.
		slot.className = "rf-chat-slot";
		band.firstElementChild?.after(slot);
		return () => slot.remove();
	}, [band, slot]);
	useLayoutEffect(() => {
		if (!hidden) return;
		const pane = transcript.parentElement;
		const rows = transcript.querySelector("[data-transcript-scroller] > [data-selectable]");
		if (!pane || !rows) return;
		pane.setAttribute("data-rf-chat-hidden", "");
		const wasInert = transcript.inert;
		transcript.inert = true;
		// Observe accepted messages (including queued sends), not submit attempts or draft clears.
		// Earlier history is prepended, never a new send.
		const first = rows.querySelector('[data-row-key]:not([data-row-key="edge"])');
		const observer = new MutationObserver((changes) => {
			for (const change of changes) {
				for (const row of change.addedNodes) {
					if (!(row instanceof Element) || !row.querySelector('[data-transcript-user="own"]')) continue;
					if (first?.isConnected && first.compareDocumentPosition(row) & Node.DOCUMENT_POSITION_PRECEDING)
						continue;
					if (row.isConnected) {
						setHidden(false);
						return;
					}
				}
			}
		});
		observer.observe(rows, { childList: true });
		return () => {
			observer.disconnect();
			transcript.inert = wasInert;
			pane.removeAttribute("data-rf-chat-hidden");
		};
	}, [hidden, transcript]);
	const label = t(hidden ? "showChat" : "hideChat");
	return createPortal(
		<button
			type="button"
			data-rf-chat-toggle=""
			aria-expanded={!hidden}
			aria-label={label}
			title={label}
			onClick={() => setHidden(!hidden)}
		>
			{hidden ? <VisibilityIcon /> : <VisibilityOffIcon />}
		</button>,
		slot,
	);
}
