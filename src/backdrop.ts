import { createBudgetedLoop, type PluginContext } from '@hermes/plugin-sdk'
import { nextPrinciple, PRINCIPLE_VAR, principleCssValue } from './greeting'
import { type GlassDepth, type SpacePrefs } from './prefs'
import { Starfield } from './starfield'
import { darkenForLight, foregroundOnAccent, liftInkForDark } from './theme'

const LAYER_ID = 'mercury-backdrop'
const STYLE_ID = 'mercury-backdrop-style'
const DYNAMIC_STYLE_ID = 'mercury-dynamic-style'
const INTRO_ID = 'mercury-intro'
const ROOT_ATTR = 'data-mercury-theme'
const GLASS_ATTR = 'data-mercury-glass'
const INTRO_ATTR = 'data-mercury-intro'

const INTRO_DURATION_MS = 1650
const INTRO_COOLDOWN_MS = 520

/** Hermes Desktop's chat pane root (one per pane; relative + isolate + overflow-hidden). */
export const INTRO_HOST_SELECTOR = '[data-chat-surface]'
/** Marks a mounted-but-inactive keep-alive tab (visibility: hidden, same rect as the visible tab). */
const HIDDEN_PANE_SELECTOR = '[data-pane-hidden]'

export interface IntroHostCandidate<T> {
  host: T
  /** Inside an inactive keep-alive tab or laid out with no area. */
  hidden: boolean
  /** Contains the element that triggered the intro (e.g. a clicked New chat tab button). */
  containsOrigin: boolean
  /** Contains document.activeElement (the composer focuses after a new chat opens). */
  containsFocus: boolean
  /** The workspace's primary surface (data-session-anchor="workspace"), not a split tile. */
  primary: boolean
}

/**
 * Pick the single chat surface that should host the Aperture intro.
 * Visible surfaces only; then the one the trigger came from, the focused one, the primary
 * workspace surface, and finally the first visible one. Null when no chat pane is on screen.
 */
export function chooseIntroHost<T>(candidates: ReadonlyArray<IntroHostCandidate<T>>): T | null {
  const visible = candidates.filter(c => !c.hidden)
  const pick =
    visible.find(c => c.containsOrigin) ??
    visible.find(c => c.containsFocus) ??
    visible.find(c => c.primary) ??
    visible[0]
  return pick ? pick.host : null
}

function findIntroHost(origin: Element | null): HTMLElement | null {
  if (typeof document === 'undefined') return null
  const active = document.activeElement
  const candidates = [...document.querySelectorAll<HTMLElement>(INTRO_HOST_SELECTOR)].map(host => {
    const rect = host.getBoundingClientRect()
    return {
      host,
      hidden: Boolean(host.closest(HIDDEN_PANE_SELECTOR)) || rect.width < 1 || rect.height < 1,
      containsOrigin: Boolean(origin && host.contains(origin)),
      containsFocus: Boolean(active && active !== document.body && host.contains(active)),
      primary: host.dataset.sessionAnchor === 'workspace'
    }
  })
  return chooseIntroHost(candidates)
}

/**
 * Veil opacity and panel translucency presets for the three Glass depth modes:
 * - clear: minimal stage veil (14%), crisp open starfield everywhere
 * - balanced: Mercury Space's default smoked glass (28% centre focus, ~58% sidebar glass)
 * - deep: calmer reading veil (48% stage tint, ~76% sidebar glass) for long coding sessions
 */
const GLASS_PRESETS: Record<GlassDepth, { stageTint: string; focusTint: string; panelKeep: string; cardKeep: string }> = {
  clear: { stageTint: '8%', focusTint: '18%', panelKeep: '42%', cardKeep: '52%' },
  balanced: { stageTint: '18%', focusTint: '32%', panelKeep: '58%', cardKeep: '68%' },
  deep: { stageTint: '38%', focusTint: '52%', panelKeep: '76%', cardKeep: '82%' }
}

