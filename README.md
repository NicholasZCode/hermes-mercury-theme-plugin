# Space — Theme Plugin for Hermes Desktop

![Space — Interactive 3D starfield, lunar ambience & smoked-glass theme for Hermes Desktop](media/catalog-cover.jpg)

**Space** turns **Hermes Desktop** into a live observatory: an interactive 3D sky-sphere starfield with 42-octave fractal deep-field zoom, real-time lunar-phase ambience, 22 chromatically ordered cosmic accents, Sora typography, smoked-glass panels, and an Aperture shutter intro on new chats. Works in both the redesigned Portal shell and the Classic shell.

| New Chat · 3D Starfield | Conversation · Nous Blue |
| --- | --- |
| ![Space theme on New Chat — 3D starfield, shooting star, Hermetic principle greeting, and smoked-glass composer](media/space-new-chat.jpg) | ![Space theme in Conversation — frosted accent user bubbles, Sora prose, and glowing 1px sidebar seam](media/space-conversation.jpg) |

| 22 Cosmic Accents · Electric Cyan | Appearance Controls |
| --- | --- |
| ![Space theme with Electric Cyan accent — live tinting across bubbles, sidebar seam, CTA, and statusbar](media/space-accent-cyan.jpg) | ![Space Appearance controls — 22 chromatically ordered cosmic accents, star density, drift, live lunar ambience, and glass depth](media/space-settings.jpg) |

---

## Highlights

- **Interactive 3D Sky Sphere & 42-Octave Fractal Deep Field**
  - Up to **7,000 stars** across a tilted galactic band with procedural nebulae, star halos, and occasional shooting stars.
  - **42-octave fractal deep field** that blooms smoothly as you zoom in (up to $10^9\times$ magnification).
  - **Tactile gestures on open sky** (never hijacks chat scrolling, buttons, or text selection):
    - **Drag** open sky to orbit with smooth rotational inertia.
    - **Scroll / pinch** open sky to zoom into deep space.
    - **Click / tap** open sky to send an accent ripple through nearby stars.
    - **Hover** open sky to illuminate faint pointer constellations.
    - **Double-click** open sky to smoothly reset zoom back to $1\times$.
    - **Hold `Alt`** to orbit or zoom from anywhere in the window.
- **22 Chromatically Ordered Cosmic Accents & Smoked Glass**
  - Starts on **Nous Blue** (`#0000f2`) with instant live switching across 22 accents ordered around the spectrum: **Nous Blue**, **Cobalt Star**, **Sky**, **Electric Cyan**, **Mint**, **Neon Green**, **Acid Lime**, **Neon Yellow**, **Golden Yellow**, **Solar Yellow** (`#f0cf29`), **Amber**, **Burnished Gold**, **Antiqued Gold**, **Solar Flare**, **Supernova Coral**, **Crimson Pulse**, **Scarlet Red**, **Rose Quartz**, **Nebula Magenta**, **Violet**, **Ultraviolet**, and moonlight **Quicksilver**.
  - Tints the command-bar **Send / Voice CTA**, frosted user bubbles, glowing `1px` sidebar seam, statusbar moon pill, Aperture intro beam, and starfield nebulae with automatic WCAG contrast ink.
  - Three smoked-glass readability presets (**Clear**, **Balanced**, **Deep**) plus an automatic high-contrast observatory frost veil in Light mode.
- **Real-Time Lunar Ambience**
  - Sky brightness, nebula density, and airglow follow tonight's astronomical **Moon illumination** (`0%` pitch-black New Moon → `100%` luminous indigo Full Moon), calculated locally with zero network requests.
  - Flip **Manual ambience** anytime to dial in your exact sky glow (`0% – 100%`).
- **Warp Dive & Aperture Shutter Intro**
  - **Dive on Message Send:** a brief ~0.9-second forward star-warp pulse when you send a prompt, settling smoothly back to pinpoint stars.
  - **Aperture Shutter Intro:** three-beat beam split (accent laser → parting shutters onto a decompressing accent bloom → smooth UI fade-in), scoped strictly to the **active chat pane** when creating a new chat (sidebar, titlebar, statusbar, and split panes stay still; `prefers-reduced-motion` aware and toggleable in Settings).
- **Celestial Typography & Smoked-Glass Chrome**
  - **Sora `200`–`400` hierarchy:** `12px` wide-tracked uppercase `CHATS` wordmark (`0.34em`), ExtraLight `200` new-chat display greetings, Light `300` across sidebar rows, composer, and conversation prose, and `.22em` spaced capitals on section headers.
  - **Cosmic glass surfaces:** `24px` pill smoked-glass command bar with an accent-to-violet bottom glow, glowing `1px` vertical sidebar seam (mirrored on the right-hand Files / Overview / Review tool panel), frosted accent-tinted user message bubbles (`18px 18px 6px 18px`), and a quiet breathing `● Space · <Moon phase> · <pct>% lit` pill in the bottom statusbar.
