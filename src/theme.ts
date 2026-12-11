import type {
  DesktopTerminalPalette,
  DesktopTheme,
  DesktopThemeColors,
  DesktopThemeTypography
} from '@hermes/plugin-sdk'
import { hexRgb } from './starfield'

export const PLUGIN_ID = 'mercury'
export const PLUGIN_LABEL = 'Mercury'
export const THEME_NAME = 'mercury'
export const DEFAULT_ACCENT_HEX = '#0000f2'

/**
 * Exact hex values for Hermes Desktop's Portal shell accent swatches
 * (`<html data-portal-accent="...">` in `app/redesign/tokens/raw.css`).
 * Blue is the default and omits the attribute.
 */
export const PORTAL_ACCENT_HEX: Readonly<Record<string, string>> = {
  blue: '#0000f2',
  violet: '#6d28d9',
  pink: '#b0124f',
  red: '#c40d0d',
  orange: '#a33f00',
  yellow: '#f2f200',
  green: '#00f279',
  cyan: '#00f2f2'
}

const HEX_COLOR_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i

function normalizeHexColor(value: string | null | undefined): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!HEX_COLOR_RE.test(trimmed)) return null
  if (trimmed.length === 4) {
    const [, r, g, b] = trimmed
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase()
  }
  return trimmed.toLowerCase()
}

/**
 * True when the painted theme name resolves to Mercury (including light/dark suffixes
 * or Desktop's `-accent-<hex>` retint copies).
 */
export function isSpaceThemeName(name: string | null | undefined): boolean {
  if (!name) return false
  const normalized = name.replace(/-(light|dark)$/, '')
  return normalized === THEME_NAME || normalized.startsWith(`${THEME_NAME}-accent-`)
}

/** Extract an explicit `-accent-<hex>` suffix when Desktop retinted the theme. */
export function extractThemeAccentSuffix(name: string | null | undefined): string | null {
  if (!name) return null
  const match = /-accent-([0-9a-f]{6})(?:-(?:light|dark))?$/i.exec(name)
  return match ? `#${match[1]!.toLowerCase()}` : null
}

/**
 * Resolve the active accent hex from Hermes Desktop's built-in Appearance accent picker:
 * - Classic shell: `$accentOverride` or a `-accent-<hex>` retinted theme name
 * - Portal shell: `<html data-portal-accent="...">` (absent for default Nous Blue)
 * Falls back to Nous Blue (`#0000f2`).
 */
export function resolveEffectiveAccent(
  accentOverride: string | null | undefined,
  paintedThemeName: string | null | undefined,
  portalAccent?: string | null,
  fallback = DEFAULT_ACCENT_HEX
): string {
  const fromPortal =
    typeof portalAccent === 'string' ? PORTAL_ACCENT_HEX[portalAccent.trim().toLowerCase()] ?? null : null
  return (
    normalizeHexColor(accentOverride) ??
    extractThemeAccentSuffix(paintedThemeName) ??
    fromPortal ??
    fallback
  )
}

function rgbLuminance(r: number, g: number, b: number): number {
  const lin = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  }
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

/** Pick dark or white foreground ink with maximum WCAG contrast on any accent fill. */
export function foregroundOnAccent(hex: string): string {
  const [r, g, b] = hexRgb(hex)
  const bgL = rgbLuminance(r, g, b)
  const darkInk = '#040714'
  const lightInk = '#f8faff'
  const darkL = rgbLuminance(4, 7, 20)
  const lightL = rgbLuminance(248, 250, 255)
  const contrastDark = (bgL + 0.05) / (darkL + 0.05)
  const contrastLight = (lightL + 0.05) / (bgL + 0.05)
  return contrastDark >= contrastLight ? darkInk : lightInk
}

/** Lift ultra-deep brand fills (like Nous Blue `#0000f2` or Red `#c40d0d`) when used as thin link/ring ink on near-black ground. */
export function liftInkForDark(hex: string): string {
  const [r, g, b] = hexRgb(hex)
  if (rgbLuminance(r, g, b) >= 0.15) return hex
  // Match Portal's `--portal-raw-blue-ink-dark` (#8585ff) lift for deep fills on dark surfaces
  const lift = (c: number) => Math.min(255, Math.round(c + (255 - c) * 0.52))
  const toHex = (n: number) => n.toString(16).padStart(2, '0')
  return `#${toHex(lift(r))}${toHex(lift(g))}${toHex(lift(b))}`
}

