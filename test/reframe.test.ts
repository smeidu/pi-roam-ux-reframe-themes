import assert from "node:assert/strict";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { it, type TestContext } from "node:test";
import { fileURLToPath } from "node:url";
import { BACKGROUND_CONTEXT as context } from "@earendil-works/pi-roam/v1";
import { DocumentKind } from "@earendil-works/pi-roam/v1/markdown-documents";
import { MyPreferences } from "@earendil-works/pi-roam/v1/preferences";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import {
	DESKTOP,
	ids,
	openPage,
	owner,
	PHONE,
	person,
	TEST_MODEL_PROVIDER,
	thingsStore,
} from "@earendil-works/pi-roam/v1/testing";
import { ReframeEnabled, ReframeTheme } from "../contract.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const toggle = "[data-reframe-switch]";
const active = 'document.documentElement.hasAttribute("data-smeidu-reframe")';

async function copyFixture(t: TestContext) {
	// Load the plugin separately from the host's node_modules, as in a real installation.
	const fixture = await mkdtemp(join(tmpdir(), "reframe-test-"));
	t.after(() => rm(fixture, { recursive: true, force: true }));
	const source = join(fixture, "reframe");
	await cp(root, source, {
		recursive: true,
		filter: (path) => !["node_modules", ".git"].includes(basename(path)),
	});
	return source;
}
it("opts in, persists across reload, isolates people and responds to a second sign-in", async (t) => {
	const source = await copyFixture(t);
	const page = await openPage({ plugins: [source], viewport: DESKTOP, as: owner }, context);
	const { browser, server } = page;
	const key = ReframeEnabled.name;
	try {
		await page.open("/?modal=pi.chrome.me/preferences");
		await browser.settled(toggle);
		assert.equal(await browser.evaluate(active), false);
		assert.equal(
			await browser.evaluate(
				`document.querySelector("${toggle}").closest("[data-preference-group]").dataset.preferenceGroup`,
			),
			"Appearance",
		);
		// Probe the CSS with an enabled and a disabled Send control without sending a message.
		const colors = `(() => {
			const send = document.createElement("button");
			send.setAttribute("data-composer-send", "");
			document.body.append(send);
			const enabled = getComputedStyle(send).backgroundColor;
			send.disabled = true;
			const disabled = getComputedStyle(send).backgroundColor;
			send.remove();
			return [enabled, disabled];
		})()`;
		const selected = 'document.querySelector(".rf-options input:checked")?.value';
		const skin = "document.documentElement.dataset.rfTheme";
		const scheme = "getComputedStyle(document.documentElement).colorScheme";
		const canvas =
			'getComputedStyle(document.documentElement).getPropertyValue("--semantic-color-background-canvas").trim()';
		const baseline = await browser.evaluate<string[]>(colors);
		assert.equal(await browser.evaluate(`!${selected}`), true);
		await browser.click(toggle);
		await browser.wait(active);
		assert.deepEqual(await browser.evaluate(colors), ["rgb(0, 108, 100)", baseline[1]]);
		await browser.click(toggle);
		await browser.wait(`!${active}`);
		assert.deepEqual(await browser.evaluate(colors), baseline);
		await browser.click(toggle);
		await browser.wait(active);
		await browser.wait(`${selected} === "elanor"`);
		assert.equal(await browser.evaluate(`!${skin}`), true);
		// Native dark must survive switching to either light palette.
		await server.host.root(
			async (ctx) => {
				const native = await ctx.get(MyPreferences, { key: "pi.chrome.theme" });
				await native.set({ version: 1, value: "dark" }, ctx);
			},
			context,
			{ principal: page.as },
		);
		await browser.wait(`${scheme} === "dark"`);
		const nativeCanvas = await browser.evaluate(canvas);
		assert.equal(await browser.text('[data-rf-option="eink"] > span:last-child'), "Straight Edge");
		await browser.click('[data-rf-option="eink"]');
		await browser.wait(`${skin} === "eink"`);
		assert.equal(await browser.evaluate(canvas), "#f5f5f3");
		assert.equal(await browser.evaluate(scheme), "light");
		assert.equal(await browser.evaluate(`${colors}[0]`), "rgb(17, 17, 17)");
		assert.equal(
			await browser.evaluate(
				`document.fonts.load('16px "UX-reframe Allo"').then(faces => faces.some(face => face.status === "loaded"))`,
			),
			true,
		);
		const label = await browser.evaluate(`document.querySelector('[data-rf-option="smeidu"]').textContent`);
		assert.match(String(label), /Roundacotta/);
		await browser.click('[data-rf-option="smeidu"]');
		await browser.wait(`${skin} === "smeidu"`);
		await browser.reload();
		await browser.wait(`${skin} === "smeidu" && ${selected} === "smeidu"`);
		assert.equal(await browser.evaluate(canvas), "#f0ddce");
		assert.equal(await browser.evaluate(`${colors}[0]`), "rgb(188, 69, 28)");
		await browser.settled(".rf-themes");
		const uiFont = 'getComputedStyle(document.documentElement).getPropertyValue("--semantic-font-family-ui").trim()';
		const pickerFont = `getComputedStyle(document.querySelector('[data-rf-option="smeidu"] .rf-sample-text')).fontFamily`;
		for (const font of [uiFont, pickerFont]) {
			assert.equal(await browser.evaluate<string>(font), '"UX-reframe Roboto", system-ui, sans-serif');
		}
		assert.equal(
			await browser.evaluate(
				`document.fonts.load('16px "UX-reframe Roboto"').then(faces => faces.some(face => face.status === "loaded"))`,
			),
			true,
		);
		const accountFont = 'getComputedStyle(document.querySelector("[data-title-bar] [data-account] span")).fontFamily';
		assert.match(await browser.evaluate<string>(accountFont), /UX-reframe Roboto Mono/);
		assert.equal(
			await browser.evaluate(
				`document.fonts.load('16px "UX-reframe Roboto Mono"').then(faces => faces.some(face => face.status === "loaded"))`,
			),
			true,
		);
		assert.equal(
			await browser.evaluate(
				`getComputedStyle(document.querySelector('[data-rf-option="elanor"] .rf-sample')).colorScheme`,
			),
			"dark",
		);
		await browser.size(PHONE);
		await browser.settled(".rf-themes");
		await browser.evaluate('document.querySelector(".rf-themes").scrollIntoView({block:"center"})');
		assert.equal(
			await browser.evaluate(
				'Array.from(document.querySelectorAll(".rf-options label")).every(el=>el.scrollWidth <= el.clientWidth)',
			),
			true,
		);
		await browser.click('[data-rf-option="elanor"]');
		await browser.wait(`!${skin} && ${scheme} === "dark"`);
		assert.equal(await browser.evaluate(canvas), nativeCanvas);
		await browser.size(DESKTOP);
		await browser.wait('document.querySelector("[data-title-bar]:not([data-top-bar=phone]) [data-account] span")');
		assert.doesNotMatch(await browser.evaluate<string>(accountFont), /UX-reframe Roboto Mono/);
		await browser.click('[data-rf-option="smeidu"]');
		await browser.wait(`${skin} === "smeidu"`);
		const other = await person(server, { name: "Other" }, context);
		await server.host.root(
			async (ctx) => {
				const theirs = await ctx.get(MyPreferences, { key });
				assert.deepEqual(theirs.current.value, { version: 1, value: false });
				const theme = await ctx.get(MyPreferences, { key: ReframeTheme.name });
				assert.deepEqual(theme.current.value, { version: 1, value: "elanor" });
			},
			context,
			{ principal: other },
		);
		await server.host.root(
			async (ctx) => {
				const mine = await ctx.get(MyPreferences, { key });
				assert.deepEqual(mine.current.value, { version: 1, value: true });
				await mine.set({ version: 1, value: false }, ctx);
			},
			context,
			{ principal: page.as },
		);
		await browser.wait(`!${active}`);
		await browser.wait(`!${skin} && !${selected} && ${scheme} === "dark"`);
		assert.equal(await browser.evaluate(canvas), nativeCanvas);
		assert.deepEqual(browser.errors, []);
	} finally {
		await page.close(context);
	}
});