const BACKDROP_CSS = `
:root[${ROOT_ATTR}] {
  background-color: transparent !important;
  --ui-chat-surface-background: transparent;
  --ui-sidebar-surface-background: transparent;
  --ui-editor-surface-background: transparent;
  --ui-terminal-surface-background: color-mix(in srgb, var(--ui-bg-chrome) 82%, transparent);
}

:root[${ROOT_ATTR}] body {
  background: transparent !important;
}

/* Clear ONLY the React app root and shell wrapper — never Radix portals (body > div) such as Cmd+K or dialogs! */
:root[${ROOT_ATTR}] #root,
:root[${ROOT_ATTR}] #root > div,
:root[${ROOT_ATTR}] [data-contrib-shell] {
  background-color: transparent !important;
}

/* Keep floating HUDs (Cmd+K command palette, session switcher) crisp and opaque over underlying chat text. */
:root.dark[${ROOT_ATTR}] .hermes-floating-surface {
  background-color: rgba(6, 9, 22, 0.96) !important;
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  border-color: rgba(255, 255, 255, 0.12);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.72);
}

:root[${ROOT_ATTR}][data-space-field-grab='on'],
:root[${ROOT_ATTR}][data-space-field-grab='on'] body {
  cursor: grabbing !important;
  user-select: none !important;
  -webkit-user-select: none !important;
}

:root[${ROOT_ATTR}] [data-glass-opaque] {
  --ui-chat-surface-background: var(--ui-bg-chrome);
  --ui-editor-surface-background: var(--ui-bg-chrome);
  --ui-sidebar-surface-background: var(--ui-bg-sidebar, var(--ui-bg-chrome));
}

:root[${ROOT_ATTR}] [data-glass-raised] {
  --ui-chat-surface-background: color-mix(in srgb, var(--ui-bg-chrome) 92%, transparent);
  --ui-sidebar-surface-background: color-mix(in srgb, var(--ui-bg-sidebar, var(--ui-bg-chrome)) 92%, transparent);
  --ui-editor-surface-background: var(--ui-bg-chrome);
}

/* Pure Mercury Space typography & geometry (ported directly from MERCURY/shell/theme/space.css):
   - Replaces Portal's condensed Oswald 32px wordmark & display headings with Sora 200-400
   - 12px uppercase .34em celestial tracking on the top-left wordmark ("CHATS")
   - Sora ExtraLight 200 on "Welcome back." and Light 300 on UI rows & prose
   - 24px pill smoked-glass command bar with cosmic ambient halo, 12px agent cards, 9px rows */
:root[${ROOT_ATTR}][data-shell='portal'] {
  --portal-font-display: var(--dt-font-chosen, 'Sora'), var(--dt-font-sans);
  --portal-font-body: var(--dt-font-chosen, 'Sora'), var(--dt-font-sans);
  --portal-weight-display: 200;
  --portal-weight-light: 300;
  --portal-weight-regular: 300;
  --portal-weight-medium: 400;
  --portal-weight-semibold: 500;
  --font-weight-normal: 300;
  --font-weight-medium: 400;
  --portal-tracking-display: 0.015em;
  --portal-tracking-title: 0.01em;
  --portal-tracking-overview: 0.01em;
  --portal-tracking-caption: 0.22em;
  --portal-type-caption-size: 0.65rem;
  --portal-type-display-xl-size: 1.85rem;
  --portal-sidebar-wordmark-size: 0.75rem;
  --portal-sidebar-wordmark-line: 1rem;
  --portal-sidebar-wordmark-tracking: 0.34em;
  --portal-sidebar-row-weight: 300;
  --portal-sidebar-action-weight: 400;

  --portal-radius-composer: 24px;
  --portal-radius-composer-control: 999px;
  --portal-radius-chip: 999px;
  --portal-radius-control: 9px;
  --portal-radius-surface: 9px;
  --portal-radius-card: 12px;
  --portal-radius-floating: 14px;
  --portal-radius-panel: 16px;
}

:root[${ROOT_ATTR}][data-shell='portal'] .portal-sidebar-wordmark {
  font-weight: 400;
  text-transform: uppercase;
}

/* Redesigned Portal shell: clear built-in static artwork & opaque navy canvas so the live 3D sky sphere shines through. */
:root.dark[${ROOT_ATTR}][data-shell='portal'] {
  --artwork-paint: linear-gradient(transparent);
  --artwork-stage-noise: linear-gradient(transparent) !important;
  --artwork-panel-noise: linear-gradient(transparent);
  --portal-surface-canvas: transparent !important;
  --portal-surface-stage: transparent !important;
  --portal-page-background: color-mix(in srgb, #050814 var(--sp-panel-keep, 58%), transparent);
  --portal-surface-stage-veil: transparent !important;
  --portal-surface-stage-veil-conversation: transparent !important;
  --portal-sidebar-background: color-mix(in srgb, #03050e var(--sp-panel-keep, 58%), transparent);
  --portal-sidebar-panel-background: color-mix(in srgb, #03050e var(--sp-panel-keep, 58%), transparent);
  --portal-page-sidebar-background: color-mix(in srgb, #03050e var(--sp-panel-keep, 58%), transparent);
  --portal-rail-fill: color-mix(in srgb, #02030a 46%, transparent);
  --portal-composer-fill: color-mix(in srgb, #060916 74%, transparent);
  --portal-shadow-composer:
    0 24px 70px rgba(0, 0, 0, 0.52),
    0 0 90px color-mix(in srgb, var(--sp-accent, #0000f2) 13%, transparent);
  --portal-surface-chrome: color-mix(in srgb, #0a1026 68%, transparent);
  --portal-surface-card: color-mix(in srgb, #080d20 var(--sp-card-keep, 68%), transparent);
  --portal-settings-card: color-mix(in srgb, #080d20 var(--sp-card-keep, 68%), transparent);
  --portal-surface-collection: color-mix(in srgb, #080d20 var(--sp-card-keep, 68%), transparent);
  --portal-welcome-card: color-mix(in srgb, #080d20 72%, transparent);
  --portal-surface-elevated: rgba(6, 9, 22, 0.95);
  --portal-surface-floating: rgba(6, 9, 22, 0.96);
  --portal-sidebar-agent-fill: rgba(255, 255, 255, 0.04);
  --portal-sidebar-agent-fill-open: color-mix(in srgb, var(--sp-accent, #0000f2) 14%, rgba(8, 12, 28, 0.76));
  --portal-sidebar-agent-rule: rgba(255, 255, 255, 0.08);
  --portal-sidebar-agent-rule-open: color-mix(in srgb, var(--sp-accent, #0000f2) 72%, transparent);
  --portal-sidebar-agent-shadow: 0 0 22px -6px color-mix(in srgb, var(--sp-accent, #0000f2) 52%, transparent);
  --portal-sidebar-agent-texture-opacity: 0.12;
}

:root.dark[${ROOT_ATTR}][data-shell='portal'] .portal-sidebar-wordmark {
  color: rgba(236, 240, 250, 0.92);
}

/* Mercury's signature glowing 1px vertical sidebar seam on hover (space.css:58-60). */
:root.dark[${ROOT_ATTR}][data-shell='portal'] .portal-sidebar::after {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  right: 0;
  width: 1px;
  opacity: 0.28;
  pointer-events: none;
  transition: opacity 240ms ease;
  background: linear-gradient(
    to bottom,
    transparent,
    color-mix(in srgb, var(--sp-accent, #0000f2) 78%, transparent) 20%,
    rgba(185, 166, 255, 0.72) 80%,
    transparent
  );
  box-shadow: 0 0 12px 1px color-mix(in srgb, var(--sp-accent, #0000f2) 40%, transparent);
}
:root.dark[${ROOT_ATTR}][data-shell='portal'] .portal-sidebar:hover::after {
  opacity: 0.95;
}

/* Right-hand tool panel (Overview, Files/Explorer, Review, Browser...) mirrors the chat sidebar:
   the same smoked-glass panel fill and the same glowing seam, on its leading (stage-facing) edge.
   The zone docked at the window's end is matched by Desktop's own zone-frame attribute, minus the
   chat stage (workspace / composer owner), the sessions sidebar (painted by .portal-sidebar), and
   kept-alive pane hosts that float over their zone (they would double the tint). */
:root.dark[${ROOT_ATTR}][data-shell='portal']
  [data-tree-group][data-window-end]:not(
    [data-window-start],
    [data-pane-host],
    [data-composer-owner],
    [data-zone-pane='workspace'],
    [data-zone-pane='sessions']
  ) {
  background: var(--portal-sidebar-panel-background);
}
:root.dark[${ROOT_ATTR}][data-shell='portal']
  [data-tree-group][data-window-end]:not(
    [data-window-start],
    [data-pane-host],
    [data-composer-owner],
    [data-zone-pane='workspace'],
    [data-zone-pane='sessions']
  )::after {
  content: '';
  position: absolute;
  z-index: 21;
  top: 0;
  bottom: 0;
  /* Desktop's sash draws its hairline on the zone's first pixel; sit just inside it, as the left
     sidebar's seam sits just inside that one. */
  left: 1px;
  width: 1px;
  opacity: 0.28;
  pointer-events: none;
  transition: opacity 240ms ease;
  background: linear-gradient(
    to bottom,
    transparent,
    color-mix(in srgb, var(--sp-accent, #0000f2) 78%, transparent) 20%,
    rgba(185, 166, 255, 0.72) 80%,
    transparent
  );
  box-shadow: 0 0 12px 1px color-mix(in srgb, var(--sp-accent, #0000f2) 40%, transparent);
}
:root.dark[${ROOT_ATTR}][data-shell='portal']
  [data-tree-group][data-window-end]:not(
    [data-window-start],
    [data-pane-host],
    [data-composer-owner],
    [data-zone-pane='workspace'],
    [data-zone-pane='sessions']
  ):hover::after {
  opacity: 0.95;
}

/* Replace Portal's red-yellow bottom spectrum strip on the command bar with Mercury's cosmic accent-to-violet glow. */
:root.dark[${ROOT_ATTR}][data-shell='portal'] .portal-composer-edge {
  height: 1px;
  background: linear-gradient(
    to right,
    transparent,
    color-mix(in srgb, var(--sp-accent, #0000f2) 82%, transparent) 22%,
    rgba(185, 166, 255, 0.78) 78%,
    transparent
  );
  box-shadow: 0 0 12px 1px color-mix(in srgb, var(--sp-accent, #0000f2) 38%, transparent);
}

/* Deep-space legibility halo behind New Chat greeting over bright stars (space.css:215). */
:root.dark[${ROOT_ATTR}][data-shell='portal'] .discovery-welcome-heading {
  text-shadow: 0 2px 30px rgba(0, 0, 0, 0.85);
}

/* New chat: a Hermetic principle over the field above the centred command bar (space.css:214-220).
   Desktop greets only newcomers, so the plugin paints the line on every landing from --sp-principle,
   hides Desktop's own greeting, and yields to its check-in card (the greeting without data-moment). */
:root[${ROOT_ATTR}][data-shell='portal'] [data-chat-landing='true'] .discovery-landing-greeting[data-moment] {
  display: none;
}
:root[${ROOT_ATTR}][data-shell='portal'] [data-chat-landing='true'] [data-slot='composer-dock'][data-redesigned-composer]:not([data-popped-out])::before {
  content: var(--sp-principle, none);
  order: -1;
  position: static;
  inset: auto;
  display: block;
  box-sizing: border-box;
  width: 100%;
  max-width: 600px;
  height: auto;
  margin: 0 auto 28px;
  padding: 0 24px;
  z-index: auto;
  background: none;
  -webkit-mask-image: none;
  mask-image: none;
  text-align: center;
  font-family: var(--portal-font-display);
  font-size: 28px;
  font-weight: 200;
  line-height: 1.35;
  letter-spacing: 0.015em;
  text-wrap: balance;
  pointer-events: none;
  animation: mercury-sp-greet 0.6s cubic-bezier(0.22, 1, 0.36, 1) both;
}
:root.dark[${ROOT_ATTR}][data-shell='portal'] [data-chat-landing='true'] [data-slot='composer-dock'][data-redesigned-composer]:not([data-popped-out])::before {
  color: rgba(236, 240, 250, 0.9);
  text-shadow: 0 2px 30px rgba(0, 0, 0, 0.8);
}
:root[${ROOT_ATTR}][data-shell='portal'] [data-chat-landing='true'] [data-slot='composer-dock'][data-redesigned-composer]:not([data-popped-out]):has(> .discovery-landing-greeting:not([data-moment]))::before {
  content: none;
}

@keyframes mercury-sp-greet {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: none; }
}

/* Mercury's accent-tinted frosted glass user bubbles (space.css:225). */
:root.dark[${ROOT_ATTR}] .composer-human-message,
:root.dark[${ROOT_ATTR}][data-shell='portal'] .composer-human-message {
  border-radius: 18px 18px 6px 18px;
  border-color: color-mix(in srgb, var(--sp-accent, #0000f2) 26%, rgba(255, 255, 255, 0.08));
  background-color: color-mix(in srgb, var(--sp-accent, #0000f2) 12%, rgba(6, 9, 22, 0.56));
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  padding: 0.55rem 0.9rem;
}
:root.dark[${ROOT_ATTR}][data-shell='portal'] .composer-human-message:hover {
  border-color: color-mix(in srgb, var(--sp-accent, #0000f2) 44%, rgba(255, 255, 255, 0.14));
}

@keyframes mercury-sp-breathe {
  0%, 100% { opacity: 0.45; }
  50% { opacity: 1; }
}

:root:not(.dark)[${ROOT_ATTR}][data-shell='portal'] {
  --artwork-paint: linear-gradient(transparent);
  --artwork-stage-noise: linear-gradient(transparent) !important;
  --artwork-panel-noise: linear-gradient(transparent);
  --portal-surface-canvas: transparent !important;
  --portal-surface-stage-veil: transparent !important;
  --portal-surface-stage-veil-conversation: transparent !important;
}

:root[${ROOT_ATTR}][data-shell='portal'] [data-glass-raised] {
  --artwork-veil: color-mix(in srgb, var(--ui-bg-chrome) 94%, transparent);
}

#${LAYER_ID} {
  position: fixed;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  overflow: hidden;
  contain: strict;
  background: #02030a;
}

#${LAYER_ID} > canvas.mercury-space-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  opacity: 0;
  transition: opacity 480ms cubic-bezier(0.2, 0.8, 0.2, 1);
}

#${LAYER_ID} > canvas.mercury-space-canvas[data-ready] {
  opacity: 1;
}

#${LAYER_ID} > .mercury-space-veil {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    linear-gradient(to bottom, rgba(2, 3, 10, 0.52) 0, transparent 56px),
    radial-gradient(
      ellipse 60% 76% at 54% 52%,
      color-mix(in srgb, #02030a var(--sp-focus-tint, 32%), transparent),
      transparent 74%
    ),
    color-mix(in srgb, #02030a var(--sp-stage-tint, 18%), transparent);
  transition: background 360ms ease;
}

/* In Light mode, lay a frosted observatory veil over the sky so dark ink maintains >= 7:1 contrast. */
:root:not(.dark)[${ROOT_ATTR}] #${LAYER_ID} > .mercury-space-veil {
  background:
    radial-gradient(ellipse 68% 80% at 52% 50%, rgba(239, 243, 250, 0.92), rgba(232, 238, 249, 0.84)),
    rgba(239, 243, 250, 0.86);
}

/* Aperture shutter intro, scoped to ONE chat surface: horizontal accent beam split opening onto the
   waking starfield, then fading in that pane's UI. The host ([data-chat-surface]) is relative + isolate
   + overflow-hidden, so this absolute overlay clips to the conversation pane and its z-index never
   escapes it; the sidebar, titlebar, statusbar and other split tiles stay untouched. */
#${INTRO_ID} {
  position: absolute;
  inset: 0;
  z-index: 9999;
  pointer-events: none;
  overflow: hidden;
  contain: strict;
}

#${INTRO_ID} > i {
  position: absolute;
  left: 0;
  right: 0;
  display: block;
}

#${INTRO_ID} > .sp-intro-top,
#${INTRO_ID} > .sp-intro-bottom {
  height: 50%;
  background: #000000;
  animation: mercury-sp-intro-top 0.72s cubic-bezier(0.75, 0, 0.2, 1) 0.36s both;
}

#${INTRO_ID} > .sp-intro-top {
  top: 0;
}

#${INTRO_ID} > .sp-intro-bottom {
  bottom: 0;
  animation-name: mercury-sp-intro-bottom;
}

#${INTRO_ID} > .sp-intro-top::after,
#${INTRO_ID} > .sp-intro-bottom::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  height: 1px;
  background: linear-gradient(
    to right,
    transparent,
    color-mix(in srgb, var(--sp-accent, #0000f2) 85%, transparent) 20%,
    rgba(185, 166, 255, 0.82) 80%,
    transparent
  );
  box-shadow:
    0 0 14px 1px color-mix(in srgb, var(--sp-accent, #0000f2) 55%, transparent),
    0 0 40px 4px color-mix(in srgb, var(--sp-accent, #0000f2) 22%, transparent);
}

#${INTRO_ID} > .sp-intro-top::after {
  bottom: 0;
}

#${INTRO_ID} > .sp-intro-bottom::after {
  top: 0;
}

#${INTRO_ID} > .sp-intro-line {
  top: 50%;
  height: 2px;
  margin-top: -1px;
  background: linear-gradient(
    to right,
    transparent,
    var(--sp-accent, #0000f2) 22%,
    #ffffff 50%,
    rgba(185, 166, 255, 0.92) 78%,
    transparent
  );
  box-shadow:
    0 0 18px 2px color-mix(in srgb, var(--sp-accent, #0000f2) 66%, transparent),
    0 0 60px 8px color-mix(in srgb, var(--sp-accent, #0000f2) 26%, transparent);
  animation: mercury-sp-intro-line 0.78s cubic-bezier(0.6, 0, 0.2, 1) 0.04s both;
}

/* Beat 2: A local field-wake bloom decompresses behind the parting shutters (inside this pane only;
   the shared starfield canvas is no longer stretched, so the sidebar's glass stays still). */
#${INTRO_ID} > .sp-intro-bloom {
  inset: 0;
  background: radial-gradient(
    ellipse 70% 40% at 50% 50%,
    color-mix(in srgb, var(--sp-accent, #0000f2) 38%, transparent),
    transparent 70%
  );
  animation: mercury-sp-intro-bloom 1.05s cubic-bezier(0.2, 0.8, 0.2, 1) 0.36s both;
}

/* Beat 3: This pane's own UI materializes right after the shutters reveal open space (stays interactive the whole time). */
:root[${ROOT_ATTR}] [${INTRO_ATTR}] > :not(#${INTRO_ID}) {
  animation: mercury-sp-intro-ui 0.52s ease-out 0.76s both;
}

@keyframes mercury-sp-intro-line {
  0% { opacity: 0; transform: scaleX(0); }
  55% { opacity: 1; transform: scaleX(1); }
  100% { opacity: 0; transform: scaleX(1); }
}

@keyframes mercury-sp-intro-top {
  from { transform: translateY(0); }
  to { transform: translateY(-100%); }
}

@keyframes mercury-sp-intro-bottom {
  from { transform: translateY(0); }
  to { transform: translateY(100%); }
}

@keyframes mercury-sp-intro-bloom {
  from { opacity: 1; transform: scaleY(1.6) scaleX(1.1); }
  to { opacity: 0; transform: scale(1); }
}

@keyframes mercury-sp-intro-ui {
  from { opacity: 0; }
  to { opacity: 1; }
}

@media (prefers-reduced-motion: reduce) {
  #${INTRO_ID} {
    display: none !important;
  }
  :root[${ROOT_ATTR}] [${INTRO_ATTR}] > :not(#${INTRO_ID}) {
    animation: none !important;
  }
  :root[${ROOT_ATTR}] [data-chat-landing='true'] [data-slot='composer-dock'][data-redesigned-composer]:not([data-popped-out])::before {
    animation: none !important;
  }
}
`

