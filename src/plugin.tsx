import {
  $accentOverride,
  APPEARANCE_AREAS,
  type HermesPlugin,
  host,
  PALETTE_AREA,
  type PaletteContribution,
  type PluginContext,
  requestTheme,
  setAccentOverride,
  STATUSBAR_AREAS,
  THEMES_AREA
} from '@hermes/plugin-sdk'
import { spaceBackdrop } from './backdrop'
import { onChatsHeader, paintChats } from './chats'
import {
  bindPrefsStorage,
  GLASS_LEVELS,
  getPrefs,
  resolveAmbience,
  SPACE_ACCENTS,
  subscribePrefs,
  updatePrefs
} from './prefs'
import { moonAmbience } from './sky'
import {
  buildSpaceTheme,
  extractThemeAccentSuffix,
  isSpaceThemeName,
  PLUGIN_ID,
  PLUGIN_LABEL,
  THEME_NAME
} from './theme'
import { SpaceAppearanceCard, SpaceSettingsPage, SpaceStatusbarPill } from './ui'

export { chooseIntroHost } from './backdrop'
export { HERMETIC, nextPrinciple, principleCssValue } from './greeting'

const NON_CHAT_PATH_RE =
  /^\/(settings|command-center|session-import|connections|capabilities|messaging|webhooks|artifacts|cron|inbox|profiles|agents|starmap|design-system)(\/|$)/

const EXPLICIT_NEW_CHAT_ARIA_RE = /^new (chat|session)( tab)?$/i
const BOOT_QUIET_MS = 1200

function currentHashPathname(): string {
  if (typeof window === 'undefined') return '/'
  const raw = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : window.location.hash
  const pathname = (raw.split('?')[0] || '/').trim()
  return pathname.startsWith('/') ? pathname : `/${pathname}`
}

/**
 * Pure transition rule for passive session-state changes:
 * Fires Aperture ONLY when transitioning out of a real stored conversation (`prevId !== null`)
 * into a freshly minted draft (`nextId === null`) on the chat view after startup has settled.
 * Never fires on initial app boot (`now < bootQuietUntil` or `prevId === null`) and never fires
 * when returning from Hermes Market / Settings to an already-open blank draft (`null -> null`).
 */
export function shouldPlayApertureOnSessionTransition(params: {
  active: boolean
  introEnabled: boolean
  prevStoredId: string | null
  nextStoredId: string | null
  pathname: string
  busy: boolean
  now: number
  bootQuietUntil: number
}): boolean {
  if (!params.active || !params.introEnabled || params.busy) return false
  if (params.now < params.bootQuietUntil) return false
  if (NON_CHAT_PATH_RE.test(params.pathname)) return false
  return params.prevStoredId !== null && params.nextStoredId === null
}

/** True when a clicked DOM element is an explicit "create new chat / new chat tab" control (never "Chats" nav or dropdown chevron). */
export function isExplicitNewChatTarget(target: EventTarget | null): boolean {
  if (typeof Element === 'undefined' || !(target instanceof Element)) return false
  if (target.closest('.portal-new-session-main, .new-session-option, .portal-session-tab button')) {
    return true
  }
  const button = target.closest('button, [role="menuitem"], [role="option"]')
  if (!button) return false
  const label = (button.getAttribute('aria-label') || '').trim()
  return EXPLICIT_NEW_CHAT_ARIA_RE.test(label)
}

/**
 * Shell-independent backdrop & session-activity controller.
 * Driven directly from `<html data-hermes-theme>` and SDK atoms so it works identically
 * in both the redesigned Portal shell and Classic shell (including while Settings overlays
 * are open or while live-previewing themes in the Cmd+K picker).
 */
