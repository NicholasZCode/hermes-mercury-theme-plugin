import { moonAmbience } from './sky'

export type GlassDepth = 'clear' | 'balanced' | 'deep'

export interface SpacePrefs {
  /** Signature Space accent hex (used when Desktop has no global accent override). */
  accent: string
  /** Star density multiplier (0.3 .. 2.2, default 1.0 -> 3,200 sky-sphere stars + deep field). */
  stars: number
  /** Sky drift and meteor pace (0 .. 3.0, default 1.0; 0 holds sky rotation still). */
  drift: number
  /** Manual sky ambience (0 = pitch black night .. 1 = indigo airglow & bright nebulae). */
  ambience: number
  /** False = follow real-time lunar illumination; true = use manual `ambience`. */
  ambienceOverride: boolean
  /** Smoked-glass readability veil thickness behind UI surfaces. */
  glass: GlassDepth
  /** Trigger starfield dive on prompt send. */
  warpOnActivity: boolean
  /** Play the Aperture shutter intro whenever opening a New Chat. */
  introOnActivate: boolean
  /** Show the breathing lunar ambience readout pill in the statusbar while Space is active. */
  statusbarMoon: boolean
  /** The side nav's CHATS section (chats outside any project) folded away. */
  chatsFolded: boolean
}

export const NOUS_BLUE_HEX = '#0000f2'
export const QUICKSILVER_HEX = '#dce6f7'

/**
 * 22 cosmic accents ordered chromatically so like colors sit adjacent
 * (Blues/Cyans -> Greens/Limes -> Yellows/Golds -> Oranges/Reds -> Pinks/Purples -> Quicksilver).
 * Nous Blue (#0000f2) is first and serves as the default.
 */
export const SPACE_ACCENTS: ReadonlyArray<readonly [name: string, hex: string]> = [
  ['Nous Blue', NOUS_BLUE_HEX],
  ['Cobalt Star', '#2979ff'],
  ['Sky', '#8fd3ff'],
  ['Electric Cyan', '#00e5ff'],
  ['Mint', '#9effd8'],
  ['Neon Green', '#39ff14'],
  ['Acid Lime', '#b7ff00'],
  ['Neon Yellow', '#f5ff00'],
  ['Golden Yellow', '#ffd447'],
  ['Solar Yellow', '#f0cf29'],
  ['Amber', '#ffd29a'],
  ['Burnished Gold', '#c68b12'],
  ['Antiqued Gold', '#a6740e'],
  ['Solar Flare', '#ff5e00'],
  ['Supernova Coral', '#ff6b6b'],
  ['Crimson Pulse', '#ff1744'],
  ['Scarlet Red', '#d61118'],
  ['Rose Quartz', '#ff85c0'],
  ['Nebula Magenta', '#ff2bd6'],
  ['Violet', '#b9a6ff'],
  ['Ultraviolet', '#7b2fff'],
  ['Quicksilver', QUICKSILVER_HEX]
] as const

export const GLASS_LEVELS: ReadonlyArray<readonly [id: GlassDepth, label: string]> = [
  ['clear', 'Clear'],
  ['balanced', 'Balanced'],
  ['deep', 'Deep']
] as const

export const FIELD_RANGE = {
  stars: [0.3, 2.2] as const,
  drift: [0, 3] as const,
  ambience: [0, 1] as const
}

export const DEFAULT_PREFS: SpacePrefs = {
  accent: SPACE_ACCENTS[0][1],
  stars: 1,
  drift: 1,
  ambience: 0.5,
  ambienceOverride: false,
  glass: 'balanced',
  warpOnActivity: true,
  introOnActivate: true,
  statusbarMoon: true,
  chatsFolded: false
}

const STORAGE_KEY = 'prefs.v1'

export interface StorageLike {
  get<T = unknown>(key: string, fallback?: T): T
  set(key: string, value: unknown): void
}

const clamp = (value: unknown, [min, max]: readonly [number, number], fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(min, Math.round(value * 100) / 100))
    : fallback

const isHexColor = (value: unknown): value is string =>
  typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value)

const isGlassDepth = (value: unknown): value is GlassDepth =>
  value === 'clear' || value === 'balanced' || value === 'deep'

/** Validate and normalize an untrusted preference record. */
export function sanitizePrefs(raw: unknown): SpacePrefs {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_PREFS }
  }
  const v = raw as Partial<Record<keyof SpacePrefs, unknown>>
  const rawAccent = isHexColor(v.accent) ? v.accent.toLowerCase() : DEFAULT_PREFS.accent
  const accent = rawAccent === '#4a84fe' ? NOUS_BLUE_HEX : rawAccent
  return {
    accent,
    stars: clamp(v.stars, FIELD_RANGE.stars, DEFAULT_PREFS.stars),
    drift: clamp(v.drift, FIELD_RANGE.drift, DEFAULT_PREFS.drift),
    ambience: clamp(v.ambience, FIELD_RANGE.ambience, DEFAULT_PREFS.ambience),
    ambienceOverride: v.ambienceOverride === true,
    glass: isGlassDepth(v.glass) ? v.glass : DEFAULT_PREFS.glass,
    warpOnActivity: typeof v.warpOnActivity === 'boolean' ? v.warpOnActivity : DEFAULT_PREFS.warpOnActivity,
    introOnActivate: typeof v.introOnActivate === 'boolean' ? v.introOnActivate : DEFAULT_PREFS.introOnActivate,
    statusbarMoon: typeof v.statusbarMoon === 'boolean' ? v.statusbarMoon : DEFAULT_PREFS.statusbarMoon,
    chatsFolded: typeof v.chatsFolded === 'boolean' ? v.chatsFolded : DEFAULT_PREFS.chatsFolded
  }
}

let currentPrefs: SpacePrefs = { ...DEFAULT_PREFS }
let boundStorage: StorageLike | null = null
const listeners = new Set<() => void>()

function emit(): void {
  for (const listener of listeners) {
    listener()
  }
}

export function bindPrefsStorage(storage: StorageLike): void {
  boundStorage = storage
  try {
    const stored = storage.get<unknown>(STORAGE_KEY, null)
    currentPrefs = sanitizePrefs(stored)
  } catch {
    currentPrefs = { ...DEFAULT_PREFS }
  }
  emit()
}

export function getPrefs(): SpacePrefs {
  return currentPrefs
}

export function updatePrefs(patch: Partial<SpacePrefs>): SpacePrefs {
  currentPrefs = sanitizePrefs({ ...currentPrefs, ...patch })
  if (boundStorage) {
    try {
      boundStorage.set(STORAGE_KEY, currentPrefs)
    } catch {
      // Storage unavailable; keep in-memory prefs active.
    }
  }
  emit()
  return currentPrefs
}

export function resetPrefs(): SpacePrefs {
  return updatePrefs({ ...DEFAULT_PREFS })
}

export function subscribePrefs(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Resolve the effective 0..1 ambience value right now (manual override or tonight's moon). */
export function resolveAmbience(prefs: SpacePrefs, nowMs = Date.now()): number {
  return prefs.ambienceOverride ? prefs.ambience : moonAmbience(nowMs)
}