export interface BackdropUpdate {
  prefs: SpacePrefs
  ambience: number
  effectiveAccent: string
  compact: boolean
}

class SpaceBackdropManager {
  private ctx: PluginContext | null = null
  private layer: HTMLDivElement | null = null
  private canvas: HTMLCanvasElement | null = null
  private styleEl: HTMLStyleElement | null = null
  private dynamicStyleEl: HTMLStyleElement | null = null
  private introEl: HTMLDivElement | null = null
  private introHost: HTMLElement | null = null
  private clearIntroTimer: (() => void) | null = null
  private introFrame = 0
  private lastIntroAt = 0
  private field: Starfield | null = null
  private reducedMotionQuery: MediaQueryList | null = null
  private offMotion: (() => void) | null = null
  private latest: BackdropUpdate | null = null
  private principle: string | null = null

  attach(ctx: PluginContext): void {
    this.ctx = ctx
  }

  private isReducedMotion(): boolean {
    if (typeof window === 'undefined' || !window.matchMedia) return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }

  show(state: BackdropUpdate): void {
    this.latest = state
    this.ensureMounted(state)
    this.applyDynamicTokens(state)

    const still = this.isReducedMotion()
    const options = {
      density: state.prefs.stars,
      speed: state.prefs.drift,
      accent: state.effectiveAccent,
      ambience: state.ambience,
      nebula: true,
      compact: state.compact,
      still
    }

    if (!this.field && this.canvas) {
      const g = this.canvas.getContext('2d')
      if (g) {
        this.field = new Starfield(this.canvas, g, options, {
          startLoop: (draw, fps) => createBudgetedLoop(draw, { fps, pauseWhenUnfocused: false }),
          addListener: (target, type, listener, opts) =>
            this.ctx
              ? this.ctx.addEventListener(target, type, listener, opts)
              : (() => {
                  target.addEventListener(type, listener, opts)
                  return () => target.removeEventListener(type, listener, opts)
                })()
        })
        this.canvas.setAttribute('data-ready', '')
      }
    } else if (this.field) {
      this.field.update(options)
    }
  }

