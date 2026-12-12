# Mercury — Theme Plugin for Hermes Desktop

![Mercury — Interactive 3D starfield & smoked-glass theme for Hermes Desktop](media/catalog-cover.jpg)

**Mercury** brings an interactive 3D sky-sphere starfield, fractal deep-field zoom, lunar-phase ambience, Sora typography, and smoked-glass panels to **Hermes Desktop** (both the redesigned Portal interface and the Classic interface).

![Mercury theme on New Chat — 3D starfield, nebulae, pointer constellations, and smoked-glass composer](media/mercury-new-chat.jpg)

![Mercury Appearance controls — cosmic accent swatches, star density, drift speed, live lunar ambience, and glass depth](media/mercury-settings.jpg)

## Highlights

- **Interactive 3D Sky Sphere & Fractal Deep Field**
  - Up to **7,000 stars** across a tilted galactic band with procedural nebulae, star halos, and shooting stars.
  - **42-octave fractal deep field** that blooms continuously as you zoom in (up to $10^9\times$ magnification).
  - **Tactile gestures on open sky** (never hijacks chat scrolling, buttons, or text selection):
    - **Drag** open sky to orbit with smooth rotational inertia.
    - **Scroll / pinch** open sky (e.g. New Chat or margins) to zoom into deep space.
    - **Click / tap** open sky to send an accent ripple wave through nearby stars.
    - **Hover** open sky to illuminate faint pointer constellations.
    - **Double-click** open sky to smoothly reset zoom back to $1\times$.
    - **Hold `Alt`** to orbit or zoom from anywhere in the window.
- **Dive on Message Send**
  - Brief ~0.9-second forward star-warp **Dive** pulse when you send a prompt (`host.state.busy` start), settling smoothly back to pinpoint stars.
- **Real-Time Lunar Ambience**
  - Sky brightness, nebula density, and airglow follow tonight's astronomical **Moon illumination** (`0%` pitch-black New Moon → `100%` luminous indigo Full Moon), recalculated locally with zero network requests.
  - Toggle **Manual ambience** anytime to dial in your exact sky glow (`0% – 100%`).
- **22 Chromatically Ordered Cosmic Accents & Smoked Glass**
  - Defaults to **Nous Blue** (`#0000f2`) on first start, with live switching across 22 cosmic accents arranged in chromatic order: **Nous Blue**, **Cobalt Star**, **Sky**, **Electric Cyan**, **Mint**, **Neon Green**, **Acid Lime**, **Neon Yellow**, **Golden Yellow**, **Solar Yellow** (`#f0cf29`), **Amber**, **Burnished Gold**, **Antiqued Gold**, **Solar Flare**, **Supernova Coral**, **Crimson Pulse**, **Scarlet Red**, **Rose Quartz**, **Nebula Magenta**, **Violet**, **Ultraviolet**, and moonlight **Quicksilver**.
  - Also tints the command-bar **Send / Voice CTA** button, glass user bubbles, sidebar seam, statusbar moon pill, Aperture intro beam, and 3D starfield nebulae with automatic WCAG contrast ink.
  - Three smoked-glass readability presets (**Clear**, **Balanced**, **Deep**) plus an automatic high-contrast observatory frost veil if Hermes is switched to Light mode.
