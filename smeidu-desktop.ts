// Pi's native appearance marker is left alone. Its OS query still tells us
// what System means even though smeidu’s choice paints its own light controls.
export function installSmeiduDesktop(): () => void {
	const root = document.documentElement;
	const light = matchMedia("(prefers-color-scheme: light)");
	const supported = matchMedia("(width >= 48rem) and (forced-colors: none)");
	const startView = '[data-coding-app="desktop"] [data-coding-start]';
	let start: HTMLElement | null = null;
	let composer: HTMLElement | null = null;
	let frame = 0;

	function measure() {
		if (start === null || composer === null) return;
		// Use the full start block, which includes the footer, notices and chips.
		// Growing the draft may hide some contours, but never restyles the draft.
		const clear = Math.max(0, Math.ceil(composer.getBoundingClientRect().bottom - start.getBoundingClientRect().top));
		start.style.setProperty("--rf-contour-clear", `${clear}px`);
	}

	const sizes = new ResizeObserver(measure);
	function follow(next: HTMLElement | null, block: HTMLElement | null) {
		if (next === start && block === composer) return;
		sizes.disconnect();
		start?.style.removeProperty("--rf-contour-clear");
		start = next;
		composer = block;
		if (start && composer) {
			sizes.observe(start);
			sizes.observe(composer);
			measure();
		}
	}

	function findStart() {
		frame = 0;
		const next = document.querySelector<HTMLElement>(startView);
		follow(next, next?.querySelector<HTMLElement>("[data-coding-start-composer]") ?? null);
	}
	const views = new MutationObserver(() => {
		if (!frame) frame = requestAnimationFrame(findStart);
	});
	function sync() {
		const native = root.dataset.colorScheme;
		const enabled = supported.matches && (native === "light" || (native === undefined && light.matches));
		root.toggleAttribute("data-rf-smeidu-desktop", enabled);
		cancelAnimationFrame(frame);
		frame = 0;
		if (enabled) {
			views.observe(root, { subtree: true, childList: true });
			findStart();
		} else {
			views.disconnect();
			follow(null, null);
		}
	}

	const appearance = new MutationObserver(sync);
	appearance.observe(root, { attributeFilter: ["data-color-scheme"] });
	light.addEventListener("change", sync);
	supported.addEventListener("change", sync);
	sync();
	return () => {
		appearance.disconnect();
		views.disconnect();
		cancelAnimationFrame(frame);
		follow(null, null);
		light.removeEventListener("change", sync);
		supported.removeEventListener("change", sync);
		root.removeAttribute("data-rf-smeidu-desktop");
	};
}
