import assert from "node:assert/strict";
import { it } from "node:test";
import { shortModelName } from "../model-label.ts";

it("uses the distinctive model name before the family, retaining unfamiliar names", () => {
	for (const [full, short] of [
		["GPT-6.3 Astra", "Astra"],
		["GPT-6.1 Sol", "Sol"],
		["GPT-5.3 Codex", "Codex"],
		["Grok 4.7", "Grok"],
		["xAI: grok-4-fast", "Grok"],
		["Claude Opus 5.6", "Opus"],
		["claude-3-5-sonnet-latest", "Sonnet"],
		["Claude Haiku 4.5 (latest)", "Haiku"],
		["Gemini 4 Argon", "Argon"],
		["Gemini 3 Flash Preview", "Gemini"],
		["DeepSeek V4 Pro", "DeepSeek"],
		["Qwen3.5 Plus", "Qwen"],
		["Custom Solar", "Custom Solar"],
	])
		assert.equal(shortModelName(full), short, full);
});
