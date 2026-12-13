/**
 * The side nav's own CHATS section: the chats outside any project get a header beneath the
 * projects, and clicking it folds the list away. Pure DOM + CSS, no SDK import.
 *
 * The header is the list's own `::before`, so a click on it lands on the list element itself;
 * `isChatsHeaderHit` tells it apart from a click on a row.
 */

/** Desktop's chats outside any project (it follows the projects block in `.portal-agent-sessions`). */
export const LOOSE_CHATS = '.portal-agent-projects + .portal-session-list'

export const CHATS_ATTR = 'data-space-chats'
export const CHATS_COUNT_ATTR = 'data-space-count'

/** Pure: is a click at `offsetY` (from the list's top edge) on the header strip of `headerHeight` px? */
export function isChatsHeaderHit(offsetY: number, headerHeight: number): boolean {
  return offsetY >= 0 && offsetY <= Math.max(headerHeight, 12)
}

/** A click on the CHATS header (not on a chat row). */
export function onChatsHeader(event: Event): boolean {
  if (typeof document === 'undefined') return false
  if (!(event instanceof MouseEvent) || !(event.target instanceof HTMLElement) || !event.target.matches(LOOSE_CHATS)) {
    return false
  }
  const list = event.target
  const head = getComputedStyle(list, '::before')
  const height =
    (parseFloat(head.height) || 0) +
    (parseFloat(head.marginBottom) || 0) +
    (parseFloat(getComputedStyle(list).paddingTop) || 0)
  return isChatsHeaderHit(event.clientY - list.getBoundingClientRect().top, height)
}

/** Paint the fold state on the root and the chat count on the list (the folded header shows it). */
export function paintChats(folded: boolean | null): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  if (folded === null) {
    root.removeAttribute(CHATS_ATTR)
    for (const el of document.querySelectorAll(`[${CHATS_COUNT_ATTR}]`)) el.removeAttribute(CHATS_COUNT_ATTR)
    return
  }
  const state = folded ? 'folded' : 'open'
  if (root.getAttribute(CHATS_ATTR) !== state) root.setAttribute(CHATS_ATTR, state)
  for (const list of document.querySelectorAll<HTMLElement>(LOOSE_CHATS)) {
    const n = String(list.querySelectorAll('[data-slot=row-button]').length)
    if (list.getAttribute(CHATS_COUNT_ATTR) !== n) list.setAttribute(CHATS_COUNT_ATTR, n)
  }
}

/** Theme CSS for the section header and its folded state, gated on the Space root attribute. */
export function chatsCss(rootAttr: string): string {
  const R = `:root[${rootAttr}][data-shell='portal']`
  const LIST = `.portal-agent-projects + .portal-session-list:has([data-slot=row-button])`
  return `
/* CHATS section: its own collapsible header beneath the projects (toggled in chats.ts). */
${R} ${LIST} { margin-top: 12px; }
${R} ${LIST}::before {
  content: '▾\\2002 Chats'; display: flex; align-items: center; gap: 8px; margin: 0 0 4px 10px; padding: 6px 0;
  font-size: 0.6875rem; font-weight: 500; letter-spacing: 0.22em; text-transform: uppercase;
  color: color-mix(in srgb, currentColor 52%, transparent);
  background: linear-gradient(90deg, color-mix(in srgb, var(--sp-accent, #0000f2) 55%, transparent), transparent) right center / calc(100% - 7em) 1px no-repeat;
  cursor: pointer; user-select: none; transition: color 0.15s ease;
}
${R} ${LIST}:hover::before { color: color-mix(in srgb, currentColor 82%, transparent); }
${R}[${CHATS_ATTR}='folded'] ${LIST}::before {
  content: '▸\\2002 Chats\\2002 \\00B7\\2002 ' attr(${CHATS_COUNT_ATTR}); background-size: calc(100% - 10em) 1px;
}
${R}[${CHATS_ATTR}='folded'] ${LIST} > * { display: none !important; }
`
}