- **Pure Mercury Space Typography & Smoked-Glass Geometry**
  - **Top-left celestial wordmark (`CHATS`):** `12px` uppercase **Sora** with `0.34em` wide tracking (replacing Portal's `32px` condensed `Oswald`).
  - **Sora `200`–`400` hierarchy:** ExtraLight `200` on New Chat display greetings, Light `300` across sidebar rows, composer, and chat prose, and `.22em` spaced capitals on section headers.
  - **Cosmic glass surfaces:** `24px` pill smoked-glass command bar with an accent-to-violet bottom laser glow, glowing `1px` vertical sidebar seam on hover (mirrored on the right-hand Files / Overview / Review tool panel, which shares the sidebar's smoked-glass fill), and accent-tinted frosted user message bubbles (`18px 18px 6px 18px`).
  - **Statusbar Moon Readout:** Quiet breathing `● Mercury · <Moon phase> · <pct>% lit` pill in the bottom statusbar (toggleable in Settings).
- **Aperture Shutter Intro on New Chat Creation**
  - Three-beat Aperture beam split (horizontal accent laser → parting black shutters onto a decompressing accent bloom → smooth UI fade-in), contained to the **active chat pane** only — the sidebar, titlebar, statusbar and other split panes stay still — strictly when **creating a New Chat** (never on app startup or when switching back from Hermes Market / Settings), without blocking keyboard input (`prefers-reduced-motion` aware, toggleable in Settings).
- **A Hermetic Principle on Every New Chat**
  - Like Mercury Space, a new chat shows one of the seven Hermetic principles in Sora ExtraLight above the centred command bar, with a fresh one each time. Hermes Desktop only greets brand-new installs, so the plugin paints the line itself on every new chat, hides Desktop's newcomer greeting, and steps aside when Desktop's check-in card is due. It is painted by CSS, so it can't be selected or read by screen readers.
- **Companion CLI / TUI Skin**
  - Includes [`skins/mercury.yaml`](skins/mercury.yaml) for matching terminal colors.

---

## Install

Requires **Hermes Agent `>=0.23.1`** with **Hermes Desktop**.

### Option 1 — In Hermes Desktop (No Terminal Needed)

1. Open **Hermes Market → Plugins** (or **Capabilities → Plugins** in the classic interface) and click **Install from URL** / **Install plugin**.
2. Paste:
   ```text
   https://github.com/NicholasZCode/hermes-mercury-theme-plugin
   ```
3. Switch to the theme from **Settings → Appearance → Theme → Mercury**, via `⌘K` / `Ctrl+K` (**Mercury: Apply theme**), or by typing `/skin mercury` in chat.

### Option 2 — From the CLI

```bash
hermes plugins install https://github.com/NicholasZCode/hermes-mercury-theme-plugin
```

Then in **Hermes Desktop**, open **Hermes Market → Plugins**, select **Mercury**, enable **Desktop**, and apply the **Mercury** theme.

### Local Development / Side-Load

```bash
npm install
npm run check          # tsc + unit/bundle tests + esbuild -> desktop/plugin.js
npm run install:local  # copies desktop/plugin.js into $HERMES_HOME/desktop-plugins/mercury/
```

After running `npm run install:local`, open Hermes Desktop and run `⌘K` / `Ctrl+K` → **Reload desktop plugins**.

### Optional Companion CLI / TUI Skin

To match your terminal (`hermes` CLI / TUI) to Mercury:

```bash
mkdir -p ~/.hermes/skins
cp skins/mercury.yaml ~/.hermes/skins/mercury.yaml
hermes config set display.skin mercury
```

---

## Controls & Command Palette

- **Settings → Appearance**: Compact **Mercury** card (shows live lunar phase & illumination; expands when active to reveal all 22 Accent swatches, Stars, Drift, Ambience, and Glass depth).
- **Settings → Plugins → Mercury**: Full control panel including **Dive on message send**, **Aperture on new chat**, **Dive**, **Reset zoom**, **Replay intro**, and **Reset defaults**.
- **Command Palette (`⌘K` / `Ctrl+K`)**:
  - `Mercury: Apply theme`
  - `Mercury: Trigger warp dive`
  - `Mercury: Play Aperture intro`
  - `Mercury: Reset starfield zoom`
  - `Mercury: Cycle accent`
  - `Mercury: Cycle glass depth (Clear, Balanced, Deep)`
  - `Mercury: Toggle moon ambience override`

---

## Disclosure (Hermes Plugin Catalog Rule 13)

- **Theme-only Desktop plugin** (`provides_tools: []`, `provides_hooks: []`): runs no Python code, spawns no processes, reads no credentials or files, and makes no telemetry or API requests.
- **DOM & Styles**: registers exclusively through `@hermes/plugin-sdk` (`THEMES_AREA`, `APPEARANCE_AREAS.extra`, `STATUSBAR_AREAS.right`, `PALETTE_AREA`, `ctx.registerSettingsPage`, `createBudgetedLoop`, `ctx.storage`). While `mercury` is the active theme, it mounts one fixed background layer (`#mercury-backdrop`, containing a 2D `<canvas>` and readability veil), two `<style>` elements clearing Desktop's stage/canvas fills via `--portal-*` / `--ui-*` tokens, sets one `--sp-principle` custom property on `<html>` (the new-chat principle, drawn by CSS above the centred composer on `[data-chat-landing='true']`), and an optional 1.65s `#mercury-intro` shutter overlay on new-chat creation, mounted inside the visible chat pane (`[data-chat-surface]`, skipping inactive keep-alive tabs) so it clips to that pane. Switching to any other theme or disabling the plugin removes all injected elements and attributes immediately.
- **Fonts**: `Sora` (weights 200–500, SIL OFL 1.1) loads from Google Fonts through Hermes Desktop's standard `DesktopTheme.typography.fontUrl`; offline, typography falls back cleanly to Hermes Desktop's bundled `Mona Sans`.
- **Input & Motion**: listens to pointer, wheel, and double-click events on `window` while active to drive sky orbit, deep-field zoom, and click ripples on non-interactive open surfaces (coordinates stay in memory only and are never recorded). Animations pause automatically when the window is hidden/minimized and render a single still frame under `prefers-reduced-motion: reduce`.
- **Storage**: user preferences (accent, star density, drift, lunar ambience override, glass depth, dive/intro/statusbar toggles) are stored locally in plugin-scoped `ctx.storage` (`hermes.plugin.mercury.*`).

## License

[MIT](LICENSE) © NicholasZCode
