// Prefer a distinctive name to a versioned family. Leave unfamiliar custom
// names intact rather than guessing which part identifies the model.
const names = [
	"Astra Luna Sol Terra Cyber Codex",
	"Opus Sonnet Haiku Fable",
	"Argon Carbon Helium Hydrogen Neon",
	"Grok Gemini Gemma Claude GPT DeepSeek Qwen Kimi GLM Mistral Codestral Llama",
]
	.join(" ")
	.split(" ");

export function shortModelName(name: string) {
	const words = name.toLowerCase().split(/[^a-z]+/);
	return names.find((label) => words.includes(label.toLowerCase())) ?? name;
}

// Pi 1.12 exposes the picker, not a trigger-label slot. Annotate only the
// composer's model name; don't rewrite React's text, choices or search data.
const themes = ":is([data-rf-theme='smeidu'], [data-rf-theme='eink'], [data-rf-theme='pineapple'])";
const selector = `html[data-smeidu-reframe]${themes} [data-composer-footer] [data-providers-model-trigger] [data-providers-name]`;
export function compactModelLabels() {
	function update(name: Element) {
		const label = name.parentElement;
		// Only an offered model has a provider sibling. Leave loading, unavailable
		// and 'Choose model' states alone.
		if (!label || !name.nextElementSibling || !document.documentElement.matches(themes)) return;
		label.setAttribute("data-rf-model", shortModelName(name.textContent.trim()));
	}
	function scan(root: ParentNode) {
		for (const name of root.querySelectorAll(selector)) update(name);
	}
	scan(document);
	// New composers can mount in any pane. Only inspect inserted subtrees or
	// the changed name itself, not the whole page on every streamed token.
	const observer = new MutationObserver((changes) => {
		for (const change of changes) {
			const target = change.type === "characterData" ? change.target.parentElement : change.target;
			if (target instanceof Element && target.matches(selector)) update(target);
			for (const node of change.addedNodes) {
				if (!(node instanceof Element)) continue;
				if (node.matches(selector)) update(node);
				else if (node.childElementCount) scan(node);
			}
		}
	});
	observer.observe(document.body, { childList: true, characterData: true, subtree: true });
	return () => {
		observer.disconnect();
		for (const label of document.querySelectorAll("[data-rf-model]")) label.removeAttribute("data-rf-model");
	};
}