for (const theme of ["pineapple", "smeidu", "elanor"]) {
	it(`${theme} keeps chat actions usable behind More and restores native controls`, async (t) => {
		const source = await copyFixture(t);
		// Use the real picker with two versioned labels, without signing in to a provider.
		const catalog = join(source, "..", "catalog");
		await cp(TEST_MODEL_PROVIDER, catalog, { recursive: true });
		const manifest = join(catalog, "plugin.json");
		await writeFile(
			manifest,
			JSON.stringify({ ...JSON.parse(await readFile(manifest, "utf8")), name: "reframe.catalog", version: "0.1.0" }),
		);
		const contract = join(catalog, "contract.ts");
		await writeFile(
			contract,
			(await readFile(contract, "utf8"))
				.replace("pi.test-model-provider", "reframe.catalog")
				.replace("name: id,", 'name: id === "faux-thinking" ? "GPT-6.3 Astra" : "Claude Opus 5.6",'),
		);
		const page = await openPage(
			{ plugins: [source, catalog], viewport: DESKTOP, as: owner, colorScheme: "light" },
			context,
		);
		const { server, browser } = page;
		try {
			const store = await thingsStore(server.host, context);
			const provider = await store.make(
				{
					workspace: store.pi,
					name: "Faux",
					kind: ids.kind("reframe.catalog.faux"),
					by: { kind: "person", person: page.as.person },
					input: {
						script: [
							"For a quiet morning on **Kauaʻi**, follow the river past the tree ferns. After the rain, look for waterfalls along the ridge.\n\nPack a light rain jacket, good shoes and a picnic for the beach.",
						],
					},
				},
				context,
			);
			const session = await store.makeWorkspace(
				{
					workspace: store.pi,
					kind: SessionWorkspace.name,
					name: "A morning on Kauaʻi",
					input: { model: { provider, model: ids.model("faux-thinking"), thinking: "high" } },
					by: { kind: "plugin", plugin: ids.plugin("test.maker") },
				},
				context,
			);
			await page.open("/?modal=pi.chrome.me/preferences");
			await browser.settled(toggle);
			await browser.click(toggle);
			await browser.wait(active);
			const tropical = theme === "pineapple";
			const elanor = theme === "elanor";
			if (!elanor) {
				if (tropical) {
					assert.match(
						await browser.evaluate<string>(
							`getComputedStyle(document.querySelector('[data-rf-option="pineapple"] .rf-sample-text')).fontFamily`,
						),
						/Maple Mono/,
					);
				}
				await browser.click(`[data-rf-option="${theme}"]`);
				await browser.wait(`document.documentElement.dataset.rfTheme==="${theme}"`);
			}
			assert.equal(
				await browser.evaluate("getComputedStyle(document.documentElement).colorScheme"),
				tropical ? "dark" : elanor ? "light dark" : "light",
			);
			assert.equal(
				await browser.text('[data-rf-option="elanor"] > span:last-child'),
				"opinionated Elanor (default)",
			);
			await page.open(`/w/${store.pi}/${session}?app=pi.coding.app`);
			await browser.wait('document.querySelector("[data-rf-more=session]")');
			const model = "[data-composer-footer] [data-providers-model-trigger]";
			const compact = `${model} [data-rf-model]`;
			const expectShort = async (label: string) => {
				await browser.wait(`document.querySelector("${compact}")?.dataset.rfModel === "${label}"`);
				assert.ok(
					await browser.evaluate(
						`getComputedStyle(document.querySelector("${compact}"),"::before").content.includes('"${label}"')`,
					),
				);
				assert.equal(
					await browser.evaluate(`document.querySelector("${model} [data-providers-name]").offsetWidth`),
					1,
				);
			};
			await browser.settled(model);
			if (!tropical) await expectShort("Astra");
			if (!tropical) {
				assert.equal(await browser.text("[data-providers-thinking]"), "high");
				await browser.click(model);
				const astra = '[data-providers-model="faux-thinking"]';
				const opus = '[data-providers-model="faux-1"]';
				await browser.settled(astra);
				assert.match(await browser.text(astra), /GPT-6\.3 Astra.*Faux/s);
				assert.match(await browser.text(opus), /Claude Opus 5\.6.*Faux/s);
				await browser.click(opus);
				await expectShort("Opus");
				await browser.wait('!document.querySelector("[data-providers-models]")');
				await browser.click(model);
				await browser.click(astra);
				await expectShort("Astra");
				await browser.wait('!document.querySelector("[data-providers-models]")');
			}
			const eye = "[data-rf-chat-toggle]";
			const hideChat = async () => {
				await browser.settled(eye);
				await browser.click(eye);
				await browser.wait(`document.querySelector("${eye}")?.getAttribute("aria-expanded")==="false"`);
				assert.equal(
					await browser.evaluate('getComputedStyle(document.querySelector("[data-message]")).visibility'),
					"visible",
				);
			};
			const chatVisible = `document.querySelector("${eye}")?.getAttribute("aria-expanded")==="true" && !document.querySelector("[data-rf-chat-hidden]")`;
			if (tropical) await hideChat();
			else assert.equal(await browser.evaluate(`!!document.querySelector("${eye}")`), false);
			await browser.type("[data-message]", "I have a few hours to explore the island. Where should I go?");
			if (tropical) assert.equal(await browser.evaluate('!!document.querySelector("[data-rf-chat-hidden]")'), true);
			await browser.click("[data-composer-send]");
			await browser.wait('document.querySelector("[data-rf-more=answer]")');
			if (tropical) await browser.wait(chatVisible);
			assert.equal(
				await browser.evaluate(
					'getComputedStyle(document.querySelector("[data-transcript]").parentElement).backgroundImage.includes("coast")',
				),
				tropical,
			);
			assert.equal(
				await browser.evaluate(
					'getComputedStyle(document.querySelector("[data-transcript-answer]")).backdropFilter.includes("blur(")',
				),
				tropical,
			);
			if (tropical) {
				assert.equal(
					await browser.evaluate(
						'getComputedStyle(document.querySelector("[data-transcript-user] > :first-child")).backgroundColor',
					),
					"rgb(255, 231, 163)",
				);
				assert.equal(
					await browser.evaluate(
						'getComputedStyle(document.querySelector("[data-transcript-user] > :first-child")).color',
					),
					"rgb(23, 20, 12)",
				);
			}
			assert.equal(
				await browser.evaluate('!!document.querySelector("[data-composer-footer] [data-composer-figures]")'),
				false,
			);
			await browser.type("[data-message]", "What about lunch?");
			assert.equal(
				await browser.evaluate('getComputedStyle(document.querySelector("[data-composer-send]")).backgroundColor'),
				tropical ? "rgb(255, 218, 116)" : elanor ? "rgb(0, 108, 100)" : "rgb(188, 69, 28)",
			);
			if (tropical) {
				await hideChat();
				assert.equal(
					await browser.evaluate(
						'document.querySelector("[data-transcript-answer]").checkVisibility({visibilityProperty:true})',
					),
					false,
				);
				if (process.env.THEME_SHOTS)
					await browser.screenshot(join(process.env.THEME_SHOTS, "pineapple-hidden.png"));
				await browser.click(eye);
				await browser.wait(chatVisible);
				assert.match(await browser.text("[data-message]"), /What about lunch/);
			}
			const checkEmber = async () => {
				const style = (selector: string, property: string) =>
					browser.evaluate<string>(`getComputedStyle(document.querySelector("${selector}")).${property}`);
				assert.equal(await style("[data-transcript]", "backgroundColor"), "rgba(0, 0, 0, 0)");
				const paper = await browser.evaluate<[boolean, string, boolean, boolean, number]>(`(async () => {
					const pane = document.querySelector("[data-transcript]").parentElement;
					const desktop = pane.closest('[data-coding-app="desktop"]') !== null;
					const paint = getComputedStyle(desktop ? pane.closest("[data-frame]") : pane);
					const grain = new Image();
					grain.src = paint.backgroundImage.split('"')[1];
					await grain.decode();
					return [desktop, paint.backgroundColor, paint.backgroundImage.includes("ember-grain"),
						paint.backgroundImage.includes("linear-gradient"), grain.naturalWidth];
				})()`);
				assert.deepEqual(
					paper,
					paper[0]
						? [true, "rgb(246, 238, 230)", true, true, 180]
						: [false, "rgb(240, 221, 206)", true, false, 180],
				);
				assert.equal(await style("[data-composer-field]", "backgroundColor"), "rgb(255, 250, 246)");
				assert.equal(await style("[data-composer-field]", "borderRadius"), "16px");
				assert.equal(await style("[data-composer-send]", "borderRadius"), "50%");
				assert.equal(await style("[data-composer-send]", "width"), await style("[data-composer-send]", "height"));
			};
			const checkCoast = async (width: number, height: number) => {
				const size = await browser.evaluate(`(async () => {
					const pane = document.querySelector("[data-transcript]").parentElement;
					const image = new Image();
					const layers = getComputedStyle(pane).backgroundImage.split('"');
					if (!layers[1]?.includes('waterfall')) throw new Error('Missing waterfall overlay');
					image.src = layers[3];
					await image.decode();
					return [image.naturalWidth, image.naturalHeight];
				})()`);
				assert.deepEqual(size, [width * 5, height * 5]);
			};
			if (tropical) {
				for (const [width, artWidth, artHeight] of [
					[1800, 528, 288],
					[1024, 272, 320],
					[DESKTOP.width, 384, 320],
				]) {
					await browser.size({ ...DESKTOP, width });
					await browser.settled("[data-transcript-answer]");
					await checkCoast(artWidth, artHeight);
					if (process.env.THEME_SHOTS && width !== DESKTOP.width)
						await browser.screenshot(join(process.env.THEME_SHOTS, `pineapple-${width}.png`));
				}
			} else if (!elanor) {
				await checkEmber();
				assert.match(
					await browser.evaluate<string>(
						'getComputedStyle(document.querySelector("[data-coding-sidebar]"), "::before").backgroundImage',
					),
					/linear-gradient\(rgb\(255, 250, 246\) 70%, rgb\(250, 238, 225\)\)/,
				);
			}
			if (process.env.THEME_SHOTS) {
				for (const id of tropical ? ["eink", "pineapple"] : [theme]) {
					await server.host.root(
						async (ctx) => {
							const pref = await ctx.get(MyPreferences, { key: ReframeTheme.name });
							await pref.set({ version: 1, value: id }, ctx);
						},
						context,
						{ principal: page.as },
					);
					await browser.wait(
						id === "elanor"
							? "!document.documentElement.dataset.rfTheme"
							: `document.documentElement.dataset.rfTheme==="${id}"`,
					);
					await browser.evaluate("document.fonts.ready.then(()=>true)");
					await browser.settled("[data-transcript-answer]");
					await browser.evaluate(
						`Promise.allSettled(document.getAnimations().filter(a => a instanceof CSSTransition).map(a => a.finished)).then(()=>true)`,
					);
					await browser.screenshot(join(process.env.THEME_SHOTS, `${id}.png`));
				}
			}
			const inlineMore = async () => {
				const control = await browser.evaluate(`(() => {
					const footer = document.querySelector("[data-composer-footer]");
					const model = footer.querySelector("[data-providers-model-trigger]");
					const thinking = footer.querySelector("[data-providers-thinking]");
					const more = footer.querySelector('[data-rf-more="session"]');
					const m = model.getBoundingClientRect();
					const t = thinking.getBoundingClientRect();
					const b = more.getBoundingClientRect();
					const style = getComputedStyle(more);
					return [Math.abs(t.left - m.right - (b.left - t.right)) < 1, Math.abs(b.top - t.top) < 1,
						style.backgroundColor, style.color, style.paddingInline === getComputedStyle(thinking).paddingInline];
				})()`);
				const ink = elanor
					? await browser.evaluate(`getComputedStyle(document.querySelector('[data-providers-thinking]')).color`)
					: tropical
						? "rgb(255, 255, 255)"
						: "rgb(0, 0, 0)";
				assert.deepEqual(control, [true, true, "rgba(0, 0, 0, 0)", ink, true]);
			};
			await inlineMore();
			await browser.click("[data-rf-more=session]");
			await browser.wait('document.querySelector("[data-rf-menu=session] [data-sessions-location]")');
			await browser.settled("[data-rf-menu=session]");
			await browser.click("[data-rf-menu=session] [data-figure=context]");
			await browser.wait('document.querySelector("[data-figure-detail=context]")');
			await browser.escape();
			await browser.wait('!document.querySelector("[data-figure-detail=context]")');
			await browser.escape();
			const answerFont = 'getComputedStyle(document.querySelector("[data-transcript-answer] p"))';
			assert.equal(await browser.evaluate(`${answerFont}.fontSize`), "16px");
			if (tropical) {
				assert.match(await browser.evaluate<string>(`${answerFont}.fontFamily`), /Maple Mono/);
				assert.equal(
					await browser.evaluate(
						`document.fonts.load('16px "UX-reframe Maple Mono"').then(faces => faces.some(face => face.status === "loaded"))`,
					),
					true,
				);
			}
			if (elanor) {
				// Elanor must stay readable when the person switches Pi's native appearance.
				for (const value of ["dark", "light"]) {
					await server.host.root(
						async (ctx) => {
							const pref = await ctx.get(MyPreferences, { key: "pi.chrome.theme" });
							await pref.set({ version: 1, value }, ctx);
						},
						context,
						{ principal: page.as },
					);
					await browser.wait(`getComputedStyle(document.documentElement).colorScheme === "${value}"`);
					await inlineMore();
				}
			}
			await browser.size(PHONE);
			await browser.wait('!document.querySelector("[data-rf-menu=session]")');
			await browser.settled("[data-transcript-answer]");
			assert.equal(
				await browser.evaluate('document.querySelector("[data-transcript-scroller]").scrollWidth <= innerWidth'),
				true,
			);
			assert.equal(await browser.evaluate(`${answerFont}.fontSize`), "18px");
			assert.equal((await browser.box("[data-standalone-phone-bar]")).y, 0);
			assert.equal((await browser.box("[data-coding-rail-open]")).width, 58);
			if (!elanor) {
				assert.equal(
					await browser.evaluate<string>(`${answerFont}.fontFamily`),
					tropical ? '"UX-reframe Maple Mono", monospace' : '"UX-reframe Roboto", system-ui, sans-serif',
				);
			}
			if (tropical) await checkCoast(216, 380);
			else if (!elanor) await checkEmber();
			await expectShort("Astra");
			await inlineMore();
			assert.equal(
				await browser.evaluate('getComputedStyle(document.querySelector("[data-message]")).fontSize'),
				"18px",
			);
			assert.equal(
				await browser.evaluate('getComputedStyle(document.querySelector("[data-rf-more=session]")).fontSize'),
				"16px",
			);
			if (tropical) {
				await hideChat();
				await browser.click(eye);
				await browser.wait(chatVisible);
			}
			if (process.env.THEME_SHOTS) await browser.screenshot(join(process.env.THEME_SHOTS, `${theme}-phone.png`));
			await browser.click("[data-rf-more=answer]");
			await browser.wait('document.querySelector("[data-rf-menu=answer] time")');
			if (theme === "smeidu") {
				await browser.settled("[data-rf-menu=answer]");
				assert.equal(
					await browser.evaluate(
						'getComputedStyle(document.querySelector("[data-rf-menu=answer]")).backgroundColor',
					),
					"rgb(255, 250, 246)",
				);
			}
			await browser.click("[data-rf-menu=answer] [data-transcript-quote]");
			await browser.wait('document.querySelector("[data-message]")?.textContent.includes("> For a quiet morning")');
			await server.host.root(
				async (ctx) => {
					const pref = await ctx.get(MyPreferences, { key: ReframeEnabled.name });
					await pref.set({ version: 1, value: false }, ctx);
				},
				context,
				{ principal: page.as },
			);
			await browser.wait(
				'!document.querySelector("[data-rf-more]") && document.querySelector("[data-composer-footer] [data-composer-figures]")',
			);
			assert.equal(await browser.evaluate(`${answerFont}.fontSize`), "16px");
			assert.equal((await browser.box("[data-coding-rail-open]")).width, 48);
			await browser.wait(`!document.querySelector("${compact}")`);
			assert.match(await browser.text(model), /GPT-6\.3 Astra/);
			assert.deepEqual(browser.errors, []);
		} finally {
			await page.close(context);
		}
	});
}
it("Straight Edge uses a soft gray rail and monochrome marks without darkening the conversation", async (t) => {
	const source = await copyFixture(t);
	const page = await openPage({ plugins: [source], viewport: DESKTOP, as: owner, colorScheme: "light" }, context);
	const { server, browser } = page;
	try {
		const store = await thingsStore(server.host, context);
		const session = await store.makeWorkspace(
			{
				workspace: store.pi,
				kind: SessionWorkspace.name,
				name: "Contrast test",
				input: {},
				by: { kind: "plugin", plugin: ids.plugin("test.maker") },
			},
			context,
		);
		await page.open("/?modal=pi.chrome.me/preferences");
		await browser.settled(toggle);
		await browser.click(toggle);
		await browser.wait(active);
		await browser.settled(".rf-themes");
		await browser.click('[data-rf-option="eink"]');
		await browser.wait('document.documentElement.dataset.rfTheme==="eink"');
		const style = (selector: string, property: string) =>
			browser.evaluate<string>(`getComputedStyle(document.querySelector("${selector}")).${property}`);
		assert.equal(await style("[data-rf-option=eink] .rf-sample-rail", "backgroundColor"), "rgb(234, 234, 231)");
		assert.equal(await style("[data-title-bar-home] rect", "fill"), "rgb(17, 17, 17)");
		await page.open(`/w/${store.pi}/${session}?app=pi.coding.app`);
		await browser.wait(
			'document.querySelector("[data-coding-pi-mark] rect") && document.documentElement.dataset.rfTheme==="eink" && document.querySelector("[data-composer-field]")',
		);
		const checkRail = async (selector: string) => {
			assert.equal(await style(selector, "backgroundColor"), "rgb(234, 234, 231)");
			assert.equal(await style(selector, "colorScheme"), "light");
			assert.equal(await style(`${selector} [data-coding-pi-mark] rect`, "fill"), "rgb(17, 17, 17)");
		};
		assert.equal(await style("[data-coding-session-time]", "color"), "rgb(69, 69, 68)");
		await checkRail("[data-coding-sidebar]");
		// Simulate the optional Usage plugin without depending on an account or provider.
		const fills = await browser.evaluate<string[]>(`(() => {
			const track = document.createElement('span');
			track.className = 'rfu-track';
			const fill = track.appendChild(document.createElement('span'));
			fill.className = 'rfu-fill';
			document.querySelector('[data-composer-footer]').append(track);
			const colors = [getComputedStyle(track).backgroundColor, getComputedStyle(fill).backgroundColor];
			fill.dataset.high = 'true';
			colors.push(getComputedStyle(fill).backgroundColor);
			track.remove();
			return colors;
		})()`);
		assert.deepEqual(fills, ["rgb(221, 221, 221)", "rgb(173, 173, 173)", "rgb(146, 146, 146)"]);
		assert.equal(
			await style("[data-coding-rail-foot] [data-coding-rail-collapse]", "backgroundColor"),
			"rgb(255, 255, 255)",
		);
		assert.equal(await style("[data-coding-row][data-active]", "color"), "rgb(17, 17, 17)");
		await browser.click("[data-message]");
		const focus = await browser.evaluate<{ padding: string; inside: boolean; clipped: boolean }>(`(() => {
			const field = document.querySelector("[data-composer-field]");
			const box = field.getBoundingClientRect();
			const panel = field.closest("[data-composer]").getBoundingClientRect();
			const stroke = 2 + 1;
			let node = field.parentElement, clipped = false;
			while (node) {
				const style = getComputedStyle(node);
				if (/(hidden|clip|auto|scroll)/.test(style.overflow + style.overflowX + style.overflowY)) {
					const edge = node.getBoundingClientRect();
					clipped = box.top - stroke < edge.top || box.left - stroke < edge.left || box.right + stroke > edge.right;
					break;
				}
				node = node.parentElement;
			}
			return {
				padding: getComputedStyle(field.closest("[data-composer]")).padding,
				inside: box.top - stroke >= panel.top && box.left - stroke >= panel.left && box.right + stroke <= panel.right,
				clipped,
			};
		})()`);
		assert.equal(focus.padding, "7px");
		assert.equal(focus.inside, true);
		assert.equal(focus.clipped, false);
		assert.equal(await style("[data-composer-field]", "backgroundColor"), "rgb(255, 255, 255)");
		assert.match(await style("[data-message]", "fontFamily"), /UX-reframe Allo/);
		assert.match(await style("[data-coding-session-time]", "fontFamily"), /UX-reframe Allo/);
		assert.match(
			await browser.evaluate<string>(
				'getComputedStyle(document.documentElement).getPropertyValue("--semantic-font-family-code")',
			),
			/UX-reframe Roboto Mono/,
		);
		await browser.click("[data-coding-rail-collapse]");
		await browser.wait('document.querySelector("[data-coding-sidebar][data-collapsed]")');
		await checkRail("[data-coding-sidebar]");
		await browser.size(PHONE);
		const phoneBar = "[data-standalone-phone-bar]";
		await browser.settled("[data-coding-rail-open]");
		await browser.settled("[data-coding-chip][data-active]");
		assert.deepEqual(
			await browser.evaluate(`(() => {
				const edge = getComputedStyle(document.querySelector('[data-coding-chip][data-active]'), '::before');
				return [edge.borderBlockStartWidth, parseFloat(edge.borderInlineEndWidth) > 0];
			})()`),
			["0px", true],
		);
		if (process.env.THEME_SHOTS) await browser.screenshot(join(process.env.THEME_SHOTS, "straight-edge-tabs.png"));
		const bar = await browser.box(phoneBar);
		const railButton = await browser.box("[data-coding-rail-open]");
		assert.equal(bar.height, 52);
		assert.equal(bar.y, 0);
		assert.equal(railButton.width, 58);
		assert.equal(railButton.x, 4);
		assert.equal(await style("[data-message]", "fontSize"), "18px");
		// Simulate a host taking over the phone row. Its controls cannot be reordered by the page.
		await browser.evaluate(`(() => {
			const header = document.querySelector('[data-standalone-phone-bar]');
			header.removeAttribute('data-standalone-phone-bar');
			header.setAttribute('data-shared-phone-bar', '');
		})()`);
		assert.equal((await browser.box("[data-shared-phone-bar]")).y, 0);
		assert.equal(await style("[data-message]", "fontSize"), "18px");
		await browser.evaluate(`(() => {
			const header = document.querySelector('[data-shared-phone-bar]');
			header.removeAttribute('data-shared-phone-bar');
			header.setAttribute('data-standalone-phone-bar', '');
		})()`);
		await browser.click("[data-coding-rail-open]");
		await browser.settled("[data-coding-drawer] [data-coding-pi-mark]");
		await checkRail("[data-coding-drawer]");
		await server.host.root(
			async (ctx) => {
				const pref = await ctx.get(MyPreferences, { key: ReframeTheme.name });
				await pref.set({ version: 1, value: "elanor" }, ctx);
			},
			context,
			{ principal: page.as },
		);
		await browser.wait("!document.documentElement.dataset.rfTheme");
		assert.equal(await style("[data-message]", "fontSize"), "18px");
		assert.equal(await style("[data-coding-rail-open]", "width"), "58px");
		assert.equal(await style("[data-coding-drawer-kept]", "colorScheme"), await style("html", "colorScheme"));
		assert.equal(await style("[data-coding-pi-mark] rect", "fill"), "rgb(228, 138, 122)");
		assert.deepEqual(browser.errors, []);
	} finally {
		await page.close(context);
	}
});

