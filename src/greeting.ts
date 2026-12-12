/**
 * Space's new-chat greeting (Mercury `shell/theme/space/SpaceGreeting.tsx`): one Hermetic principle
 * rises over the field above the centred command bar.
 *
 * Desktop only prints its own landing greeting for newcomers (`$landingMoment`,
 * `store/starter-ideas.ts`), so the plugin draws the principle itself on every landing:
 * `[data-chat-landing='true'] [data-slot='composer-dock']::before`, fed by the `--sp-principle`
 * custom property the plugin sets on <html>. It is paint, not text: not selectable, not read aloud.
 */

/** The seven Hermetic principles (Mercury ChatView.dc.html). */
export const HERMETIC = [
  'Everything is mind; the Universe is mental.',
  'As above, so below; as below, so above.',
  'Nothing rests; everything moves; everything vibrates.',
  'Everything is dual; everything has poles.',
  'Everything flows, out and in; everything has its tides.',
  'Every cause has its effect; every effect has its cause.',
  'Gender is in everything.'
] as const

export const PRINCIPLE_VAR = '--sp-principle'

/** A random principle other than `current`, so each new chat shows a fresh one. */
export function nextPrinciple(current?: string | null, random: () => number = Math.random): string {
  const pool = HERMETIC.filter(text => text !== current)
  return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))]!
}

/** A principle as a CSS string value usable in `content: var(--sp-principle)`. */
export function principleCssValue(text: string): string {
  return `"${text.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, ' ')}"`
}