/** Deepen bright cosmic & moonlight accents adaptively so every swatch clears >= 4.5:1 AA contrast on light-mode paper. */
export function darkenForLight(hex: string): string {
  const [r, g, b] = hexRgb(hex)
  if (rgbLuminance(r, g, b) <= 0.155) return hex
  let factor = 0.72
  while (factor > 0.28) {
    const sr = Math.round(r * factor)
    const sg = Math.round(g * factor)
    const sb = Math.round(b * factor)
    if (rgbLuminance(sr, sg, sb) <= 0.155) break
    factor -= 0.02
  }
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n * factor))).toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

const SANS_STACK = "'Sora', 'Mona Sans', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif"
const MONO_STACK = "'JetBrains Mono', 'IBM Plex Mono', ui-monospace, 'SF Mono', 'Cascadia Mono', Consolas, monospace"

export const SPACE_TYPOGRAPHY: DesktopThemeTypography = {
  fontSans: SANS_STACK,
  fontMono: MONO_STACK,
  fontUrl: 'https://fonts.googleapis.com/css2?family=Sora:wght@200;300;400;500&display=swap'
}

export function buildDarkColors(accentHex: string): DesktopThemeColors {
  const fgOnAccent = foregroundOnAccent(accentHex)
  return {
    background: '#02030a',
    foreground: '#f2f5fc',
    card: '#080c1e',
    cardForeground: '#f2f5fc',
    muted: '#0e142c',
    mutedForeground: '#9aa6c4',
    popover: '#060916',
    popoverForeground: '#f2f5fc',
    primary: accentHex,
    primaryForeground: fgOnAccent,
    secondary: '#101733',
    secondaryForeground: '#e8ecf6',
    accent: '#131b3a',
    accentForeground: '#f2f5fc',
    border: '#1c2547',
    input: '#222d54',
    ring: accentHex,
    midground: accentHex,
    midgroundForeground: fgOnAccent,
    composerRing: accentHex,
    destructive: '#ff6b7a',
    destructiveForeground: '#060812',
    sidebarBackground: '#03050e',
    sidebarBorder: '#151d3b',
    userBubble: '#101836',
    userBubbleBorder: '#233160'
  }
}

export function buildLightColors(accentHex: string): DesktopThemeColors {
  const deepAccent = darkenForLight(accentHex)
  return {
    background: '#eff3fa',
    foreground: '#0b1024',
    card: '#f8faff',
    cardForeground: '#0b1024',
    muted: '#e2e8f5',
    mutedForeground: '#4b5675',
    popover: '#ffffff',
    popoverForeground: '#0b1024',
    primary: deepAccent,
    primaryForeground: '#ffffff',
    secondary: '#e4eaf7',
    secondaryForeground: '#0b1024',
    accent: '#dce4f5',
    accentForeground: '#0b1024',
    border: '#cbd5ea',
    input: '#bcc8e2',
    ring: deepAccent,
    midground: deepAccent,
    midgroundForeground: '#ffffff',
    composerRing: deepAccent,
    destructive: '#c92a3e',
    destructiveForeground: '#ffffff',
    sidebarBackground: '#e8eef9',
    sidebarBorder: '#cbd5ea',
    userBubble: '#e1e9f8',
    userBubbleBorder: '#c4d1ec'
  }
}

export function buildDarkTerminal(accentHex: string): DesktopTerminalPalette {
  return {
    foreground: '#f2f5fc',
    cursor: accentHex,
    selectionBackground: `${accentHex}38`,
    black: '#050814',
    red: '#ff6b7a',
    green: '#6dffb0',
    yellow: '#ffd86b',
    blue: '#8fd3ff',
    magenta: '#b9a6ff',
    cyan: '#9effd8',
    white: '#d6def0',
    brightBlack: '#5e6b8f',
    brightRed: '#ff8f9b',
    brightGreen: '#9effc8',
    brightYellow: '#ffe599',
    brightBlue: '#b5e3ff',
    brightMagenta: '#d1c4ff',
    brightCyan: '#c2ffe7',
    brightWhite: '#ffffff'
  }
}

export function buildLightTerminal(accentHex: string): DesktopTerminalPalette {
  const deepAccent = darkenForLight(accentHex)
  return {
    foreground: '#0b1024',
    cursor: deepAccent,
    selectionBackground: `${deepAccent}26`,
    black: '#0b1024',
    red: '#c92a3e',
    green: '#137a4b',
    yellow: '#8f6200',
    blue: '#165d99',
    magenta: '#6538b5',
    cyan: '#0d7480',
    white: '#5b6685',
    brightBlack: '#424c6b',
    brightRed: '#e03e52',
    brightGreen: '#1a965d',
    brightYellow: '#ad7800',
    brightBlue: '#2176bd',
    brightMagenta: '#7c4dd1',
    brightCyan: '#138f9e',
    brightWhite: '#0b1024'
  }
}