  /**
   * Play Aperture inside the active chat pane only. Host resolution waits two frames so a
   * New chat tab (Ctrl+T) targets the freshly mounted pane rather than the one being hidden.
   * `origin` is the element that triggered it (a clicked control), used to pick its own pane.
   */
  playIntro(force = true, origin: Element | null = null): void {
    if (this.isReducedMotion() || typeof document === 'undefined' || typeof window === 'undefined') return
    const now = Date.now()
    if (!force && now - this.lastIntroAt < INTRO_COOLDOWN_MS) return
    this.lastIntroAt = now

    this.removeIntro()
    this.introFrame = window.requestAnimationFrame(() => {
      this.introFrame = window.requestAnimationFrame(() => {
        this.introFrame = 0
        const host = findIntroHost(origin && origin.isConnected ? origin : null)
        if (host) this.mountIntro(host)
      })
    })
  }

  private mountIntro(host: HTMLElement): void {
    this.removeIntro()
    host.setAttribute(INTRO_ATTR, '')
    const el = document.createElement('div')
    el.id = INTRO_ID
    el.setAttribute('aria-hidden', 'true')
    const bloom = document.createElement('i')
    bloom.className = 'sp-intro-bloom'
    const top = document.createElement('i')
    top.className = 'sp-intro-top'
    const bottom = document.createElement('i')
    bottom.className = 'sp-intro-bottom'
    const line = document.createElement('i')
    line.className = 'sp-intro-line'
    el.append(bloom, top, bottom, line)
    host.appendChild(el)
    this.introEl = el
    this.introHost = host

    const cleanup = () => this.removeIntro()
    if (this.ctx) {
      this.clearIntroTimer = this.ctx.setTimeout(cleanup, INTRO_DURATION_MS)
    } else {
      const id = window.setTimeout(cleanup, INTRO_DURATION_MS)
      this.clearIntroTimer = () => window.clearTimeout(id)
    }
  }