it("Pineapple and Straight Edge request a light machine name without changing Pi's preference", async (t) => {
	const source = await copyFixture(t);
	const page = await openPage({ plugins: [source], viewport: DESKTOP, as: owner, colorScheme: "light" }, context);
	const { browser, server } = page;
	try {
		// The native controls live above the web view: simulate the app's
		// side of Pi's v1 handshake and record the appearance it receives.
		await browser.call("Page.addScriptToEvaluateOnNewDocument", {
			source: `(()=>{
			window.__appearance=[];
			const values={
				insets:{top:52,right:0,bottom:0,left:0},
				titlebarArea:{x:240,y:0,width:innerWidth-240,height:52},
				regions:[{id:"pi-switcher",x:100,y:8,width:132,height:36}]
			};
			window.webkit={messageHandlers:{piHost:{postMessage(message){
				if(message.kind==="hello"){
					window.__appearance.push(message.appearance);
					setTimeout(()=>window.dispatchEvent(new CustomEvent("pi-host",{detail:{
						kind:"hello", version:1, sequence:1, values, capabilities:[]
					}})),0);
				}
				if(message.kind==="appearance") window.__appearance.push(message.preference);
			}}}};
		})()`,
		});
		await page.open("/?modal=pi.chrome.me/preferences");
		await browser.settled(toggle);
		await browser.click(toggle);
		await browser.wait(active);
		await browser.click('[data-rf-option="pineapple"]');
		await browser.wait('window.__appearance.at(-1)==="dark"');
		const bar = 'getComputedStyle(document.querySelector("[data-title-bar]"))';
		assert.equal(await browser.evaluate(`${bar}.color`), "rgb(245, 251, 248)");
		await browser.click('[data-rf-option="elanor"]');
		await browser.wait('window.__appearance.at(-1)==="system"');
		await browser.click('[data-rf-option="eink"]');
		await browser.wait('window.__appearance.at(-1)==="dark"');
		assert.equal(await browser.evaluate(`${bar}.backgroundColor`), "rgb(34, 34, 34)");
		assert.equal(await browser.evaluate(`${bar}.color`), "rgb(245, 245, 243)");
		assert.equal(await browser.evaluate("getComputedStyle(document.documentElement).colorScheme"), "light");
		await server.host.root(
			async (ctx) => {
				const pref = await ctx.get(MyPreferences, { key: "pi.chrome.theme" });
				assert.equal(pref.current.value.value, "system");
				await pref.set({ version: 1, value: "light" }, ctx);
			},
			context,
			{ principal: page.as },
		);
		await browser.wait('window.__appearance.includes("light") && window.__appearance.at(-1)==="dark"');
		await browser.click('[data-rf-option="pineapple"]');
		await browser.wait('document.documentElement.dataset.rfTheme==="pineapple"');
		assert.equal(await browser.evaluate("window.__appearance.at(-1)"), "dark");
		await browser.click(toggle);
		await browser.wait(
			'window.__appearance.at(-1)==="light" && !document.documentElement.hasAttribute("data-rf-dark-host")',
		);
		assert.notEqual(await browser.evaluate(`${bar}.backgroundColor`), "rgb(34, 34, 34)");
		assert.deepEqual(browser.errors, []);
	} finally {
		await page.close(context);
	}
});