const T = `:root:is([data-hermes-theme="${THEME_NAME}"], [data-hermes-theme^="${THEME_NAME}-accent-"], [data-hermes-theme="${THEME_NAME}-dark"], [data-hermes-theme="${THEME_NAME}-light"])`
const P = `:root:root[data-shell='portal'][data-custom-skin]:is([data-hermes-theme="${THEME_NAME}"], [data-hermes-theme^="${THEME_NAME}-accent-"], [data-hermes-theme="${THEME_NAME}-dark"], [data-hermes-theme="${THEME_NAME}-light"])`

export const SPACE_CUSTOM_CSS = `
/* ═══ Mercury Space — SDK token & variable styling (zero internal DOM selectors) ═══ */

${T} {
  /* Soft Space geometry in Classic shell (9px..18px steps). */
  --radius-scalar: 1.15;
  --dt-font-kbd: ${MONO_STACK};
  --dt-input-inset: none;
}

${P} {
  /* Typography: Sora across display & body, preserving user's explicit Appearance font override if set. */
  --portal-font-display: var(--dt-font-chosen, 'Sora'), var(--dt-font-sans);
  --portal-font-body: var(--dt-font-chosen, 'Sora'), var(--dt-font-sans);
  --portal-weight-display: 300;
  --portal-weight-light: 200;
  --portal-weight-regular: 300;
  --portal-weight-medium: 400;
  --portal-weight-semibold: 500;
  --font-weight-normal: 300;
  --font-weight-medium: 400;

  /* Space's airy tracking on headlines and spaced uppercase signal captions. */
  --portal-tracking-title: -0.015em;
  --portal-tracking-overview: -0.015em;
  --portal-tracking-display: -0.01em;
  --portal-tracking-ui: 0.005em;
  --portal-tracking-chip: 0.08em;
  --portal-tracking-caption: 0.16em;
  --portal-sidebar-wordmark-tracking: 0.14em;
  --portal-type-display-sm-size: 1.05rem;
  --portal-sidebar-row-weight: 300;
  --portal-sidebar-action-weight: 400;

  /* Space's signature rounded glass geometry (9px rows, 12px inputs, 14px popovers, 18px cards, 22px panels). */
  --portal-radius-chip: 6px;
  --portal-radius-control: 9px;
  --portal-radius-card: 16px;
  --portal-radius-tile: 16px;
  --portal-radius-surface: 10px;
  --portal-radius-floating: 14px;
  --portal-radius-panel: 18px;
  --portal-radius-composer: 18px;
  --portal-radius-composer-control: 11px;
  --portal-radius-frame: 20px;
  --portal-radius-settings-link: 12px;
  --portal-radius-settings-nav-row: 9px;
  --portal-sidebar-machine-radius: 12px;
  --portal-sidebar-agent-radius: 14px;
  --portal-sidebar-popover-radius: 14px;
  --portal-sidebar-count-radius: 999px;

  /* Status tones matching Space's breathing activity indicators. */
  --portal-status-online: #6dffb0;
  --portal-status-attention: #ffd86b;
  --portal-status-error-ink: #ff6b7a;

  /* Deep cosmic elevation shadows. */
  --portal-shadow-floating: 0 20px 50px rgba(0, 0, 0, 0.62);
  --portal-shadow-composer: 0 18px 54px rgba(0, 0, 0, 0.42);
  --portal-shadow-workspace: 0 24px 72px rgba(0, 0, 0, 0.38);
  --portal-shadow-workspace-highlight: inset 0 1px 0 rgba(255, 255, 255, 0.07);
}
`

export function buildSpaceTheme(accentHex: string): DesktopTheme {
  return {
    name: THEME_NAME,
    label: PLUGIN_LABEL,
    description:
      'Interactive 3D sky-sphere starfield and fractal deep field behind smoked glass, with Sora typography and lunar ambience',
    colors: buildLightColors(accentHex),
    darkColors: buildDarkColors(accentHex),
    typography: SPACE_TYPOGRAPHY,
    terminal: buildLightTerminal(accentHex),
    darkTerminal: buildDarkTerminal(accentHex),
    customCSS: SPACE_CUSTOM_CSS
  }
}