function startBackdropSync(ctx: PluginContext): () => void {
  if (typeof document === 'undefined') return () => {}

  const root = document.documentElement
  const cleanups: Array<() => void> = []
  let rafId = 0
  let prevBusy = Boolean(host?.state?.busy?.get?.())
  let lastStoredSessionId: string | null = host?.state?.focusedStoredSessionId?.get?.() ?? null
  const bootQuietUntil = Date.now() + BOOT_QUIET_MS

  const isActive = () => isSpaceThemeName(root.dataset.hermesTheme)

  const handleStoredSessionTransition = () => {
    const nextStoredId = host?.state?.focusedStoredSessionId?.get?.() ?? null
    const prevStoredId = lastStoredSessionId
    lastStoredSessionId = nextStoredId

    // Every new draft gets a fresh principle above the command bar, intro or not.
    if (isActive() && prevStoredId !== null && nextStoredId === null) {
      spaceBackdrop.rotatePrinciple()
    }

    if (
      shouldPlayApertureOnSessionTransition({
        active: isActive(),
        introEnabled: getPrefs().introOnActivate,
        prevStoredId,
        nextStoredId,
        pathname: currentHashPathname(),
        busy: Boolean(host?.state?.busy?.get?.()),
        now: Date.now(),
        bootQuietUntil
      })
    ) {
      spaceBackdrop.playIntro(false)
    }
  }

  const syncBackdrop = () => {
    rafId = 0
    const painted = root.dataset.hermesTheme ?? ''
    if (!isSpaceThemeName(painted)) {
      spaceBackdrop.cruise(false)
      spaceBackdrop.hide()
      paintChats(null)
      return
    }

    paintChats(getPrefs().chatsFolded)
    const prefs = getPrefs()
    const override = $accentOverride?.get?.() ?? null
    const suffix = extractThemeAccentSuffix(painted)
    const effectiveAccent = override || suffix || prefs.accent
    const compact = Boolean(host?.state?.viewport?.get?.()?.narrow)

    spaceBackdrop.show({
      prefs,
      ambience: resolveAmbience(prefs),
      effectiveAccent,
      compact
    })
  }

  const scheduleSync = () => {
    if (!rafId && typeof window !== 'undefined') {
      rafId = window.requestAnimationFrame(syncBackdrop)
    }
  }

  // Trigger a crisp 1-second forward dive burst on prompt send (busy: false -> true),
  // matching Space's `pulse={spaceSends}` without holding warp pinned during model thinking.
  const syncActivity = () => {
    const prefs = getPrefs()
    const active = isActive()
    const busy = Boolean(host?.state?.busy?.get?.())

    const started = busy && !prevBusy
    prevBusy = busy

    if (active && prefs.warpOnActivity && started) {
      spaceBackdrop.dive()
    }
  }

  const observer = new MutationObserver(scheduleSync)
  observer.observe(root, {
    attributes: true,
    attributeFilter: ['data-hermes-theme', 'data-portal-accent', 'data-shell', 'class']
  })
  cleanups.push(() => observer.disconnect())

  // Keep the CHATS count fresh as the side nav list grows, shrinks or remounts.
  if (typeof document !== 'undefined' && document.body) {
    let chatsRaf = 0
    const chatsObserver = new MutationObserver(() => {
      if (chatsRaf || !isActive()) return
      chatsRaf = window.requestAnimationFrame(() => {
        chatsRaf = 0
        if (isActive()) paintChats(getPrefs().chatsFolded)
      })
    })
    chatsObserver.observe(document.body, { childList: true, subtree: true })
    cleanups.push(() => {
      chatsObserver.disconnect()
      if (chatsRaf) window.cancelAnimationFrame(chatsRaf)
    })
  }

  cleanups.push(
    subscribePrefs(() => {
      syncBackdrop()
    })
  )

  if ($accentOverride?.subscribe) {
    cleanups.push($accentOverride.subscribe(scheduleSync))
  }
  if (host?.state?.viewport?.subscribe) {
    cleanups.push(host.state.viewport.subscribe(scheduleSync))
  }
  if (host?.state?.busy?.subscribe) {
    cleanups.push(host.state.busy.subscribe(syncActivity))
  }
  if (host?.state?.focusedStoredSessionId?.subscribe) {
    cleanups.push(host.state.focusedStoredSessionId.subscribe(handleStoredSessionTransition))
  }

  if (typeof window !== 'undefined') {
    const onExplicitNewSession = () => {
      if (isActive()) spaceBackdrop.rotatePrinciple()
      if (isActive() && getPrefs().introOnActivate) {
        spaceBackdrop.playIntro(false)
      }
    }
    const onWindowClick = (event: Event) => {
      if (isActive() && onChatsHeader(event)) {
        event.preventDefault()
        event.stopPropagation()
        updatePrefs({ chatsFolded: !getPrefs().chatsFolded })
        return
      }
      if (!isActive() || !isExplicitNewChatTarget(event.target)) return
      spaceBackdrop.rotatePrinciple()
      if (getPrefs().introOnActivate) {
        spaceBackdrop.playIntro(false, event.target instanceof Element ? event.target : null)
      }
    }
    const onWindowKeyDown = (event: Event) => {
      if (!(event instanceof KeyboardEvent)) return
      if (!isActive()) return
      if (event.altKey || event.shiftKey || !(event.ctrlKey || event.metaKey)) return
      const key = event.key.toLowerCase()
      if ((key === 'n' && currentHashPathname() !== '/agents') || key === 't') {
        spaceBackdrop.rotatePrinciple()
        if (getPrefs().introOnActivate) spaceBackdrop.playIntro(false)
      }
    }
    cleanups.push(ctx.addEventListener(window, 'hermes:new-session-shortcut', onExplicitNewSession))
    cleanups.push(ctx.addEventListener(window, 'click', onWindowClick, true))
    cleanups.push(ctx.addEventListener(window, 'keydown', onWindowKeyDown, true))
  }

  cleanups.push(ctx.setInterval(scheduleSync, 600_000))

  // Smoothly migrate users who still have the pre-rename `mercury` theme active.
  if ((root.dataset.hermesTheme ?? '').startsWith('mercury')) {
    ctx.setTimeout(() => {
      requestTheme(THEME_NAME)
    }, 32)
  }

  syncBackdrop()

  return () => {
    if (rafId && typeof window !== 'undefined') {
      window.cancelAnimationFrame(rafId)
      rafId = 0
    }
    for (const fn of cleanups.splice(0)) {
      fn()
    }
    spaceBackdrop.hide()
    paintChats(null)
  }
}