  private removeIntro(): void {
    if (this.introFrame && typeof window !== 'undefined') {
      window.cancelAnimationFrame(this.introFrame)
      this.introFrame = 0
    }
    if (this.clearIntroTimer) {
      this.clearIntroTimer()
      this.clearIntroTimer = null
    }
    if (this.introEl) {
      this.introEl.remove()
      this.introEl = null
    }
    if (this.introHost) {
      this.introHost.removeAttribute(INTRO_ATTR)
      this.introHost = null
    }
  }

  /** Pick a fresh Hermetic principle for the new-chat greeting (a new one per new chat). */
  rotatePrinciple(): void {
    this.principle = nextPrinciple(this.principle)
    this.applyPrinciple()
  }

  private applyPrinciple(): void {
    if (typeof document === 'undefined' || !this.principle) return
    document.documentElement.style.setProperty(PRINCIPLE_VAR, principleCssValue(this.principle))
  }

  dive(): void {
    this.field?.dive()
  }

  cruise(on: boolean): void {
    this.field?.cruise(on)
  }

  resetZoom(): void {
    this.field?.resetZoom()
  }

  private ensureMounted(state: BackdropUpdate): void {
    if (!this.styleEl || !this.styleEl.isConnected) {
      this.styleEl = document.createElement('style')
      this.styleEl.id = STYLE_ID
      this.styleEl.textContent = BACKDROP_CSS
      document.head.appendChild(this.styleEl)
    }

    if (!this.dynamicStyleEl || !this.dynamicStyleEl.isConnected) {
      this.dynamicStyleEl = document.createElement('style')
      this.dynamicStyleEl.id = DYNAMIC_STYLE_ID
      document.head.appendChild(this.dynamicStyleEl)
    }

    if (!this.layer || !this.layer.isConnected) {
      const layer = document.createElement('div')
      layer.id = LAYER_ID
      layer.setAttribute('aria-hidden', 'true')

      const canvas = document.createElement('canvas')
      canvas.className = 'mercury-space-canvas'

      const veil = document.createElement('div')
      veil.className = 'mercury-space-veil'

      layer.append(canvas, veil)
      document.body.prepend(layer)

      this.layer = layer
      this.canvas = canvas

      if (typeof window !== 'undefined' && window.matchMedia) {
        this.reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
        const onMotionChange = () => {
          if (this.latest) this.show(this.latest)
        }
        this.offMotion = this.ctx
          ? this.ctx.addEventListener(this.reducedMotionQuery, 'change', onMotionChange)
          : (() => {
              this.reducedMotionQuery!.addEventListener('change', onMotionChange)
              return () => this.reducedMotionQuery?.removeEventListener('change', onMotionChange)
            })()
      }
    }

    document.documentElement.setAttribute(ROOT_ATTR, '')
    document.documentElement.setAttribute(GLASS_ATTR, state.prefs.glass)
    if (!this.principle) this.principle = nextPrinciple()
    this.applyPrinciple()
  }

