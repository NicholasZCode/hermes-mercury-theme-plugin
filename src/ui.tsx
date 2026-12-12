import {
  $accentOverride,
  Badge,
  Button,
  haptic,
  host,
  requestTheme,
  setAccentOverride,
  Switch,
  useTheme,
  useValue
} from '@hermes/plugin-sdk'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { spaceBackdrop } from './backdrop'
import {
  FIELD_RANGE,
  GLASS_LEVELS,
  getPrefs,
  type GlassDepth,
  QUICKSILVER_HEX,
  resetPrefs,
  resolveAmbience,
  SPACE_ACCENTS,
  type SpacePrefs,
  subscribePrefs,
  updatePrefs
} from './prefs'
import { type MoonInfo, moonPhase } from './sky'
import { extractThemeAccentSuffix, isSpaceThemeName, THEME_NAME } from './theme'

export function useSpacePrefs(): SpacePrefs {
  return useSyncExternalStore(subscribePrefs, getPrefs, getPrefs)
}

export function useLiveMoon(): MoonInfo {
  const [moon, setMoon] = useState<MoonInfo>(() => moonPhase(Date.now()))
  useEffect(() => {
    setMoon(moonPhase(Date.now()))
    const id = window.setInterval(() => setMoon(moonPhase(Date.now())), 600_000)
    return () => window.clearInterval(id)
  }, [])
  return moon
}

function useActiveSpaceState(): {
  active: boolean
  effectiveAccent: string
  resolvedMode: 'light' | 'dark'
  setTheme: (name: string) => void
  setMode: (mode: 'light' | 'dark' | 'system') => void
} {
  const { theme, themeName, resolvedMode, setTheme, setMode } = useTheme()
  const prefs = useSpacePrefs()
  const accentOverride = $accentOverride ? useValue($accentOverride) : null

  const active = isSpaceThemeName(theme?.name) || isSpaceThemeName(themeName)
  const suffixAccent = extractThemeAccentSuffix(themeName) || extractThemeAccentSuffix(theme?.name)
  const effectiveAccent = accentOverride || suffixAccent || prefs.accent

  return {
    active,
    effectiveAccent,
    resolvedMode: resolvedMode === 'light' ? 'light' : 'dark',
    setTheme,
    setMode
  }
}

function selectSpaceAccent(hex: string): void {
  haptic?.('tap')
  updatePrefs({ accent: hex })
  if (typeof setAccentOverride === 'function') {
    setAccentOverride(null)
  }
  window.setTimeout(() => {
    if (isSpaceThemeName(document.documentElement.dataset.hermesTheme)) {
      requestTheme(THEME_NAME)
    }
  }, 24)
}

function RangeRow({
  label,
  value,
  min,
  max,
  step,
  display,
  disabled,
  onChange
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  display: string
  disabled?: boolean
  onChange: (next: number) => void
}) {
  return (
    <label
      data-space-ui=""
      style={{
        display: 'grid',
        gridTemplateColumns: '76px 1fr 48px',
        alignItems: 'center',
        gap: 10,
        fontSize: '0.8125rem',
        color: disabled ? 'var(--ui-text-tertiary)' : 'var(--ui-text-secondary)'
      }}
    >
      <span>{label}</span>
      <input
        aria-label={label}
        disabled={disabled}
        max={max}
        min={min}
        onChange={e => onChange(Number(e.target.value))}
        step={step}
        style={{
          width: '100%',
          accentColor: 'var(--ui-accent)',
          cursor: disabled ? 'default' : 'pointer',
          opacity: disabled ? 0.45 : 1
        }}
        type="range"
        value={value}
      />
      <output
        style={{
          textAlign: 'right',
          fontVariantNumeric: 'tabular-nums',
          fontSize: '0.75rem',
          color: 'var(--ui-text-tertiary)'
        }}
      >
        {display}
      </output>
    </label>
  )
}