function buildPaletteCommands(): Array<{ id: string; area: string; data: PaletteContribution }> {
  const commands: PaletteContribution[] = [
    {
      id: 'space.apply',
      label: 'Space: Apply theme',
      keywords: ['space', 'starfield', 'theme', 'stars'],
      run: () => {
        requestTheme(THEME_NAME)
      }
    },
    {
      id: 'space.dive',
      label: 'Space: Trigger warp dive',
      keywords: ['space', 'warp', 'dive', 'stars', 'hyperdrive'],
      run: () => {
        if (typeof document !== 'undefined' && !isSpaceThemeName(document.documentElement.dataset.hermesTheme)) {
          requestTheme(THEME_NAME)
        }
        spaceBackdrop.dive()
      }
    },
    {
      id: 'space.aperture',
      label: 'Space: Play Aperture intro',
      keywords: ['space', 'aperture', 'intro', 'shutter', 'new chat'],
      run: () => {
        if (typeof document !== 'undefined' && !isSpaceThemeName(document.documentElement.dataset.hermesTheme)) {
          requestTheme(THEME_NAME)
        }
        spaceBackdrop.playIntro(true)
      }
    },
    {
      id: 'space.reset-zoom',
      label: 'Space: Reset starfield zoom',
      keywords: ['space', 'zoom', 'reset', 'starfield'],
      run: () => {
        spaceBackdrop.resetZoom()
      }
    },
    {
      id: 'space.cycle-accent',
      label: 'Space: Cycle accent',
      keywords: [
        'space',
        'accent',
        'color',
        'nous',
        'blue',
        'cobalt',
        'sky',
        'cyan',
        'mint',
        'neon',
        'green',
        'lime',
        'yellow',
        'solar',
        'gold',
        'amber',
        'orange',
        'coral',
        'crimson',
        'scarlet',
        'red',
        'rose',
        'magenta',
        'violet',
        'ultraviolet',
        'purple',
        'quicksilver',
        'silver'
      ],
      run: () => {
        const current = getPrefs().accent.toLowerCase()
        const idx = SPACE_ACCENTS.findIndex(([, hex]) => hex.toLowerCase() === current)
        const [name, nextHex] = SPACE_ACCENTS[(idx + 1) % SPACE_ACCENTS.length]!
        updatePrefs({ accent: nextHex })
        if (typeof setAccentOverride === 'function') setAccentOverride(null)
        if (typeof document !== 'undefined' && isSpaceThemeName(document.documentElement.dataset.hermesTheme)) {
          requestTheme(THEME_NAME)
        }
        host?.notify?.({
          kind: 'info',
          title: PLUGIN_LABEL,
          message: `Accent: ${name}`,
          durationMs: 2200
        })
      }
    },
    {
      id: 'space.cycle-glass',
      label: 'Space: Cycle glass depth (Clear, Balanced, Deep)',
      keywords: ['space', 'glass', 'veil', 'blur', 'opacity'],
      run: () => {
        const current = getPrefs().glass
        const idx = GLASS_LEVELS.findIndex(([id]) => id === current)
        const [nextId, label] = GLASS_LEVELS[(idx + 1) % GLASS_LEVELS.length]!
        updatePrefs({ glass: nextId })
        host?.notify?.({
          kind: 'info',
          title: PLUGIN_LABEL,
          message: `Glass: ${label}`,
          durationMs: 2200
        })
      }
    },
    {
      id: 'space.toggle-chats',
      label: 'Space: Fold or unfold the Chats section',
      keywords: ['space', 'chats', 'sidebar', 'collapse', 'expand', 'fold'],
      run: () => updatePrefs({ chatsFolded: !getPrefs().chatsFolded })
    },
    {
      id: 'space.toggle-moon',
      label: 'Space: Toggle moon ambience override',
      keywords: ['space', 'moon', 'lunar', 'ambience', 'sky'],
      run: () => {
        const cur = getPrefs()
        const nextOverride = !cur.ambienceOverride
        updatePrefs(
          nextOverride
            ? { ambienceOverride: true, ambience: moonAmbience(Date.now()) }
            : { ambienceOverride: false }
        )
        host?.notify?.({
          kind: 'info',
          title: PLUGIN_LABEL,
          message: nextOverride ? 'Manual sky ambience enabled' : 'Following live moon illumination',
          durationMs: 2400
        })
      }
    }
  ]

  return commands.map(data => ({ id: data.id, area: PALETTE_AREA, data }))
}