  private applyDynamicTokens(state: BackdropUpdate): void {
    if (!this.dynamicStyleEl) return
    const preset = GLASS_PRESETS[state.prefs.glass] ?? GLASS_PRESETS.balanced
    const accent = state.effectiveAccent
    const fg = foregroundOnAccent(accent)
    const darkInk = liftInkForDark(accent)
    const lightAccent = darkenForLight(accent)
    document.documentElement.setAttribute(GLASS_ATTR, state.prefs.glass)
    this.dynamicStyleEl.textContent = `:root[${ROOT_ATTR}] {
  --sp-accent: ${accent};
  --sp-accent-fg: ${fg};
  --sp-stage-tint: ${preset.stageTint};
  --sp-focus-tint: ${preset.focusTint};
  --sp-panel-keep: ${preset.panelKeep};
  --sp-card-keep: ${preset.cardKeep};
}
:root.dark[${ROOT_ATTR}][data-shell='portal'] {
  --portal-raw-accent: ${accent};
  --portal-raw-accent-on: ${fg};
  --portal-raw-accent-ink-dark: ${darkInk};
  --portal-surface-brand: ${accent};
  --portal-text-on-brand: ${fg};
  --portal-composer-cta-fill: ${accent};
  --portal-composer-cta-ink: ${fg};
}
:root:not(.dark)[${ROOT_ATTR}][data-shell='portal'] {
  --portal-raw-accent: ${lightAccent};
  --portal-raw-accent-on: #ffffff;
  --portal-raw-accent-ink-light: ${lightAccent};
  --portal-surface-brand: ${lightAccent};
  --portal-text-on-brand: #ffffff;
  --portal-composer-cta-fill: ${lightAccent};
  --portal-composer-cta-ink: #ffffff;
}`
  }

  hide(): void {
    this.removeIntro()
    if (this.field) {
      this.field.destroy()
      this.field = null
    }
    if (this.offMotion) {
      this.offMotion()
      this.offMotion = null
    }
    this.reducedMotionQuery = null
    if (this.layer) {
      this.layer.remove()
      this.layer = null
    }
    this.canvas = null
    if (this.styleEl) {
      this.styleEl.remove()
      this.styleEl = null
    }
    if (this.dynamicStyleEl) {
      this.dynamicStyleEl.remove()
      this.dynamicStyleEl = null
    }
    if (typeof document !== 'undefined') {
      document.documentElement.removeAttribute(ROOT_ATTR)
      document.documentElement.removeAttribute(GLASS_ATTR)
      document.documentElement.style.removeProperty(PRINCIPLE_VAR)
      delete document.documentElement.dataset.spaceFieldGrab
    }
    this.latest = null
  }
}

export const spaceBackdrop = new SpaceBackdropManager()