function SpaceControls({ showExtended }: { showExtended: boolean }) {
  const prefs = useSpacePrefs()
  const moon = useLiveMoon()
  const ambience = resolveAmbience(prefs)

  return (
    <div data-space-ui="" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Accent swatches */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <span style={{ fontSize: '0.8125rem', color: 'var(--ui-text-secondary)', flexShrink: 0 }}>Accent</span>
          <span
            style={{
              fontSize: '0.75rem',
              color: 'var(--ui-text-tertiary)',
              fontVariantNumeric: 'tabular-nums'
            }}
          >
            {SPACE_ACCENTS.find(([, hex]) => hex.toLowerCase() === prefs.accent.toLowerCase())?.[0] ?? prefs.accent}
          </span>
        </div>
        <div
          aria-label="Space accent"
          role="radiogroup"
          style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}
        >
          {SPACE_ACCENTS.map(([name, hex]) => {
            const selected = prefs.accent.toLowerCase() === hex.toLowerCase()
            const isQuicksilver = hex.toLowerCase() === QUICKSILVER_HEX
            const fill = isQuicksilver
              ? 'radial-gradient(circle at 32% 28%, #ffffff 0%, #dce6f7 56%, #9cb2d8 100%)'
              : hex
            const shadow = selected
              ? isQuicksilver
                ? '0 0 14px rgba(232, 240, 255, 0.92)'
                : `0 0 12px ${hex}`
              : isQuicksilver
                ? '0 0 8px rgba(220, 230, 247, 0.48)'
                : 'none'
            return (
              <button
                aria-checked={selected}
                aria-label={name}
                key={hex}
                onClick={() => selectSpaceAccent(hex)}
                role="radio"
                style={{
                  width: 22,
                  height: 22,
                  flexShrink: 0,
                  borderRadius: '999px',
                  background: fill,
                  border: selected ? '2px solid var(--ui-text-primary)' : '1px solid var(--ui-stroke-secondary)',
                  boxShadow: shadow,
                  cursor: 'pointer',
                  padding: 0,
                  transition: 'transform 140ms ease, box-shadow 140ms ease',
                  transform: selected ? 'scale(1.1)' : 'scale(1)'
                }}
                title={`${name} (${hex})`}
                type="button"
              />
            )
          })}
        </div>
      </div>

      {/* Field sliders */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <RangeRow
          display={`${prefs.stars.toFixed(1)}×`}
          label="Stars"
          max={FIELD_RANGE.stars[1]}
          min={FIELD_RANGE.stars[0]}
          onChange={stars => updatePrefs({ stars })}
          step={0.1}
          value={prefs.stars}
        />
        <RangeRow
          display={prefs.drift === 0 ? 'Still' : `${prefs.drift.toFixed(1)}×`}
          label="Drift"
          max={FIELD_RANGE.drift[1]}
          min={FIELD_RANGE.drift[0]}
          onChange={drift => updatePrefs({ drift })}
          step={0.1}
          value={prefs.drift}
        />
        <RangeRow
          disabled={!prefs.ambienceOverride}
          display={`${Math.round(ambience * 100)}%`}
          label="Ambience"
          max={FIELD_RANGE.ambience[1]}
          min={FIELD_RANGE.ambience[0]}
          onChange={next => updatePrefs({ ambience: next })}
          step={0.01}
          value={ambience}
        />
      </div>

      {/* Moon ambience toggle */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span style={{ fontSize: '0.8125rem', color: 'var(--ui-text-secondary)' }}>Manual ambience</span>
          <span style={{ fontSize: '0.75rem', color: 'var(--ui-text-tertiary)' }}>
            {prefs.ambienceOverride ? 'Custom sky glow' : `Following ${moon.name.toLowerCase()} (${moon.pct}% lit)`}
          </span>
        </div>
        <Switch
          aria-label="Manually override moon ambience"
          checked={prefs.ambienceOverride}
          onCheckedChange={checked =>
            updatePrefs(
              checked
                ? { ambienceOverride: true, ambience: moon.pct / 100 }
                : { ambienceOverride: false }
            )
          }
        />
      </div>

      {/* Glass depth */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <span style={{ fontSize: '0.8125rem', color: 'var(--ui-text-secondary)' }}>Glass</span>
        <div style={{ display: 'flex', gap: 6 }}>
          {GLASS_LEVELS.map(([id, label]) => (
            <Button
              key={id}
              onClick={() => {
                haptic?.('tap')
                updatePrefs({ glass: id as GlassDepth })
              }}
              size="sm"
              variant={prefs.glass === id ? 'default' : 'secondary'}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>

      {showExtended ? (
        <>
          <div
            style={{
              height: 1,
              background: 'var(--ui-stroke-secondary)',
              opacity: 0.5,
              margin: '2px 0'
            }}
          />

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <span style={{ fontSize: '0.8125rem', color: 'var(--ui-text-secondary)' }}>Dive on message send</span>
            <Switch
              aria-label="Dive on message send"
              checked={prefs.warpOnActivity}
              onCheckedChange={warpOnActivity => updatePrefs({ warpOnActivity })}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <span style={{ fontSize: '0.8125rem', color: 'var(--ui-text-secondary)' }}>Aperture on new chat</span>
            <Switch
              aria-label="Play Aperture shutter intro on new chat"
              checked={prefs.introOnActivate}
              onCheckedChange={introOnActivate => updatePrefs({ introOnActivate })}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <span style={{ fontSize: '0.8125rem', color: 'var(--ui-text-secondary)' }}>Statusbar moon pill</span>
            <Switch
              aria-label="Show lunar ambience readout in statusbar"
              checked={prefs.statusbarMoon}
              onCheckedChange={statusbarMoon => updatePrefs({ statusbarMoon })}
            />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, paddingTop: 4 }}>
            <Button
              onClick={() => {
                haptic?.('tap')
                spaceBackdrop.dive()
              }}
              size="sm"
              variant="secondary"
            >
              Dive
            </Button>
            <Button
              onClick={() => {
                haptic?.('tap')
                spaceBackdrop.resetZoom()
              }}
              size="sm"
              variant="secondary"
            >
              Reset zoom
            </Button>
            <Button
              onClick={() => {
                haptic?.('tap')
                spaceBackdrop.playIntro()
              }}
              size="sm"
              variant="secondary"
            >
              Replay intro
            </Button>
            <Button
              onClick={() => {
                haptic?.('tap')
                resetPrefs()
                if (typeof setAccentOverride === 'function') setAccentOverride(null)
              }}
              size="sm"
              variant="ghost"
            >
              Reset defaults
            </Button>
          </div>
        </>
      ) : null}
    </div>
  )
}

/**
 * Compact card rendered in Settings -> Appearance (`APPEARANCE_AREAS.extra`).
 * Stays one quiet row while another theme is selected; expands into Space's field controls when active.
 */
export function SpaceAppearanceCard() {
  const { active, resolvedMode, setTheme, setMode } = useActiveSpaceState()
  const moon = useLiveMoon()

  return (
    <div
      data-space-ui=""
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        padding: '12px 0'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--ui-text-primary)' }}>
            Mercury
          </span>
          <Badge variant="secondary">
            {moon.name} · {moon.pct}%
          </Badge>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {active && resolvedMode === 'light' ? (
            <Button
              onClick={() => {
                haptic?.('tap')
                setMode('dark')
              }}
              size="sm"
              variant="secondary"
            >
              Dark mode
            </Button>
          ) : null}
          {active ? (
            <Button
              onClick={() => {
                haptic?.('tap')
                spaceBackdrop.dive()
              }}
              size="sm"
              variant="secondary"
            >
              Dive
            </Button>
          ) : (
            <Button
              onClick={() => {
                haptic?.('tap')
                setTheme(THEME_NAME)
              }}
              size="sm"
              variant="secondary"
            >
              Apply
            </Button>
          )}
        </div>
      </div>

      {active ? <SpaceControls showExtended={false} /> : null}
    </div>
  )
}

/**
 * Full plugin settings page rendered under Settings -> Plugins -> Mercury Space.
 */
export function SpaceSettingsPage() {
  const { active, resolvedMode, setTheme, setMode } = useActiveSpaceState()
  const moon = useLiveMoon()

  return (
    <div
      data-space-ui=""
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 18,
        maxWidth: 560,
        padding: '8px 4px'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontWeight: 600, fontSize: '1rem', color: 'var(--ui-text-primary)' }}>
              Mercury
            </span>
            <Badge variant={active ? 'default' : 'secondary'}>{active ? 'Active' : 'Inactive'}</Badge>
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--ui-text-tertiary)' }}>
            {moon.name} · {moon.pct}% illuminated
          </span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {resolvedMode === 'light' ? (
            <Button
              onClick={() => {
                haptic?.('tap')
                setMode('dark')
              }}
              size="sm"
              variant="secondary"
            >
              Switch to Dark
            </Button>
          ) : null}
          {!active ? (
            <Button
              onClick={() => {
                haptic?.('tap')
                setTheme(THEME_NAME)
              }}
              size="sm"
              variant="default"
            >
              Apply theme
            </Button>
          ) : null}
        </div>
      </div>

      <SpaceControls showExtended />

      <div
        style={{
          fontSize: '0.75rem',
          color: 'var(--ui-text-tertiary)',
          lineHeight: 1.5,
          paddingTop: 4
        }}
      >
        Drag open sky to orbit · Scroll open sky to zoom deep field · Click for ripple · Double-click to reset · Hold Alt to orbit or zoom anywhere
      </div>
    </div>
  )
}

