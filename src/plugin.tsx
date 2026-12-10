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
  THEMES_AREA
} from '@hermes/plugin-sdk'
import { spaceBackdrop } from './backdrop'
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
import { SpaceAppearanceCard, SpaceSettingsPage } from './ui'

/** Wait briefly before engaging continuous cruise warp so sub-120ms loads stay still. */
const WARP_AFTER_MS = 120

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
  let clearWarpTimer: (() => void) | null = null

  const isActive = () => isSpaceThemeName(root.dataset.hermesTheme)

  const syncBackdrop = () => {
    rafId = 0
    const painted = root.dataset.hermesTheme ?? ''
    if (!isSpaceThemeName(painted)) {
      if (clearWarpTimer) {
        clearWarpTimer()
        clearWarpTimer = null
      }
      spaceBackdrop.cruise(false)
      spaceBackdrop.hide()
      return
    }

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

  const syncActivity = () => {
    const prefs = getPrefs()
    const active = isActive()
    const busy = Boolean(host?.state?.busy?.get?.())
    const awaiting = Boolean(host?.state?.awaitingResponse?.get?.())

    const started = busy && !prevBusy
    prevBusy = busy

    if (active && prefs.warpOnActivity && started) {
      spaceBackdrop.dive()
    }

    if (clearWarpTimer) {
      clearWarpTimer()
      clearWarpTimer = null
    }

    if (active && prefs.warpOnActivity && awaiting) {
      clearWarpTimer = ctx.setTimeout(() => {
        clearWarpTimer = null
        if (isActive() && getPrefs().warpOnActivity && Boolean(host?.state?.awaitingResponse?.get?.())) {
          spaceBackdrop.cruise(true)
        }
      }, WARP_AFTER_MS)
    } else {
      spaceBackdrop.cruise(false)
    }
  }

  const observer = new MutationObserver(scheduleSync)
  observer.observe(root, {
    attributes: true,
    attributeFilter: ['data-hermes-theme', 'data-shell', 'class']
  })
  cleanups.push(() => observer.disconnect())

  cleanups.push(
    subscribePrefs(() => {
      syncBackdrop()
      syncActivity()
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
  if (host?.state?.awaitingResponse?.subscribe) {
    cleanups.push(host.state.awaitingResponse.subscribe(syncActivity))
  }

  cleanups.push(ctx.setInterval(scheduleSync, 600_000))

  syncBackdrop()
  syncActivity()

  return () => {
    if (rafId && typeof window !== 'undefined') {
      window.cancelAnimationFrame(rafId)
      rafId = 0
    }
    if (clearWarpTimer) {
      clearWarpTimer()
      clearWarpTimer = null
    }
    for (const fn of cleanups.splice(0)) {
      fn()
    }
    spaceBackdrop.hide()
  }
}

function buildPaletteCommands(): Array<{ id: string; area: string; data: PaletteContribution }> {
  const commands: PaletteContribution[] = [
    {
      id: 'mercury-space.apply',
      label: 'Mercury Space: Apply theme',
      keywords: ['space', 'mercury', 'starfield', 'theme', 'stars'],
      run: () => {
        requestTheme(THEME_NAME)
      }
    },
    {
      id: 'mercury-space.dive',
      label: 'Mercury Space: Trigger warp dive',
      keywords: ['space', 'warp', 'dive', 'stars', 'hyperdrive'],
      run: () => {
        if (typeof document !== 'undefined' && !isSpaceThemeName(document.documentElement.dataset.hermesTheme)) {
          requestTheme(THEME_NAME)
        }
        spaceBackdrop.dive()
      }
    },
    {
      id: 'mercury-space.reset-zoom',
      label: 'Mercury Space: Reset starfield zoom',
      keywords: ['space', 'zoom', 'reset', 'starfield'],
      run: () => {
        spaceBackdrop.resetZoom()
      }
    },
    {
      id: 'mercury-space.cycle-accent',
      label: 'Mercury Space: Cycle accent (Sky, Violet, Amber, Mint)',
      keywords: ['space', 'accent', 'color', 'sky', 'violet', 'amber', 'mint'],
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
      id: 'mercury-space.cycle-glass',
      label: 'Mercury Space: Cycle glass depth (Clear, Balanced, Deep)',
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
      id: 'mercury-space.toggle-moon',
      label: 'Mercury Space: Toggle moon ambience override',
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
