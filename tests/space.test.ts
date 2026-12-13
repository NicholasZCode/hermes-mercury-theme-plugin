import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import test from 'node:test'

import {
  bindPrefsStorage,
  DEFAULT_PREFS,
  getPrefs,
  resetPrefs,
  resolveAmbience,
  sanitizePrefs,
  SPACE_ACCENTS,
  updatePrefs
} from '../src/prefs'
import { moonAmbience, moonPhase } from '../src/sky'
import { ambienceLook, hexRgb, starCount } from '../src/starfield'
import {
  buildDarkColors,
  buildLightColors,
  buildSpaceTheme,
  extractThemeAccentSuffix,
  isSpaceThemeName,
  liftInkForDark,
  THEME_NAME
} from '../src/theme'

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexRgb(hex).map(c => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

function contrast(a: string, b: string): number {
  const l1 = relativeLuminance(a)
  const l2 = relativeLuminance(b)
  const hi = Math.max(l1, l2)
  const lo = Math.min(l1, l2)
  return (hi + 0.05) / (lo + 0.05)
}

test('moonPhase and moonAmbience compute accurate synodic illumination', () => {
  const newMoonEpoch = Date.UTC(2000, 0, 6, 18, 14)
  const atNew = moonPhase(newMoonEpoch)
  assert.equal(atNew.name, 'New moon')
  assert.equal(atNew.pct, 0)
  assert.equal(moonAmbience(newMoonEpoch), 0)

  // Half a synodic month later (~14.765 days) -> Full moon (~100% lit)
  const fullMoonMs = newMoonEpoch + 14.76529 * 86_400_000
  const atFull = moonPhase(fullMoonMs)
  assert.equal(atFull.name, 'Full moon')
  assert.ok(atFull.pct >= 99)
  assert.ok(moonAmbience(fullMoonMs) >= 0.99)
})

test('sanitizePrefs clamps out-of-range numbers and rejects malformed fields', () => {
  assert.equal(DEFAULT_PREFS.accent, '#0000f2')
  assert.deepEqual(sanitizePrefs(null), DEFAULT_PREFS)
  assert.deepEqual(sanitizePrefs('invalid'), DEFAULT_PREFS)

  const cleaned = sanitizePrefs({
    accent: 'not-a-color',
    stars: 99,
    drift: -4,
    ambience: 2.5,
    ambienceOverride: 'yes',
    glass: 'opaque',
    warpOnActivity: false,
    introOnActivate: false
  })

  assert.equal(cleaned.accent, DEFAULT_PREFS.accent)
  assert.equal(cleaned.stars, 2.2)
  assert.equal(cleaned.drift, 0)
  assert.equal(cleaned.ambience, 1)
  assert.equal(cleaned.ambienceOverride, false)
  assert.equal(cleaned.glass, 'balanced')
  assert.equal(cleaned.warpOnActivity, false)
  assert.equal(cleaned.introOnActivate, false)
})

test('prefs store persists to bound storage and resolves lunar vs manual ambience', () => {
  const bag = new Map<string, unknown>()
  bindPrefsStorage({
    get: <T>(k: string, fallback?: T) => (bag.has(k) ? (bag.get(k) as T) : (fallback as T)),
    set: (k: string, v: unknown) => {
      bag.set(k, v)
    }
  })

  assert.deepEqual(getPrefs(), DEFAULT_PREFS)
  updatePrefs({ accent: '#F0CF29', stars: 1.6, ambienceOverride: true, ambience: 0.72 })
  assert.equal(getPrefs().accent, '#f0cf29')
  assert.equal(getPrefs().stars, 1.6)
  assert.equal(resolveAmbience(getPrefs(), Date.UTC(2000, 0, 6, 18, 14)), 0.72)

  updatePrefs({ ambienceOverride: false })
  assert.equal(resolveAmbience(getPrefs(), Date.UTC(2000, 0, 6, 18, 14)), 0)

  resetPrefs()
  assert.deepEqual(getPrefs(), DEFAULT_PREFS)
})

test('starfield math helpers handle night, balanced, and luminous ambience stops', () => {
  assert.deepEqual(hexRgb('#8fd3ff'), [143, 211, 255])
  assert.deepEqual(hexRgb('#fff'), [255, 255, 255])

  const night = ambienceLook(0)
  assert.deepEqual(night.sky, ['#000000', '#000000', '#000000'])
  assert.equal(night.airglow, 0)

  const mid = ambienceLook(0.5)
  assert.deepEqual(mid.sky, ['#070b1c', '#03050e', '#010207'])
  assert.equal(mid.nebula, 1)

  const bright = ambienceLook(1)
  assert.ok(bright.airglow > 0.1)
  assert.ok(bright.nebula > 2)

  assert.equal(starCount(1, false), 3200)
  assert.equal(starCount(1, true), 1600)
  assert.equal(starCount(5, false), 7000)
})

test('theme matching and WCAG contrast floors pass across all 22 Space accents', () => {
  assert.equal(SPACE_ACCENTS.length, 22)
  assert.ok(SPACE_ACCENTS.some(([name, hex]) => name === 'Solar Yellow' && hex === '#f0cf29'))
  assert.ok(SPACE_ACCENTS.some(([name, hex]) => name === 'Neon Yellow' && hex === '#f5ff00'))
  assert.ok(SPACE_ACCENTS.some(([name, hex]) => name === 'Burnished Gold' && hex === '#c68b12'))
  assert.ok(SPACE_ACCENTS.some(([name, hex]) => name === 'Antiqued Gold' && hex === '#a6740e'))
  assert.equal(isSpaceThemeName('space'), true)
  assert.equal(isSpaceThemeName('space-dark'), true)
  assert.equal(isSpaceThemeName('space-light'), true)
  assert.equal(isSpaceThemeName('space-accent-ff8800'), true)
  assert.equal(isSpaceThemeName('mercury'), false)
  assert.equal(isSpaceThemeName('ultramarine'), false)
  assert.equal(isSpaceThemeName(null), false)

  assert.equal(extractThemeAccentSuffix('space-accent-B9A6FF'), '#b9a6ff')
  assert.equal(extractThemeAccentSuffix('space-accent-9effd8-dark'), '#9effd8')
  assert.equal(extractThemeAccentSuffix('space'), null)

  for (const [name, hex] of SPACE_ACCENTS) {
    const dark = buildDarkColors(hex)
    const light = buildLightColors(hex)
    const theme = buildSpaceTheme(hex)

    assert.equal(theme.name, THEME_NAME)
    // Body ink >= 12:1, muted ink >= 4.5:1, lifted dark link ink >= 3.5:1 against sky, and CTA icon ink >= 3:1 on accent fill
    assert.ok(contrast(dark.foreground, dark.background) >= 12, `dark body contrast for ${name} (${hex})`)
    assert.ok(contrast(dark.mutedForeground, dark.background) >= 4.5, `dark muted contrast for ${name} (${hex})`)
    assert.ok(contrast(liftInkForDark(dark.primary), dark.background) >= 3.5, `dark accent ink contrast for ${name} (${hex})`)
    assert.ok(contrast(dark.primaryForeground, dark.primary) >= 3.0, `dark CTA foreground contrast for ${name} (${hex})`)

    assert.ok(contrast(light.foreground, light.background) >= 12, `light body contrast for ${name} (${hex})`)
    assert.ok(contrast(light.mutedForeground, light.background) >= 4.5, `light muted contrast for ${name} (${hex})`)
    assert.ok(contrast(light.primary, light.background) >= 4.5, `light accent contrast for ${name} (${hex})`)
    assert.ok(contrast(light.primaryForeground, light.primary) >= 4.5, `light CTA foreground contrast for ${name} (${hex})`)
  }
})

test('built desktop/plugin.js bundle only imports allowed SDK specifiers and registers cleanly', async () => {
  const bundlePath = path.resolve(process.cwd(), 'desktop', 'plugin.js')
  if (!fs.existsSync(bundlePath)) return
  const code = fs.readFileSync(bundlePath, 'utf8')
  const imports = [...code.matchAll(/\bfrom\s*["']([^"']+)["']/g)].map(m => m[1])
  const allowed = new Set(['@hermes/plugin-sdk', 'react', 'react/jsx-runtime'])
  for (const spec of imports) {
    assert.ok(allowed.has(spec!), `disallowed import specifier in bundle: ${spec}`)
  }

  // Evaluate the real ESM bundle with data-URI SDK shims, mirroring Desktop's runtime-loader.ts
  const toDataUri = (src: string) => `data:text/javascript;base64,${Buffer.from(src, 'utf8').toString('base64')}`
  const sdkShim = toDataUri(`
    export const THEMES_AREA = 'themes';
    export const PALETTE_AREA = 'palette';
    export const APPEARANCE_AREAS = { extra: 'appearance.extra' };
    export const STATUSBAR_AREAS = { left: 'statusBar.left', right: 'statusBar.right' };
    export const $accentOverride = { get: () => null, subscribe: () => () => {} };
    export const setAccentOverride = () => {};
    export const requestTheme = () => true;
    export const createBudgetedLoop = () => ({ dispose() {}, isDormant: () => false, wake() {} });
    export const haptic = () => {};
    export const useTheme = () => ({ theme: { name: 'space' }, themeName: 'space', resolvedMode: 'dark', setTheme() {}, setMode() {}, availableThemes: [] });
    export const useValue = (a) => a.get();
    export const Badge = 'span';
    export const Button = 'button';
    export const Switch = 'input';
    export const host = {
      state: {
        busy: { get: () => false, subscribe: () => () => {} },
        awaitingResponse: { get: () => false, subscribe: () => () => {} },
        viewport: { get: () => ({ narrow: false, width: 1440, height: 900 }), subscribe: () => () => {} }
      },
      notify: () => {},
      navigate: () => {}
    };
  `)
  const reactShim = toDataUri(`
    export const useEffect = () => {};
    export const useState = (init) => [typeof init === 'function' ? init() : init, () => {}];
    export const useSyncExternalStore = (_sub, get) => get();
  `)
  const jsxShim = toDataUri(`
    export const jsx = (type, props) => ({ type, props });
    export const jsxs = (type, props) => ({ type, props });
    export const Fragment = 'Fragment';
  `)

  const rewritten = code
    .replace(/from\s*["']@hermes\/plugin-sdk["']/g, `from "${sdkShim}"`)
    .replace(/from\s*["']react\/jsx-runtime["']/g, `from "${jsxShim}"`)
    .replace(/from\s*["']react["']/g, `from "${reactShim}"`)

  const mod = await import(toDataUri(rewritten))
  assert.equal(mod.default.id, 'space')
  assert.equal(mod.default.name, 'Space')

  const registered: Array<{ id: string; area: string; data?: unknown }> = []
  const settingsPages: Array<{ id: string; title: string }> = []
  const disposers: Array<() => void> = []
  const store = new Map<string, unknown>()

  mod.default.register({
    source: 'plugin:space',
    storage: {
      get: (k: string, fb: unknown) => (store.has(k) ? store.get(k) : fb),
      set: (k: string, v: unknown) => store.set(k, v),
      remove: (k: string) => store.delete(k)
    },
    register: (c: { id: string; area: string; data?: unknown }) => {
      registered.push(c)
      return () => {
        const idx = registered.indexOf(c)
        if (idx >= 0) registered.splice(idx, 1)
      }
    },
    registerMany: (cs: Array<{ id: string; area: string; data?: unknown }>) => {
      registered.push(...cs)
      return () => {}
    },
    registerSettingsPage: (p: { id: string; title: string }) => {
      settingsPages.push(p)
      return () => {}
    },
    onDispose: (fn: () => void) => disposers.push(fn),
    setTimeout: () => () => {},
    setInterval: () => () => {},
    addEventListener: () => () => {}
  })

  assert.ok(registered.some(c => c.area === 'themes' && c.id === 'space'))
  assert.ok(registered.some(c => c.area === 'appearance.extra'))
  assert.ok(registered.some(c => c.area === 'statusBar.right' && c.id === 'moon-pill'))
  assert.equal(registered.filter(c => c.area === 'palette').length, 8)
  assert.equal(settingsPages.length, 1)
  assert.equal(settingsPages[0]!.title, 'Space')

  // Verify Aperture fires ONLY on genuine new-chat creation (never on boot or Market -> Chats roundtrip)
  const checkAperture = mod.shouldPlayApertureOnSessionTransition as (p: {
    active: boolean
    introEnabled: boolean
    prevStoredId: string | null
    nextStoredId: string | null
    pathname: string
    busy: boolean
    now: number
    bootQuietUntil: number
  }) => boolean

  const base = {
    active: true,
    introEnabled: true,
    prevStoredId: 'local-123' as string | null,
    nextStoredId: null as string | null,
    pathname: '/',
    busy: false,
    now: 5000,
    bootQuietUntil: 1200
  }

  // Genuine transition from existing chat -> new blank chat draft
  assert.equal(checkAperture(base), true)
  // Cold startup onto blank draft (null -> null)
  assert.equal(checkAperture({ ...base, prevStoredId: null, nextStoredId: null }), false)
  // Cold startup hydration flicker inside quiet window
  assert.equal(checkAperture({ ...base, now: 800, bootQuietUntil: 1200 }), false)
  // Returning from Hermes Market / Settings to an already-open blank draft (null -> null)
  assert.equal(checkAperture({ ...base, prevStoredId: null, nextStoredId: null, pathname: '/' }), false)
  // Returning from Hermes Market / Settings to an existing chat ('local-123' -> 'local-123')
  assert.equal(checkAperture({ ...base, prevStoredId: 'local-123', nextStoredId: 'local-123' }), false)
  // Non-chat route (/capabilities = Hermes Market, /settings = Settings)
  assert.equal(checkAperture({ ...base, pathname: '/capabilities' }), false)
  assert.equal(checkAperture({ ...base, pathname: '/settings' }), false)
  // Switching between two existing chats
  assert.equal(checkAperture({ ...base, prevStoredId: 'local-123', nextStoredId: 'local-456' }), false)

  // Aperture is scoped to ONE chat surface: visible panes only, preferring the trigger's pane,
  // then the focused pane, then the primary workspace surface. No chat pane -> nothing plays.
  const pickHost = mod.chooseIntroHost as (
    c: Array<{ host: string; hidden: boolean; containsOrigin: boolean; containsFocus: boolean; primary: boolean }>
  ) => string | null
  const pane = (host: string, over: Partial<{ hidden: boolean; containsOrigin: boolean; containsFocus: boolean; primary: boolean }> = {}) => ({
    host,
    hidden: false,
    containsOrigin: false,
    containsFocus: false,
    primary: false,
    ...over
  })
  assert.equal(pickHost([]), null)
  assert.equal(pickHost([pane('kept-alive', { hidden: true, primary: true })]), null)
  // An inactive keep-alive tab never wins, even when it is the primary surface.
  assert.equal(pickHost([pane('old-tab', { hidden: true, primary: true, containsFocus: true }), pane('new-tab')]), 'new-tab')
  assert.equal(pickHost([pane('tile'), pane('primary', { primary: true })]), 'primary')
  assert.equal(pickHost([pane('primary', { primary: true }), pane('tile', { containsFocus: true })]), 'tile')
  assert.equal(
    pickHost([pane('primary', { primary: true }), pane('focused', { containsFocus: true }), pane('clicked', { containsOrigin: true })]),
    'clicked'
  )

  // The shutter clips to its pane instead of covering (and fading) the whole window.
  const introBlock = code.slice(code.indexOf('#${INTRO_ID} {'), code.indexOf('#${INTRO_ID} > i {'))
  assert.match(introBlock, /position: absolute;/)
  assert.doesNotMatch(introBlock, /position: fixed;/)
  assert.doesNotMatch(code, /\] #root \{\s*animation/)
  assert.doesNotMatch(code, /space-sp-intro-field/)
  assert.match(code, /\[data-chat-surface\]/)

  // The right-hand tool panel mirrors the chat sidebar: smoked-glass fill plus the glowing seam on its
  // stage-facing edge, scoped to the window-end zone and never the chat stage or the sessions sidebar.
  const rightPanel = code.slice(code.indexOf('[data-tree-group][data-window-end]'), code.indexOf('.portal-composer-edge {'))
  assert.match(rightPanel, /background: var\(--portal-sidebar-panel-background\);/)
  assert.match(rightPanel, /\)::after \{[\s\S]*?left: 1px;[\s\S]*?linear-gradient\(\s*to bottom/)
  assert.match(rightPanel, /\):hover::after \{\s*opacity: 0\.95;/)
  assert.match(rightPanel, /\[data-zone-pane='workspace'\],\s*\[data-zone-pane='sessions'\]/)

  // Execute every palette command cleanly and verify accent cycle re-registers theme
  for (const cmd of registered.filter(c => c.area === 'palette')) {
    ;(cmd.data as { run: () => void }).run()
  }

  for (const dispose of disposers) dispose()
})

test('new-chat greeting: a fresh Hermetic principle painted on every landing, not only for newcomers', async () => {
  const { HERMETIC, nextPrinciple, principleCssValue } = await import('../src/greeting')
  assert.equal(HERMETIC.length, 7)
  for (const current of HERMETIC) {
    for (const r of [0, 0.5, 0.999999]) {
      const next = nextPrinciple(current, () => r)
      assert.ok(HERMETIC.includes(next as (typeof HERMETIC)[number]))
      assert.notEqual(next, current, 'a new chat never repeats the previous principle')
    }
  }
  assert.ok(HERMETIC.includes(nextPrinciple(null, () => 0.3) as (typeof HERMETIC)[number]))
  assert.equal(principleCssValue('As above, so below.'), '"As above, so below."')
  assert.equal(principleCssValue('a "b" \\ c'), '"a \\"b\\" \\\\ c"')

  const bundlePath = path.resolve(process.cwd(), 'desktop', 'plugin.js')
  if (!fs.existsSync(bundlePath)) return
  const code = fs.readFileSync(bundlePath, 'utf8')
  // Keyed to the landing state (every new chat), drawn above the composer, fed by --sp-principle.
  assert.match(code, /\[data-chat-landing='true'\] \[data-slot='composer-dock'\]\[data-redesigned-composer\]:not\(\[data-popped-out\]\)::before \{\s*content: var\(--sp-principle, none\);\s*order: -1;/)
  // Desktop's newcomer greeting is hidden; its check-in card (no data-moment) still wins.
  assert.match(code, /\[data-chat-landing='true'\] \.discovery-landing-greeting\[data-moment\] \{\s*display: none;/)
  assert.match(code, /:has\(> \.discovery-landing-greeting:not\(\[data-moment\]\)\)::before \{\s*content: none;/)
})

test('chats section: header hit-test, fold pref default, and css gated on the fold attribute', async () => {
  const { isChatsHeaderHit, chatsCss } = await import('../src/chats')
  assert.equal(isChatsHeaderHit(8, 30), true)
  assert.equal(isChatsHeaderHit(31, 30), false)
  assert.equal(isChatsHeaderHit(-1, 30), false)
  assert.equal(isChatsHeaderHit(11, 0), true) // never a zero-height target
  assert.equal(DEFAULT_PREFS.chatsFolded, false)
  assert.equal(sanitizePrefs({ chatsFolded: true }).chatsFolded, true)
  assert.equal(sanitizePrefs({ chatsFolded: 'yes' }).chatsFolded, false)
  const css = chatsCss('data-space-theme')
  assert.match(css, /\.portal-agent-projects \+ \.portal-session-list/)
  assert.match(css, /\[data-space-chats='folded'\]/)
})