/**
 * Quiet breathing lunar readout in `STATUSBAR_AREAS.right` while Mercury is active.
 */
export function SpaceStatusbarPill() {
  const prefs = useSpacePrefs()
  const moon = useLiveMoon()
  const { active } = useActiveSpaceState()

  if (!active || !prefs.statusbarMoon) return null

  const pctLabel = prefs.ambienceOverride
    ? `${Math.round(prefs.ambience * 100)}% sky`
    : `${moon.name} · ${moon.pct}% lit`

  return (
    <button
      onClick={() => {
        haptic?.('tap')
        host?.navigate?.('/settings')
      }}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        background: 'transparent',
        border: 0,
        padding: '0 6px',
        height: '100%',
        color: 'var(--ui-text-secondary)',
        fontFamily: 'inherit',
        fontSize: '0.6875rem',
        fontWeight: 300,
        cursor: 'pointer'
      }}
      title="Mercury lunar ambience — click to open Settings"
      type="button"
    >
      <span
        aria-hidden="true"
        style={{
          width: 5,
          height: 5,
          borderRadius: '50%',
          background: 'var(--sp-accent, #0000f2)',
          boxShadow: '0 0 8px var(--sp-accent, #0000f2)',
          animation: 'mercury-sp-breathe 3s ease-in-out infinite',
          flexShrink: 0
        }}
      />
      <span>Mercury · {pctLabel}</span>
    </button>
  )
}
