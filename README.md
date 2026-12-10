# Mercury Space — Theme Plugin for Hermes Desktop

**Mercury Space** brings Mercury's interactive 3D sky-sphere starfield, fractal deep-field zoom, lunar-phase ambience, Sora typography, and smoked-glass panels to **Hermes Desktop** (both the redesigned Portal interface and the Classic interface).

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
- **Live Agent Warp & Dive**
  - **Dive** burst when you send a prompt (`host.state.busy` start).
  - **Cruise warp** while waiting on an agent response (`host.state.awaitingResponse` > 120 ms).
- **Real-Time Lunar Ambience**
  - Sky brightness, nebula density, and airglow follow tonight's astronomical **Moon illumination** (`0%` pitch-black New Moon → `100%` luminous indigo Full Moon), recalculated locally with zero network requests.
  - Toggle **Manual ambience** anytime to dial in your exact sky glow (`0% – 100%`).
- **Four Cosmic Accents & Smoked Glass**
  - Switch live between **Sky** (`#8fd3ff`), **Violet** (`#b9a6ff`), **Amber** (`#ffd29a`), and **Mint** (`#9effd8`), or use Hermes Desktop's built-in Accent Picker.
  - Three smoked-glass readability presets (**Clear**, **Balanced**, **Deep**) plus an automatic high-contrast observatory frost veil if Hermes is switched to Light mode.
- **Aperture Shutter Intro**
  - Optional 2.1-second horizontal beam split on first activation per launch (`prefers-reduced-motion` aware).
- **Companion CLI / TUI Skin**
  - Includes [`skins/mercury-space.yaml`](skins/mercury-space.yaml) for matching terminal colors.

---

## Install

Requires **Hermes Agent `>=0.23.1`** with **Hermes Desktop**.

### From GitHub / CLI

```bash
hermes plugins install https://github.com/NicholasZCode/hermes-mercury-theme-plugin
```

Then in **Hermes Desktop**:

1. Open **Hermes Market → Plugins** (or **Settings → Plugins** / **Capabilities → Plugins**) and enable **Mercury Space** (**Desktop** switch).
2. Switch to the theme from **Settings → Appearance → Theme → Mercury Space**, via `⌘K` / `Ctrl+K` (**Mercury Space: Apply theme**), or by typing `/skin mercury-space` in chat.

### Local Development / Side-Load

```bash
npm install
npm run check          # tsc + unit/bundle tests + esbuild -> desktop/plugin.js
npm run install:local  # copies desktop/plugin.js into $HERMES_HOME/desktop-plugins/mercury-space/
```

After running `npm run install:local`, open Hermes Desktop and run `⌘K` / `Ctrl+K` → **Reload desktop plugins**.

### Optional Companion CLI / TUI Skin

To match your terminal (`hermes` CLI / TUI) to Mercury Space:

```bash
mkdir -p ~/.hermes/skins
cp skins/mercury-space.yaml ~/.hermes/skins/mercury-space.yaml
hermes config set display.skin mercury-space
```

---

## Controls & Command Palette

- **Settings → Appearance**: Compact **Mercury Space** card (shows live lunar phase & illumination; expands when active to reveal Accent swatches, Stars, Drift, Ambience, and Glass depth).
- **Settings → Plugins → Mercury Space**: Full control panel including **Warp on send & load**, **Aperture intro**, **Dive**, **Reset zoom**, **Replay intro**, and **Reset defaults**.
- **Command Palette (`⌘K` / `Ctrl+K`)**:
  - `Mercury Space: Apply theme`
  - `Mercury Space: Trigger warp dive`
  - `Mercury Space: Reset starfield zoom`
  - `Mercury Space: Cycle accent (Sky, Violet, Amber, Mint)`
  - `Mercury Space: Cycle glass depth (Clear, Balanced, Deep)`
  - `Mercury Space: Toggle moon ambience override`

---

## Disclosure (Hermes Plugin Catalog Rule 13)

- **Theme-only Desktop plugin** (`provides_tools: []`, `provides_hooks: []`): runs no Python code, spawns no processes, reads no credentials or files, and makes no telemetry or API requests.
- **DOM & Styles**: registers exclusively through `@hermes/plugin-sdk` (`THEMES_AREA`, `APPEARANCE_AREAS.extra`, `PALETTE_AREA`, `ctx.registerSettingsPage`, `createBudgetedLoop`, `ctx.storage`). While `mercury-space` is the active theme, it mounts one fixed background layer (`#mercury-space-backdrop`, containing a 2D `<canvas>` and readability veil), two `<style>` elements clearing Desktop's stage/canvas fills via `--portal-*` / `--ui-*` tokens, and an optional 2.1s `#mercury-space-intro` shutter overlay on activation. Switching to any other theme or disabling the plugin removes all injected elements and attributes immediately.
- **Fonts**: `Sora` (weights 200–500, SIL OFL 1.1) loads from Google Fonts through Hermes Desktop's standard `DesktopTheme.typography.fontUrl`; offline, typography falls back cleanly to Hermes Desktop's bundled `Mona Sans`.
- **Input & Motion**: listens to pointer, wheel, and double-click events on `window` while active to drive sky orbit, deep-field zoom, and click ripples on non-interactive open surfaces (coordinates stay in memory only and are never recorded). Animations pause automatically when the window is hidden/minimized and render a single still frame under `prefers-reduced-motion: reduce`.
- **Storage**: user preferences (accent, star density, drift, lunar ambience override, glass depth, warp/intro toggles) are stored locally in plugin-scoped `ctx.storage` (`hermes.plugin.mercury-space.*`).

## License

[MIT](LICENSE) © NicholasZCode