it("Straight Edge’s shared browser header uses graphite with a white active tab", async (t) => {
	const source = await copyFixture(t);
	const page = await openPage({ plugins: [source], viewport: DESKTOP, as: owner, colorScheme: "light" }, context);
	const { browser, server } = page;
	try {
		const store = await thingsStore(server.host, context);
		const session = await store.makeWorkspace(
			{
				workspace: store.pi,
				kind: SessionWorkspace.name,
				name: "Shared browser row",
				input: {},
				by: { kind: "plugin", plugin: ids.plugin("test.maker") },
			},
			context,
		);
		const notes = await store.make(
			{
				workspace: session,
				name: "Field notes",
				kind: DocumentKind.name,
				input: {},
				by: { kind: "plugin", plugin: ids.plugin("test.maker") },
			},
			context,
		);
		await server.host.root(
			async (ctx) => {
				const enabled = await ctx.get(MyPreferences, { key: ReframeEnabled.name });
				await enabled.set({ version: 1, value: true }, ctx);
				const theme = await ctx.get(MyPreferences, { key: ReframeTheme.name });
				await theme.set({ version: 1, value: "eink" }, ctx);
			},
			context,
			{ principal: page.as },
		);
		await page.open(`/w/${store.pi}/${session}?app=pi.coding.app`);
		await browser.settled('[data-frame][data-bar="row"] [data-coding-sidebar]');
		await browser.wait('document.documentElement.dataset.rfTheme === "eink"');
		const geometry = () =>
			browser.evaluate<{
				paint: string;
				rail: string;
				reserved: number;
				top: number;
				height: number;
				right: number;
				divider: number;
				tabStart: number;
				tabPaint: string;
				tabInk: string;
				barPaint: string;
				stripPaint: string;
				addInk: string;
				accountInk: string;
				inactiveInk?: string;
				menuInk?: string;
			}>(`(() => {
			const rail = document.querySelector('[data-coding-sidebar]');
			const band = rail.querySelector(':scope > [data-coding-title-row]');
			const frame = rail.closest('[data-frame]');
			const tab = frame.querySelector('[data-pane-tab=transcript]');
			const rect = band.getBoundingClientRect();
			const strip = tab.closest('[data-pane-tabs]');
			const color = selector => {
				const element = frame.querySelector(selector);
				return element ? getComputedStyle(element).color : undefined;
			};
			return {
				paint: getComputedStyle(band).backgroundColor,
				rail: getComputedStyle(rail).backgroundColor,
				reserved: parseFloat(getComputedStyle(frame, '::before').width),
				top: rect.top, height: rect.height, right: rect.right,
				divider: rail.getBoundingClientRect().right,
				tabStart: tab.getBoundingClientRect().left, tabPaint: getComputedStyle(tab).backgroundColor,
				tabInk: getComputedStyle(tab).color,
				barPaint: getComputedStyle(frame).backgroundImage,
				stripPaint: getComputedStyle(strip).backgroundColor,
				addInk: color('[data-coding-add] svg'), accountInk: color('[data-title-bar] [data-account]'),
				inactiveInk: color('[data-pane-tab]:not([data-active])'), menuInk: color('[data-pane-group-menu] svg'),
			};
		})()`);
		assert.equal((await geometry()).paint, "rgba(0, 0, 0, 0)");
		assert.equal((await geometry()).stripPaint, "rgb(255, 255, 255)");
		// Simulate the shared host’s dimensions and the marker set by its
		// appearance handshake (covered by the separate native host test).
		await browser.evaluate(`(() => {
			const root = document.documentElement;
			root.setAttribute('data-rf-dark-host', '');
			for (const [key, value] of Object.entries({
				'titlebar-area-x': '240px', 'titlebar-area-y': '8px', 'titlebar-area-height': '44px',
				'titlebar-area-width': 'calc(100vw - 240px)',
			})) root.style.setProperty('--' + key, value);
		})()`);
		const checkBand = async () => {
			const box = await geometry();
			assert.equal(box.paint, "rgb(34, 34, 34)");
			assert.equal(box.rail, "rgb(234, 234, 231)");
			assert.deepEqual([box.top, box.height, box.reserved], [8, 44, 240]);
			assert.ok(box.right > box.reserved + 32, "paint extends past the native controls");
			assert.ok(box.divider - box.right <= 1, "paint reaches the divider’s inner edge");
			assert.equal(box.divider, box.tabStart);
			assert.equal(box.tabPaint, "rgb(255, 255, 255)");
			assert.equal(box.tabInk, "rgb(17, 17, 17)");
			assert.equal(box.stripPaint, "rgb(48, 48, 46)");
			assert.match(box.barPaint, /linear-gradient\(rgb\(48, 48, 46\), rgb\(48, 48, 46\)\)/);
			assert.equal(box.addInk, "rgb(245, 245, 243)");
			assert.equal(box.accountInk, "rgb(245, 245, 243)");
			return box.divider;
		};
		const before = await checkBand();
		const splitter = "[data-coding-splitter]";
		const grip = await browser.box(splitter);
		await browser.drag(splitter, grip.x + 64, grip.y + grip.height / 2);
		assert.ok((await checkBand()) > before + 50);
		const chat = "[data-pane-tab=transcript] button";
		const tab = async (modifiers = 0) => {
			for (const type of ["keyDown", "keyUp"]) {
				await browser.call("Input.dispatchKeyEvent", {
					type,
					key: "Tab",
					code: "Tab",
					windowsVirtualKeyCode: 9,
					modifiers,
				});
			}
		};
		await browser.click(chat);
		const edges = await browser.evaluate<string[]>(`(() => {
			const active = document.querySelector('[data-pane-tab=transcript][data-active]');
			const edge = getComputedStyle(active, '::before');
			return [edge.borderBlockStartWidth, edge.borderInlineEndWidth, getComputedStyle(active).boxShadow];
		})()`);
		assert.equal(edges[0], "0px");
		assert.notEqual(edges[1], "0px");
		assert.match(edges[2], /-3px/);
		await tab();
		await browser.wait('document.activeElement.matches("[data-coding-add]:focus-visible")');
		const addFocus = await browser.evaluate(`(() => {
			const css = getComputedStyle(document.activeElement);
			return [css.outlineColor, css.outlineStyle];
		})()`);
		assert.deepEqual(addFocus, ["rgba(255, 255, 255, 0.65)", "solid"]);
		await tab(8);
		await browser.wait('document.activeElement.matches("[data-pane-tab=transcript] button:focus-visible")');
		assert.equal(
			await browser.evaluate(`getComputedStyle(document.activeElement.closest('[data-pane-tab]')).outlineColor`),
			"rgb(17, 17, 17)",
		);

		// Use a real document tab and native drag to check the inactive state
		// and group menu on the same strip as Chat.
		await browser.click("[data-coding-add]");
		await browser.click(`[data-coding-add-thing="${notes}"]`);
		const notesTab = `[data-pane-tab="thing:${notes}"] button`;
		await browser.settled(notesTab);
		const chatBox = await browser.box(chat);
		await browser.drag(notesTab, chatBox.x + chatBox.width - 4, chatBox.y + chatBox.height / 2);
		await browser.click(chat);
		await browser.wait('!!document.querySelector("[data-pane-tab]:not([data-active])")');
		assert.equal((await geometry()).inactiveInk, "rgb(211, 211, 207)");
		assert.equal((await geometry()).menuInk, "rgb(245, 245, 243)");
		await checkBand();
		if (process.env.THEME_SHOTS) await browser.screenshot(join(process.env.THEME_SHOTS, "eink-shared-row.png"));

		await browser.call("Emulation.setEmulatedMedia", { features: [{ name: "forced-colors", value: "active" }] });
		assert.equal((await geometry()).barPaint, "none");
		await browser.call("Emulation.setEmulatedMedia", { features: [{ name: "forced-colors", value: "none" }] });
		await checkBand();
		await browser.click("[data-coding-rail-collapse]");
		await browser.wait(`document.querySelector('[data-coding-sidebar][data-collapsed]')`);
		assert.notEqual((await geometry()).paint, "rgb(34, 34, 34)");
		await browser.evaluate('document.documentElement.removeAttribute("data-rf-dark-host")');
		await browser.click("[data-coding-rail-collapse]");
		await browser.wait(`document.querySelector('[data-coding-sidebar]:not([data-collapsed])')`);
		const plain = await geometry();
		assert.equal(plain.paint, "rgba(0, 0, 0, 0)");
		assert.equal(plain.stripPaint, "rgb(255, 255, 255)");
		assert.equal(plain.barPaint, "none");
		assert.deepEqual(browser.errors, []);
	} finally {
		await page.close(context);
	}
});

