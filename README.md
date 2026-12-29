# UX-reframe · UI Themes

Four ways to read and write in [Pi Roam](https://docs.earendil.com/pi/latest/roam). Pick a theme for yourself without changing anyone else’s view or overwriting Pi’s own Light, Dark or System setting.

Part of the **[UX-reframe plugin collection](https://github.com/search?q=user%3Asmeidu+topic%3Api-roam-ux-reframe&type=repositories)**. Works on its own or alongside [UX-reframe · Overview](https://github.com/smeidu/pi-roam-ux-reframe-overview).

| opinionated Elanor | E-ink |
| --- | --- |
| ![Pi’s light appearance with a teal Send button](docs/elanor.webp) | ![Charcoal sidebar and monochrome conversation on pale paper](docs/eink.webp) |
| **smeidu’s choice** | **Pineapple** |
| ![Tan chat with cream messages and a round brown-red Send button](docs/smeidu.webp) | ![Rainforest landscape with dark glass message cards and gold controls](docs/pineapple.webp) |

*The same fictional conversation in an isolated test Pi. Select an image for a closer look.*

## Install

A Pi owner can open **Plugins → Add plugin**, enter this Git source, review it and apply the change:

```text
git:github.com/smeidu/pi-roam-ux-reframe-themes@main
```

Then open **Your settings → Preferences → Appearance**, turn on **UX-reframe · UI Themes** and select a theme. Changes take effect immediately and follow your sign-in on this Pi. Switch it off to restore Pi’s appearance without forgetting your choice. It starts off for new users.

Follow `main` for updates you can review in Plugins, or pin `git:github.com/smeidu/pi-roam-ux-reframe-themes@v0.1.2`. Install only one source. If replacing a local copy of `smeidu.reframe`, remove its source first. The plugin ID and both appearance preference keys are unchanged. Distributed through GitHub, not npm.

## Pick a theme

- **opinionated Elanor** (default) follows Pi’s appearance and highlights the available Send button in teal.
- **E-ink** pairs a charcoal sidebar with light paper, black ink, crisp rules, monospaced sender labels and reduced fades. Critical errors retain color.
- **smeidu’s choice** uses the [UX-reframe microsite’s](https://roam-reframed.smeidu.com/) Ember palette: a tan conversation background, cream surfaces and brown-red actions. The composer and messages have rounded corners, and Send is circular. The model selector shows a short name such as **Astra**, **Grok** or **Opus** beside the thinking level. Open the selector to see full model names, versions and providers. It prefers ALLO if installed, with bundled Roboto as fallback. On phones, conversation text is 18px at default scale.
- **Pineapple** adds a Kauaʻi-inspired rainforest, translucent cards and golden controls. While Pi works, a tiny pineapple grows, winks and stacks into rings. Reduce Motion keeps it still.

In **smeidu’s choice** and **Pineapple**, open **…** in the composer for location and session figures. Below an answer, Copy stays visible and **…** offers Quote and the timestamp.

## What the plugin does

The server registers two personal preferences: enabled and theme. No provider sign-in, external asset requests or analytics. The plugin styles Pi’s web interface, not embedded pages. In hosted windows, E-ink and Pineapple ask Pi’s host bridge for light icons on the dark machine header. Leaving those themes restores the current Pi preference.

Tested with **Pi Roam 1.12.0** and the built-in Preferences, Page frame and Transcript plugins. The menus replace Pi’s `ComposerFooterView` and `AnswerFoot` components, delegating to the built-ins for the other themes. Other plugins replacing those same components can conflict.

## Development

Use Node 26.15.1 or later and Chrome or Chromium:

```sh
npm ci --ignore-scripts
npm run check
npm test
```

The tests use disposable Pi instances, a simulated model and an isolated browser. Set `THEME_SHOTS` to an existing directory to capture the four desktop previews and a phone view of smeidu’s choice as PNGs.

Roboto and Roboto Mono are bundled as local subsets; see [font provenance](fonts/provenance.json) and the [Roboto](fonts/Roboto-OFL.txt) and [Roboto Mono](fonts/RobotoMono-OFL.txt) licenses. The landscape is an original generated illustration. Open `art/pineapple.html` locally to preview the working mark. To rebuild the sprite, save the 2× strip and run `cwebp -lossless -m 6 pineapple-strip.png -o images/pineapple-strip.webp`.

Independent community plugin by [smeidu](https://github.com/smeidu).
