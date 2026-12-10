/**
 * Lunar phase and sky ambience calculations ported from Mercury's Space theme.
 * Computed locally from astronomical synodic period — zero network calls.
 */

const SYNODIC_DAYS = 29.530588853
const NEW_MOON_EPOCH_UTC = Date.UTC(2000, 0, 6, 18, 14)

const PHASES: ReadonlyArray<readonly [limitDays: number, name: string]> = [
  [1.84, 'New moon'],
  [5.53, 'Waxing crescent'],
  [9.22, 'First quarter'],
  [12.91, 'Waxing gibbous'],
  [16.61, 'Full moon'],
  [20.3, 'Waning gibbous'],
  [23.99, 'Last quarter'],
  [27.68, 'Waning crescent'],
  [99, 'New moon']
]

export interface MoonInfo {
  /** Phase label (e.g. "Waxing gibbous"). */
  name: string
  /** Illuminated percentage 0..100. */
  pct: number
  /** Lunar age in days within the current synodic cycle. */
  ageDays: number
}

/** Moon phase name and illuminated percentage at UTC timestamp `ms`. */
export function moonPhase(ms: number): MoonInfo {
  const ageDays = ((((ms - NEW_MOON_EPOCH_UTC) / 86_400_000) % SYNODIC_DAYS) + SYNODIC_DAYS) % SYNODIC_DAYS
  const pct = Math.round(((1 - Math.cos((2 * Math.PI * ageDays) / SYNODIC_DAYS)) / 2) * 100)
  const match = PHASES.find(([limit]) => ageDays < limit)
  return {
    name: match ? match[1] : 'New moon',
    pct,
    ageDays
  }
}

/** Illuminated fraction 0..1: 0 at new moon (deepest night sky), 1 at full moon (richest cosmic glow). */
export function moonAmbience(ms: number): number {
  return moonPhase(ms).pct / 100
}
