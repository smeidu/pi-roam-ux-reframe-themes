import assert from "node:assert/strict";
import { cp, mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { it } from "node:test";
import { fileURLToPath } from "node:url";
import { BACKGROUND_CONTEXT as context } from "@earendil-works/pi-roam/v1";
import { Project } from "@earendil-works/pi-roam/v1/coding";
import { MyPreferences } from "@earendil-works/pi-roam/v1/preferences";
import { ids, openPage, owner, PHONE, TEST_MODEL_PROVIDER, thingsStore } from "@earendil-works/pi-roam/v1/testing";
import { ReframeEnabled, ReframeTheme } from "../contract.ts";

it("smeidu’s choice paints the desktop frame once and follows Pi’s actual start view", async (t) => {
	const fixture = await mkdtemp(join(tmpdir(), "smeidu-desktop-test-"));
	t.after(() => rm(fixture, { recursive: true, force: true }));
	const source = join(fixture, "reframe");
	await cp(fileURLToPath(new URL("../", import.meta.url)), source, {
		recursive: true,
		filter: (path) => !["node_modules", ".git"].includes(basename(path)),
	});
	const viewport = { width: 980, height: 640, phone: false } as const;
	const page = await openPage(
		{ plugins: [source, TEST_MODEL_PROVIDER], viewport, as: owner, colorScheme: "light" },
		context,
	);
	const { browser, server } = page;
	const pref = (key: string, value: string | boolean) =>
		server.host.root(
			async (ctx) => {
				const setting = await ctx.get(MyPreferences, { key });
				await setting.set({ version: 1, value }, ctx);
			},
			context,
			{ principal: page.as },
		);
	try {
		const store = await thingsStore(server.host, context);
		const provider = await store.make(
			{
				workspace: store.pi,
				name: "Astra test provider",
				kind: ids.kind("pi.test-model-provider.faux"),
				by: { kind: "person", person: page.as.person },
				input: {
					script: [
						`**Head for the east ridge.**\n\n${"Follow the red markers past the chapel.\n\n".repeat(16)}Turn back at the saddle.`,
					],
				},
			},
			context,
		);
		const folder = join(fixture, "alpine-guide");
		await mkdir(folder);
		await store.makeWorkspace(
			{
				workspace: store.pi,
				name: "Alpine guide",
				kind: Project.name,
				input: { folder, model: { provider, model: ids.model("faux-thinking"), thinking: "high" } },
				by: { kind: "plugin", plugin: ids.plugin("test.maker") },
			},
			context,
		);
		await pref(ReframeEnabled.name, true);
		await pref(ReframeTheme.name, "smeidu");
		const start = "[data-coding-start]";
		const frame = "[data-frame]";
		const field = "[data-composer-field]";
		const art = `getComputedStyle(document.querySelector('${start}'), '::before')`;
		const color = (selector: string, prop = "backgroundColor") =>
			browser.evaluate<string>(`getComputedStyle(document.querySelector('${selector}')).${prop}`);
		const paper = () => color(frame, "backgroundImage");
		const inset = () =>
			browser.evaluate<number>(
				`parseFloat(document.querySelector('${start}').style.getPropertyValue('--rf-contour-clear'))`,
			);
		const sendEnabled = `(() => {
			const send = document.querySelector('[data-composer-send]');
			return send && !send.disabled && send.getAttribute('aria-disabled') !== 'true';
		})()`;
		await page.open(`/w/${store.pi}?app=pi.coding.app`);
		await browser.settled(`${start} [data-message]`);
		await browser.wait(`${art}.backgroundImage.includes('smeidu-start-contours')`);
		await browser.wait(`document.querySelector('${start}').style.getPropertyValue('--rf-contour-clear')`);
		assert.equal(await browser.evaluate(`${art}.pointerEvents`), "none");
		assert.ok((await inset()) > 0);
		const backdrop = await paper();
		assert.match(backdrop, /ember-grain.*linear-gradient\(rgb\(246, 238, 230\) 0%, rgb\(238, 224, 212\) 100%\)/);
		assert.equal(await color(start, "backgroundImage"), "none");
		assert.equal(await color("[data-title-bar]"), "rgba(0, 0, 0, 0)");
		const splitter = "[data-coding-splitter]";
		const railWidth = (await browser.box("[data-coding-sidebar]")).width;
		const grip = await browser.box(splitter);
		await browser.drag(splitter, grip.x + 32, grip.y + grip.height / 2);
		assert.ok((await browser.box("[data-coding-sidebar]")).width > railWidth + 16);
		assert.equal(await paper(), backdrop);
		assert.match(await browser.evaluate<string>(`${art}.backgroundImage`), /smeidu-start-contours/);
		await browser.click("[data-coding-rail-collapse]");
		await browser.wait('document.querySelector("[data-coding-sidebar][data-collapsed]")');
		await browser.click("[data-coding-rail-collapse]");
		await browser.wait('document.querySelector("[data-coding-sidebar]:not([data-collapsed])")');
		assert.equal(await paper(), backdrop);

		await browser.click("[data-message]");
		const focused = await browser.box(field);
		assert.equal(await color(field), "rgb(255, 250, 246)");
		assert.equal(await color(field, "borderTopWidth"), "1px");
		assert.equal(await color(field, "borderTopColor"), "rgb(188, 69, 28)");
		assert.equal(await color(field, "boxShadow"), "none");
		assert.equal(await browser.evaluate(sendEnabled), false);
		await browser.evaluate("document.activeElement.blur()");
		assert.equal(await color(field, "borderTopColor"), "rgb(222, 216, 210)");
		assert.deepEqual(await browser.box(field), focused);
		assert.equal(await browser.evaluate(sendEnabled), false);
		await browser.type("[data-message]", "Where should we watch the sunrise?");
		await browser.wait(sendEnabled);
		assert.match(await browser.evaluate<string>(`${art}.backgroundImage`), /smeidu-start-contours/);
		await browser.click("[data-composer-send]");
		await browser.wait(
			'document.querySelector("[data-transcript-user=own]")?.innerText.includes("watch the sunrise")',
		);
		await browser.wait(
			'document.querySelector("[data-transcript-answer]")?.innerText.includes("Turn back at the saddle")',
		);
		assert.equal(await browser.evaluate(`document.querySelector('${start}') === null`), true);
		assert.equal(await paper(), backdrop);
		assert.equal(await color("[data-transcript]", "backgroundImage"), "none");
		assert.equal(await color("[data-transcript-user=own] > :first-child"), "rgb(255, 250, 246)");
		await browser.wait(`(() => {
			const list = document.querySelector('[data-transcript-scroller]');
			return list.scrollHeight > list.clientHeight;
		})()`);
		await browser.evaluate(`document.querySelector('[data-transcript-scroller]').scrollTop = 0`);
		assert.equal(await paper(), backdrop);
		await browser.click("[data-coding-new]");
		await browser.wait(
			`document.querySelector('${start}') && ${art}.backgroundImage.includes('smeidu-start-contours')`,
		);

		await browser.colorScheme("dark");
		await browser.wait('!document.documentElement.hasAttribute("data-rf-smeidu-desktop")');
		assert.equal(await paper(), "none");
		await pref("pi.chrome.theme", "light");
		await browser.wait(`${art}.backgroundImage.includes('smeidu-start-contours')`);
		await browser.colorScheme("light");
		await pref("pi.chrome.theme", "dark");
		await browser.wait('!document.documentElement.hasAttribute("data-rf-smeidu-desktop")');
		assert.equal(await paper(), "none");
		await pref("pi.chrome.theme", "system");
		await browser.wait(`${art}.backgroundImage.includes('smeidu-start-contours')`);
		await browser.call("Emulation.setEmulatedMedia", { features: [{ name: "forced-colors", value: "active" }] });
		await browser.wait('!document.documentElement.hasAttribute("data-rf-smeidu-desktop")');
		assert.equal(await paper(), "none");
		await browser.call("Emulation.setEmulatedMedia", {
			features: [
				{ name: "forced-colors", value: "none" },
				{ name: "prefers-color-scheme", value: "light" },
			],
		});
		await browser.wait(`${art}.backgroundImage.includes('smeidu-start-contours')`);
		await browser.size(PHONE);
		await browser.wait(
			'document.querySelector(\'[data-coding-app="phone"]\') && !document.documentElement.hasAttribute("data-rf-smeidu-desktop")',
		);
		assert.equal(await paper(), "none");
		assert.match(await color(start, "backgroundImage"), /ember-grain/);
		await browser.size(viewport);
		await browser.wait(`${art}.backgroundImage.includes('smeidu-start-contours')`);
		await pref(ReframeTheme.name, "eink");
		await browser.wait(
			'document.documentElement.dataset.rfTheme === "eink" && !document.documentElement.hasAttribute("data-rf-smeidu-desktop")',
		);
		assert.equal(await paper(), "none");
		assert.deepEqual(browser.errors, []);
	} finally {
		await page.close(context);
	}
});