- **A Hermetic Principle on Every New Chat**
  - Every new chat opens with one of the seven Hermetic principles in Sora ExtraLight above the centred command bar, rotating fresh each time (and stepping aside whenever Desktop's check-in card is due).
- **Companion CLI / TUI Skin**
  - Includes a matching terminal color skin under [`skins/`](skins/).

---

## Install

Requires **Hermes Agent `>=0.23.1`** with **Hermes Desktop**.

### Option 1 — In Hermes Desktop (No Terminal Needed)

1. Open **Hermes Market → Plugins** (or **Capabilities → Plugins** in the classic interface) and click **Install from URL** / **Install plugin**.
2. Paste:
   ```text
   https://github.com/NicholasZCode/hermes-space-theme-plugin
   ```
3. Switch to the theme from **Settings → Appearance → Theme → Space**, or via `⌘K` / `Ctrl+K` → **Space: Apply theme**.

### Option 2 — From the CLI

```bash
hermes plugins install https://github.com/NicholasZCode/hermes-space-theme-plugin
```

Then in **Hermes Desktop**, open **Hermes Market → Plugins**, select **Space**, enable **Desktop**, and apply the **Space** theme.

### Local Development / Side-Load

```bash
npm install
npm run check          # tsc + esbuild -> desktop/plugin.js + unit/bundle tests
npm run install:local  # copies desktop/plugin.js into $HERMES_HOME/desktop-plugins/space/
```

Desktop hot-reloads the bundle within a few seconds (or run `⌘K` / `Ctrl+K` → **Reload desktop plugins**).

---

## Controls & Command Palette

- **Settings → Appearance**: Compact **Space** card showing live lunar phase & illumination, expanding when active to reveal all 22 Accent swatches, Stars, Drift, Ambience, Manual ambience, and Glass depth.
- **Settings → Plugins → Space**: Full control panel including **Dive on message send**, **Aperture on new chat**, **Dive**, **Reset zoom**, **Replay intro**, and **Reset defaults**.
- **Command Palette (`⌘K` / `Ctrl+K`)**:
  - `Space: Apply theme`
  - `Space: Trigger warp dive`
  - `Space: Play Aperture intro`
  - `Space: Reset starfield zoom`
  - `Space: Cycle accent`
  - `Space: Cycle glass depth (Clear, Balanced, Deep)`
  - `Space: Toggle moon ambience override`

---

## Disclosure (Hermes Plugin Catalog Rule 13)

- **Theme-only Desktop plugin** (`provides_tools: []`, `provides_hooks: []`): runs no Python code, spawns no processes, reads no credentials or files, and makes no telemetry or API requests.
- **DOM & Styles**: registers exclusively through `@hermes/plugin-sdk` (`THEMES_AREA`, `APPEARANCE_AREAS.extra`, `STATUSBAR_AREAS.right`, `PALETTE_AREA`, `ctx.registerSettingsPage`, `createBudgetedLoop`, `ctx.storage`). While the theme is active, it mounts one fixed background layer (containing a 2D `<canvas>` and readability veil), two `<style>` elements clearing Desktop's stage/canvas fills via `--portal-*` / `--ui-*` tokens, sets `--sp-principle` on `<html>` for the new-chat greeting, and an optional 1.65s shutter overlay mounted inside the visible chat pane (`[data-chat-surface]`, skipping inactive keep-alive tabs) on new-chat creation. Switching to any other theme or disabling the plugin removes all injected elements and attributes immediately.
- **Fonts**: `Sora` (weights 200–500, SIL OFL 1.1) loads from Google Fonts through Hermes Desktop's standard `DesktopTheme.typography.fontUrl`; offline, typography falls back cleanly to Hermes Desktop's bundled `Mona Sans`.
- **Input & Motion**: listens to pointer, wheel, and double-click events on `window` while active to drive sky orbit, deep-field zoom, and click ripples on non-interactive open surfaces (coordinates stay in memory only and are never recorded). Animations pause automatically when the window is hidden/minimized and render a single still frame under `prefers-reduced-motion: reduce`.
- **Storage**: user preferences (accent, star density, drift, lunar ambience override, glass depth, dive/intro/statusbar toggles) are stored locally in plugin-scoped `ctx.storage`.

## License

[MIT](LICENSE) © NicholasZCode