it("Pineapple animates the native working cell in place and respects reduced motion", async (t) => {
	const source = await copyFixture(t);
	// Hold a real Pi mark in each state; don't race the short-lived progress
	// message of a faux session or rely on how fast a machine renders a reply.
	const probe = join(source, "..", "mark-probe");
	await mkdir(probe);
	await writeFile(
		join(probe, "plugin.json"),
		JSON.stringify({
			name: "reframe.mark-probe",
			version: "0.1.0",
			title: "Mark probe",
			description: "Keeps the working mark visible for a test.",
			requires: ["pi.transcript"],
		}),
	);
	await writeFile(
		join(probe, "web.tsx"),
		`
		import {defineFacet} from "@earendil-works/pi-roam/v1";
		import {pageHold,createPortal} from "@earendil-works/pi-roam/v1/web";
		import {WorkingMark} from "@earendil-works/pi-roam/v1/web/transcript";
		export default defineFacet((_host,self)=>pageHold(self,()=>createPortal(
			<span id="rf-test-working" data-transcript-working="">
				<WorkingMark working/><WorkingMark working={false}/>
			</span>, document.body)));
	`,
	);
	const page = await openPage({ plugins: [source, probe], viewport: DESKTOP, as: owner }, context);
	const { browser } = page;
	try {
		await browser.call("Emulation.setEmulatedMedia", {
			features: [{ name: "prefers-reduced-motion", value: "no-preference" }],
		});
		await page.open("/?modal=pi.chrome.me/preferences");
		const mark = 'document.querySelector("#rf-test-working [data-working]")';
		await browser.wait(mark);
		const paint = `getComputedStyle(${mark}).backgroundImage`;
		const native = await browser.evaluate(paint);
		const size = `[${mark}.offsetWidth,${mark}.offsetHeight]`;
		assert.deepEqual(await browser.evaluate(size), [16, 16]);
		await browser.settled(toggle);
		await browser.click(toggle);
		await browser.wait(active);
		await browser.click('[data-rf-option="pineapple"]');
		await browser.wait('document.documentElement.dataset.rfTheme==="pineapple"');
		assert.notEqual(await browser.evaluate(paint), native);
		assert.equal(await browser.evaluate(`${mark}.nextElementSibling.getAnimations().length`), 0);
		const animation = await browser.evaluate(`(async () => {
			const el=${mark};
			const css = getComputedStyle(el);
			const image=new Image();
			image.src=css.backgroundImage.split('"')[1];
			await image.decode();
			const loop = el.getAnimations()[0];
			loop.pause();
			loop.currentTime=1250;
			const whole=css.backgroundPositionX;
			loop.currentTime=3750;
			return [el.offsetWidth,el.offsetHeight,image.naturalWidth/image.naturalHeight,whole,css.backgroundPositionX];
		})()`);
		assert.deepEqual(animation, [16, 16, 121, "25%", "75%"]);
		await browser.call("Emulation.setEmulatedMedia", {
			features: [{ name: "prefers-reduced-motion", value: "reduce" }],
		});
		await browser.wait(`getComputedStyle(${mark}).animationName==="none"`);
		assert.equal(await browser.evaluate(`getComputedStyle(${mark}).backgroundPositionX`), "25%");

		await browser.click('[data-rf-option="elanor"]');
		await browser.wait("!document.documentElement.dataset.rfTheme");
		assert.equal(await browser.evaluate(paint), native);
		await browser.click('[data-rf-option="pineapple"]');
		await browser.wait('document.documentElement.dataset.rfTheme==="pineapple"');
		await browser.click(toggle);
		await browser.wait(`!${active}`);
		assert.equal(await browser.evaluate(paint), native);
		assert.deepEqual(browser.errors, []);
	} finally {
		await page.close(context);
	}
});