const plugin: HermesPlugin = {
  id: PLUGIN_ID,
  name: PLUGIN_LABEL,
  description:
    'Interactive 3D sky-sphere starfield, fractal deep-field zoom, Sora typography, lunar ambience, nine cosmic accents, and smoked-glass panels for Hermes Desktop.',
  register(ctx: PluginContext) {
    bindPrefsStorage(ctx.storage)
    spaceBackdrop.attach(ctx)
    ctx.onDispose(() => spaceBackdrop.hide())

    // Keep THEMES_AREA registered with the user's selected Space accent.
    let registeredAccent = ''
    let disposeTheme: (() => void) | null = null
    const syncThemeRegistration = () => {
      const accent = getPrefs().accent
      if (disposeTheme && accent === registeredAccent) return
      if (disposeTheme) disposeTheme()
      registeredAccent = accent
      disposeTheme = ctx.register({
        id: THEME_NAME,
        area: THEMES_AREA,
        data: buildSpaceTheme(accent)
      })
    }

    syncThemeRegistration()
    const unsubPrefs = subscribePrefs(syncThemeRegistration)
    ctx.onDispose(() => {
      unsubPrefs()
      if (disposeTheme) {
        disposeTheme()
        disposeTheme = null
      }
    })

    ctx.onDispose(startBackdropSync(ctx))

    if (APPEARANCE_AREAS && APPEARANCE_AREAS.extra) {
      ctx.register({
        id: 'appearance-card',
        area: APPEARANCE_AREAS.extra,
        render: () => <SpaceAppearanceCard />
      })
    }

    if (STATUSBAR_AREAS && STATUSBAR_AREAS.right) {
      ctx.register({
        id: 'moon-pill',
        area: STATUSBAR_AREAS.right,
        order: 40,
        render: () => <SpaceStatusbarPill />
      })
    }

    if (typeof ctx.registerSettingsPage === 'function') {
      ctx.registerSettingsPage({
        id: 'settings',
        title: PLUGIN_LABEL,
        icon: 'sparkle',
        render: () => <SpaceSettingsPage />
      })
    }

    ctx.registerMany(buildPaletteCommands())
  }
}

export default plugin
