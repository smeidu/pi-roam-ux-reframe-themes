import assert from "node:assert/strict";
import { cp, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { it } from "node:test";
import { BACKGROUND_CONTEXT as context } from "@earendil-works/pi-roam/v1";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import {
	DESKTOP,
	ids,
	openPage,
	owner,
	TEST_MODEL_PROVIDER,
	testModelProvider,
	thingsStore,
} from "@earendil-works/pi-roam/v1/testing";

function luminance(color: string) {
	const rgb = color
		.match(/\d+/g)
		?.slice(0, 3)
		.map((part) => {
			const v = Number(part) / 255;
			return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
		});
	assert.ok(rgb?.length === 3, color);
	return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

it("keeps the actual sent image chip readable in Pineapple’s yellow bubble", async (t) => {
	const fixture = await mkdtemp(join(tmpdir(), "reframe-file-chip-"));
	t.after(() => rm(fixture, { recursive: true, force: true }));
	const source = join(fixture, "reframe");
	await cp(new URL("../", import.meta.url), source, {
		recursive: true,
		filter: (path) => ![".git", "node_modules"].includes(basename(path)),
	});
	const page = await openPage({ plugins: [source, TEST_MODEL_PROVIDER], viewport: DESKTOP, as: owner }, context);
	const { server, browser } = page;
	try {
		const store = await thingsStore(server.host, context);
		const provider = await testModelProvider(server, { workspace: store.pi, by: page.as }, context);
		const session = await store.makeWorkspace(
			{
				workspace: store.pi,
				kind: SessionWorkspace.name,
				name: "A postcard from the coast",
				input: { model: { provider, model: ids.model("faux-1"), thinking: "off" } },
				by: { kind: "plugin", plugin: ids.plugin("test.maker") },
			},
			context,
		);
		await page.open("/?modal=pi.chrome.me/preferences");
		await browser.settled("[data-reframe-switch]");
		await browser.click("[data-reframe-switch]");
		await browser.click('[data-rf-option="pineapple"]');
		await browser.wait('document.documentElement.dataset.rfTheme === "pineapple"');
		await page.open(`/w/${store.pi}/${session}?app=pi.coding.app`);
		await browser.settled("[data-composer-attach]");
		await browser.type("[data-message]", "A postcard for Pi: ");
		await browser.evaluate(`(() => {
			const bytes = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="), c => c.charCodeAt(0));
			const files = new DataTransfer();
			files.items.add(new File([bytes], "postcard.png", { type: "image/png" }));
			document.querySelector('[data-transcript]').dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: files }));
		})()`);
		const name = '[data-file-chip="name"]';
		await browser.wait(`document.querySelector('[data-message] ${name}')?.textContent === "postcard.png"`);
		await browser.click("[data-composer-send]");
		const sent = '[data-transcript-user] [data-mention-type="pi.files.file"]';
		await browser.wait(`document.querySelector('${sent} ${name}')?.textContent === "postcard.png"`);
		assert.equal(await browser.text(`${sent} [data-file-chip="place"]`), "Upload");
		const { bg, text, icons } = await browser.evaluate<{ bg: string; text: string[]; icons: string[] }>(`(() => {
			const chip = document.querySelector('${sent}');
			return {
				bg: getComputedStyle(chip).backgroundColor,
				text: [...chip.querySelectorAll('[data-file-chip="place"], ${name}')].map(node => getComputedStyle(node).color),
				icons: [...chip.querySelectorAll('svg')].map(node => getComputedStyle(node).color),
			};
		})()`);
		function ratio(fg: string) {
			const values = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
			return (values[0] + 0.05) / (values[1] + 0.05);
		}
		assert.equal(text.length, 2);
		assert.ok(
			text.every((color) => ratio(color) >= 4.5),
			`${text.join("; ")} on ${bg}`,
		);
		assert.ok(icons.length && icons.every((color) => ratio(color) >= 3), `${icons.join("; ")} on ${bg}`);
		assert.deepEqual(browser.errors, []);
	} finally {
		await page.close(context);
	}
});