it("Pineapple’s shoreline has a keyboard- and touch-accessible bottle and one quiet crab", async (t) => {
	const source = await copyFixture(t);
	const shore = join(source, "pineapple-shore.tsx");
	const production = await readFile(shore, "utf8");
	const delay = "30000 + Math.random() * 35000";
	assert.ok(production.includes(delay));
	// Use the real timer and CSS animation without delaying the whole browser test.
	await writeFile(shore, production.replace(delay, "120"));
	const page = await openPage({ plugins: [source], viewport: DESKTOP, as: owner }, context);
	const { server, browser } = page;
	const bottle = "[data-rf-bottle]";
	const note = "[data-rf-bottle-note]";
	const crab = "[data-rf-crab]";
	const motion = (value: string) =>
		browser.call("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value }] });
	try {
		const store = await thingsStore(server.host, context);
		const session = await store.makeWorkspace(
			{
				workspace: store.pi,
				kind: SessionWorkspace.name,
				name: "A quiet cove",
				input: {},
				by: { kind: "plugin", plugin: ids.plugin("test.maker") },
			},
			context,
		);
		await motion("reduce");
		await page.open("/?modal=pi.chrome.me/preferences");
		await browser.settled(toggle);
		await browser.click(toggle);
		await browser.wait(active);
		await browser.click('[data-rf-option="pineapple"]');
		await browser.wait('document.documentElement.dataset.rfTheme === "pineapple"');
		await page.open(`/w/${store.pi}/${session}?app=pi.coding.app`);
		await browser.settled(bottle);
		await browser.evaluate(`document.querySelector("${bottle}").focus()`);
		await browser.enter();
		await browser.settled(note);
		assert.match(await browser.text(note), /If found, return to the sea\. Do not assign to agent\./);
		if (process.env.THEME_SHOTS) await browser.screenshot(join(process.env.THEME_SHOTS, "bottle.png"));
		await browser.escape();
		await browser.wait(`!document.querySelector("${note}") && document.activeElement.matches("${bottle}")`);
		assert.equal(await browser.evaluate(`document.querySelector("${crab}") === null`), true);

		const landscape = 'getComputedStyle(document.querySelector("[data-transcript]").parentElement).backgroundImage';
		assert.doesNotMatch(await browser.evaluate<string>(landscape), /waterfall/);
		await motion("no-preference");
		await browser.wait(`document.querySelector("${crab}")?.getAnimations().length === 1`);
		assert.equal(
			await browser.evaluate(`document.querySelector("${crab}").getAnimations()[0].effect.getTiming().duration`),
			60000,
		);
		assert.equal(await browser.evaluate(`getComputedStyle(document.querySelector("${crab}")).pointerEvents`), "none");
		assert.equal(
			await browser.evaluate(`(() => {
			const runway = document.querySelector("${crab}").parentElement;
			return runway.clientWidth > 44 && runway.clientWidth === runway.parentElement.clientWidth;
		})()`),
			true,
		);
		if (process.env.THEME_SHOTS) {
			await browser.evaluate(
				`document.querySelector('.rf-runway').getAnimations({subtree:true}).forEach(a => { a.pause(); a.currentTime = 32400; })`,
			);
			await browser.screenshot(join(process.env.THEME_SHOTS, "crab.png"));
		}
		await browser.evaluate(`document.querySelector("${crab}").getAnimations()[0].finish()`);
		await browser.wait(`!document.querySelector("${crab}")`);
		await browser.size(PHONE);
		await browser.settled(bottle);
		await browser.click(bottle);
		await browser.settled(note);
		assert.match(await browser.text(note), /Do not assign to agent/);
		if (process.env.THEME_SHOTS) await browser.screenshot(join(process.env.THEME_SHOTS, "bottle-phone.png"));
		assert.equal(await browser.evaluate(`document.querySelector("${crab}") === null`), true);
		await server.host.root(
			async (ctx) => {
				const pref = await ctx.get(MyPreferences, { key: ReframeTheme.name });
				await pref.set({ version: 1, value: "elanor" }, ctx);
			},
			context,
			{ principal: page.as },
		);
		await browser.wait(`!document.querySelector("${bottle}") && !document.querySelector("${note}")`);
		assert.deepEqual(browser.errors, []);
	} finally {
		await page.close(context);
	}
});
