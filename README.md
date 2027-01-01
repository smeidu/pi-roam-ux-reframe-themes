# UX-reframe · UI Themes

Four ways to read and write in [Pi Roam](https://docs.earendil.com/pi/latest/roam). Pick a theme for yourself without changing anyone else’s view or overwriting Pi’s own Light, Dark or System setting.

**[Pi Roam Reframed](https://roam-reframed.smeidu.com/)** · [Compare the four themes](https://roam-reframed.smeidu.com/#themes) · [Install](#install)

Part of the **[UX-reframe plugin collection](https://github.com/search?q=user%3Asmeidu+topic%3Api-roam-ux-reframe&type=repositories)**. Works on its own or alongside [UX-reframe · Overview](https://github.com/smeidu/pi-roam-ux-reframe-overview).

<a href="docs/ui-themes.webp"><picture><source media="(prefers-reduced-motion: no-preference)" srcset="docs/ui-themes-motion.webp"><img src="docs/ui-themes.webp" alt="The same coastal walk chat in opinionated Elanor, Straight Edge, Roundacotta and Pineapple. The miniature pineapple beside the fourth label previews Pi’s working indicator."></picture></a>

*One sample conversation, four themes. Select the comparison to enlarge it. The quota meters show fictional readings from the optional Usage plugin.*

| Theme | Desktop | Phone |
| --- | --- | --- |
| opinionated Elanor | [Desktop](docs/elanor.webp) | [Phone](docs/elanor-phone.webp) |
| Straight Edge | [Desktop](docs/eink.webp) | [Phone](docs/eink-phone.webp) |
| Roundacotta | [Desktop](docs/smeidu.webp) · [New Chat](docs/smeidu-new-chat.webp) | [Phone](docs/smeidu-phone.webp) |
| Pineapple | [Desktop](docs/pineapple.webp) | [Phone](docs/pineapple-phone.webp) |

## Install

A Pi owner can open **Plugins → Add plugin**, enter this Git source, review it and apply the change:

```text
git:github.com/smeidu/pi-roam-ux-reframe-themes@main
```

Then open **Your settings → Preferences → Appearance**, turn on **UX-reframe · UI Themes** and select a theme. Changes take effect immediately and follow your sign-in on this Pi. Switch it off to restore Pi’s appearance without forgetting your choice. It starts off for new users.

Follow `main` for updates you can review in Plugins, or pin `git:github.com/smeidu/pi-roam-ux-reframe-themes@v0.1.30`. Install only one source. If replacing a local copy of `smeidu.reframe`, remove its source first. The plugin ID and both appearance preference keys are unchanged. Distributed through GitHub, not npm.

## Pick a theme

All four themes keep navigation at the top on phones. At default scale, chat and composer text are 18px, secondary controls 16px and small labels 14px. Standalone browsers have a 58px sidebar button. With the Sidebar plugin, the shared Radius header has a wider sidebar outline and more space before the connection dot. Turning UI Themes off restores Pi’s defaults.

- **opinionated Elanor** (default) follows Pi’s appearance and highlights the available Send button in teal.
- **Straight Edge** pairs a soft gray sidebar and white toolbar keys with fine checkerboard shadows on your messages, black ink, crisp rules, monospaced sender labels and reduced fades. The hosted browser header pairs charcoal machine controls with a graphite tab strip and a white active tab. The main UI and chat font is [Allo](https://allo.joshpuckett.me/), bundled locally. Code and sender labels stay in Roboto Mono. Critical errors retain color.
- **Roundacotta** uses the [UX-reframe microsite’s](https://roam-reframed.smeidu.com/) Ember palette: an ivory sidebar, cream surfaces and ember actions. On desktop, a quiet paper gradient runs through chat, Overview, and other Pi views in both Light and Dark, with dotted elevation contours only on the New Chat screen. Phones retain the flat Ember canvas. The composer and messages have rounded corners, and Send is circular. The UI and chat use bundled Roboto. Code and the name in the desktop title bar use bundled Roboto Mono.
- **Pineapple** uses Space Grotesk for UI and chat and Roboto Mono for code. It keeps your messages on soft yellow with black text, and Pi’s answers on dark glass. It pairs translucent cards and golden controls with **Sunset Save Point**, a pixel-art cove inspired by Kauaʻi. Look for jungle cliffs, a waterfall, a little sailboat and a pineapple in sunglasses. While Pi works, a tiny pineapple grows, winks and stacks into rings. Use the eye beside Chat to hide the conversation without hiding the composer. Show it again with the same button or send a prompt. The waterfall flows continuously. Watch for a crab scuttling behind the pineapple before swimming out and diving. Reduce Motion keeps the waterfall and working mark still and skips the crab. [Desktop](docs/pineapple.webp) · [Phone](docs/pineapple-phone.webp) · [Wallpaper](images/coast-wide.webp)

All four themes show a short model name, thinking level and **…** in the composer. Open the picker for full model and provider names or **…** for location and session figures. Below an answer, Copy stays visible and **…** offers Quote and the timestamp.

## What the plugin does

The server registers two personal preferences: enabled and theme. No provider sign-in, external asset requests or analytics. The plugin styles Pi’s web interface, not embedded pages. In hosted windows, Straight Edge and Pineapple ask Pi’s host bridge for light icons on the dark machine header. Leaving those themes restores the current Pi preference.

Tested with **Pi Roam 1.12.0** and the built-in Preferences, Page frame and Transcript plugins. The menus replace Pi’s `ComposerFooterView` and `AnswerFoot` components, delegating to the built-ins for the other themes. Other plugins replacing those same components can conflict.

## Development

Use Node 26.15.1 or later and Chrome or Chromium:

```sh
npm ci --ignore-scripts
npm run check
npm test
```

The tests use disposable Pi instances, a simulated model and an isolated browser. Set `THEME_SHOTS` to an existing directory to capture the desktop and phone previews as PNGs.

Space Grotesk, Allo, Roboto and Roboto Mono are bundled locally. See [font provenance](fonts/provenance.json) and the [Space Grotesk](fonts/SpaceGrotesk-OFL.txt), [Allo](fonts/Allo-OFL.txt), [Roboto](fonts/Roboto-OFL.txt) and [Roboto Mono](fonts/RobotoMono-OFL.txt) licenses.

**Pineapple artwork.** The four pixel-art compositions ship as local lossless WebPs. To redraw them, run `python3 art/coast.py` with Pillow 11.3.0 installed. No Python or image service is needed to use the theme.

Open `art/pineapple.html` locally to preview the working mark. To rebuild the sprite, save the 2× strip and run `cwebp -lossless -m 6 pineapple-strip.png -o images/pineapple-strip.webp`.

## Feedback

What works well for you, and what gets in the way? Send me feedback on [X (@smeidu)](https://x.com/smeidu) or by email at [markus@smeidu.com](mailto:markus@smeidu.com).

— Markus Schmeiduch

## License

UX work: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · Plugin code: [MIT](LICENSE)

CC BY 4.0 covers my UX research and design work on [Pi Roam Reframed](https://roam-reframed.smeidu.com/). The artwork shipped with this plugin is also available under MIT. [Space Grotesk](fonts/SpaceGrotesk-OFL.txt), [Allo](fonts/Allo-OFL.txt), [Roboto](fonts/Roboto-OFL.txt) and [Roboto Mono](fonts/RobotoMono-OFL.txt) remain under the SIL Open Font License 1.1.
