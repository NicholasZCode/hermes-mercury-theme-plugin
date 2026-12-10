/**
 * The Mercury Space Starfield: a 3D sky sphere of stars and galactic-band nebulae,
 * a 42-octave procedural fractal deep field that blooms up to 1,000,000,000x zoom,
 * pointer ripples, hover constellations, and shooting stars.
 *
 * Adapted for Hermes Desktop:
 * - Renders in a fixed background layer (`z-index: -1`) behind the transparent shell.
 * - Uses semantic DOM + scroll-physics hit-testing (zero internal Desktop selectors) so
 *   dragging, double-clicking, clicking, and wheel-zooming work on open canvas space
 *   (or anywhere with Alt held) without ever hijacking text selection, chat scrolling,
 *   or interactive controls.
 * - Routes animation frames through Hermes Desktop's budgeted loop (`createBudgetedLoop`)
 *   and tracks all listeners for clean hot-reload/unload disposal.
 */

export interface FieldOptions {
  density: number
  speed: number
  accent: string
  ambience?: number
  nebula: boolean
  compact: boolean
  still: boolean
}

export interface AmbienceLook {
  sky: [string, string, string]
  nebula: number
  nebulaSize: number
  halo: number
  airglow: number
  starLift: number
}

export interface LoopHandle {
  dispose: () => void
  wake?: () => void
}

export type LoopStarter = (draw: (now: number) => void, fps: number) => LoopHandle

export type ListenerRegistrar = (
  target: EventTarget,
  type: string,
  listener: EventListener,
  options?: AddEventListenerOptions | boolean
) => () => void

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t

export function hexRgb(hex: string): [number, number, number] {
  let h = String(hex || '#0000f2').replace('#', '')
  if (h.length === 3) {
    h = h
      .split('')
      .map(c => c + c)
      .join('')
  }
  const n = Number.parseInt(h.slice(0, 6), 16)
  const v = Number.isFinite(n) ? n : 0x0000f2
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255]
}

function mixHex(a: string, b: string, t: number): string {
  const A = hexRgb(a)
  const B = hexRgb(b)
  return (
    '#' +
    A.map((v, i) => Math.round(lerp(v, B[i]!, t)).toString(16).padStart(2, '0')).join('')
  )
}

/**
 * Ambience 0 is pitch night (black sky, pinpoint stars, minimal haze),
 * 0.5 is the signature balanced Space sky, and 1 lifts the sky to deep indigo
 * with rich nebulae, broader star halos, and soft accent/violet airglow.
 */
export function ambienceLook(ambience = 0.5): AmbienceLook {
  const a = Math.min(1, Math.max(0, Number.isFinite(ambience) ? ambience : 0.5))
  const dark = a < 0.5
  const t = dark ? a / 0.5 : (a - 0.5) / 0.5
  const pick = (night: number, mid: number, light: number) =>
    dark ? lerp(night, mid, t) : lerp(mid, light, t)
  const col = (night: string, mid: string, light: string) =>
    dark ? mixHex(night, mid, t) : mixHex(mid, light, t)
  return {
    sky: [
      col('#000000', '#070b1c', '#161e46'),
      col('#000000', '#03050e', '#0b112b'),
      col('#000000', '#010207', '#060918')
    ],
    nebula: pick(0.05, 1, 2.5),
    nebulaSize: pick(0.85, 1, 1.25),
    halo: pick(0.15, 1, 1.9),
    airglow: dark ? 0 : t * t * 0.16,
    starLift: pick(1.08, 1, 0.92)
  }
}

/** Stars on the sky sphere: 3,200 at density 1.0, capped at 7,000, halved on compact viewports. */
export function starCount(density: number, compact: boolean): number {
  const n = Math.round(Math.min(7000, Math.max(400, 3200 * density)))
  return compact ? Math.round(n / 2) : n
}

const INTERACTIVE_SELECTOR = [
  'button',
  'a[href]',
  'input',
  'textarea',
  'select',
  'label',
  'summary',
  'details',
  '[role="button"]',
  '[role="link"]',
  '[role="menuitem"]',
  '[role="menuitemcheckbox"]',
  '[role="menuitemradio"]',
  '[role="option"]',
  '[role="tab"]',
  '[role="slider"]',
  '[role="switch"]',
  '[role="checkbox"]',
  '[role="radio"]',
  '[role="textbox"]',
  '[role="combobox"]',
  '[role="searchbox"]',
  '[role="dialog"]',
  '[role="alertdialog"]',
  '[role="menu"]',
  '[role="listbox"]',
  '[contenteditable="true"]',
  '[contenteditable=""]',
  '[draggable="true"]',
  '[data-glass-opaque]',
  '[data-space-ui]'
].join(',')

const PROSE_SELECTOR = [
  'p',
  'pre',
  'code',
  'kbd',
  'samp',
  'blockquote',
  'li',
  'td',
  'th',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6'
].join(',')

const EDITABLE_SELECTOR = 'input, textarea, select, [contenteditable="true"], [contenteditable=""]'

function hasDirectText(el: Element): boolean {
  for (let node = el.firstChild; node; node = node.nextSibling) {
    if (node.nodeType === 3 && node.nodeValue && node.nodeValue.trim().length > 0) {
      return true
    }
  }
  return false
}

/**
 * True when an event target sits on open field space rather than an interactive UI control
 * or selectable prose. Holding Alt overrides prose/container checks (except inside text inputs)
 * so the user can orbit or zoom the sky from anywhere in the window.
 */
export function isFieldSurface(
  target: EventTarget | null,
  canvas: HTMLCanvasElement | null,
  altKey = false
): boolean {
  if (!target) return false
  if (canvas && target === canvas) return true
  if (!(target instanceof Element)) return false
  if (altKey) {
    return !target.closest(EDITABLE_SELECTOR)
  }
  if (target.hasAttribute('data-space-field')) return true
  if (target.closest(INTERACTIVE_SELECTOR)) return false
  if (hasDirectText(target) || target.closest(PROSE_SELECTOR)) return false
  return true
}

/**
 * True when an ancestor between `target` and `document.body` can actually scroll in the
 * direction of `deltaY` / `deltaX`. Prevents wheel-zoom from hijacking scrollable panes.
 */
export function hasScrollableAncestor(
  target: EventTarget | null,
  deltaX: number,
  deltaY: number
): boolean {
  if (!(target instanceof Element) || typeof window === 'undefined') return false
  let el: Element | null = target
  while (el && el !== document.body && el !== document.documentElement) {
    if (el instanceof HTMLElement) {
      const style = window.getComputedStyle(el)
      const oy = style.overflowY
      if ((oy === 'auto' || oy === 'scroll' || oy === 'overlay') && el.scrollHeight > el.clientHeight + 2) {
        if (deltaY < 0 && el.scrollTop > 0) return true
        if (deltaY > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true
        // Even at scroll boundary inside a real scrollable transcript, don't abruptly zoom on overscroll.
        return true
      }
      const ox = style.overflowX
      if (
        Math.abs(deltaX) > Math.abs(deltaY) &&
        (ox === 'auto' || ox === 'scroll' || ox === 'overlay') &&
        el.scrollWidth > el.clientWidth + 2
      ) {
        return true
      }
    }
    el = el.parentElement
  }
  return false
}

type Vec = [number, number, number]
type SpriteKey = 'w' | 'v' | 'p' | 'acc'
type Sprites = Record<SpriteKey | 'star', HTMLCanvasElement>

interface Star {
  x: number
  y: number
  z: number
  mag: number
  r: number
  a: number
  tw: number
  ts: number
  c: string
}

interface Blob {
  d: Vec
  R: number
  a: number
  k: SpriteKey
}

interface Wave {
  x: number
  y: number
  r: number
  life: number
  s: number
}

interface Meteor {
  x: number
  y: number
  ang: number
  v: number
  life: number
}

// Deterministic hashing safe for 42-octave cube-face cell indices.
function mx(h: number, v: number): number {
  h ^= Math.imul(v | 0, 0xcc9e2d51)
  h = (h << 13) | (h >>> 19)
  h = (Math.imul(h, 5) + 0xe6546b64) | 0
  h ^= h >>> 16
  h = Math.imul(h, 0x85ebca6b)
  h ^= h >>> 13
  h = Math.imul(h, 0xc2b2ae35)
  h ^= h >>> 16
  return h
}

function hash(f: number, L: number, i: number, j: number): number {
  let h = Math.imul(f + 1, 0x27d4eb2d) ^ Math.imul(L + 7, 0x165667b1)
  h = mx(h, i % 4294967296)
  h = mx(h, Math.floor(i / 4294967296))
  h = mx(h, j % 4294967296)
  h = mx(h, Math.floor(j / 4294967296))
  return h >>> 0
}

function rnd(seed: number, k: number): number {
  return (mx(seed, k * 0x9e3779b1) >>> 0) / 4294967296
}

function vnoise(f: number, k: number, x: number, y: number): number {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  let fx = x - xi
  let fy = y - yi
  fx = fx * fx * (3 - 2 * fx)
  fy = fy * fy * (3 - 2 * fy)
  const K = 1000 + k
  const a = hash(f, K, xi, yi) / 4294967296
  const b = hash(f, K, xi + 1, yi) / 4294967296
  const c = hash(f, K, xi, yi + 1) / 4294967296
  const d = hash(f, K, xi + 1, yi + 1) / 4294967296
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy
}

function norm(x: number, y: number, z: number): Vec {
  const l = Math.hypot(x, y, z) || 1
  return [x / l, y / l, z / l]
}

function gauss(): number {
  let u = 0
  let v = 0
  while (!u) u = Math.random()
  while (!v) v = Math.random()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283185 * v)
}

function defaultLoopStarter(draw: (now: number) => void, fps: number): LoopHandle {
  const interval = 1000 / Math.max(1, fps)
  let raf = 0
  let last = -Infinity
  let dead = false
  const tick = (now: number) => {
    raf = 0
    if (dead) return
    if (!document.hidden && now - last >= interval) {
      draw(now)
      last = now
    }
    raf = window.requestAnimationFrame(tick)
  }
  const onVis = () => {
    if (!dead && !document.hidden && !raf) {
      raf = window.requestAnimationFrame(tick)
    }
  }
  document.addEventListener('visibilitychange', onVis)
  raf = window.requestAnimationFrame(tick)
  return {
    dispose() {
      dead = true
      window.cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange', onVis)
    }
  }
}

const defaultAddListener: ListenerRegistrar = (target, type, listener, options) => {
  target.addEventListener(type, listener, options)
  return () => target.removeEventListener(type, listener, options)
}

export class Starfield {
  private readonly g: CanvasRenderingContext2D
  private o: FieldOptions
  private readonly ZMIN = Math.log(0.35)
  private readonly ZMAX = Math.log(1e9)
  private yaw = 0.7
  private pitch = 0.12
  private vyaw = 0
  private vpitch = 0
  private z = 0
  private zt = 0
  private anchor: { x: number; y: number; t: number } | null = null
  private waves: Wave[] = []
  private meteors: Meteor[] = []
  private warp = 0
  private cruising = false
  private ptrs = new Map<number, { x: number; y: number }>()
  private pinch: { d: number; x: number; y: number } | null = null
  private dragging = false
  private lastMove = 0
  private hover = { x: -9999, y: -9999, inside: false }
  private last = performance.now()
  private nextMeteor = this.last + 3000
  private w = 1
  private h = 1
  private dpr = 1
  private bg: CanvasGradient | null = null
  private look: AmbienceLook
  private glow: CanvasGradient[] = []
  private stars: Star[] = []
  private blobs: Blob[] = []
  private spr!: Sprites
  private bandN: Vec = [0, 1, 0]
  private bandA: Vec = [1, 0, 0]
  private bandB: Vec = [0, 0, 1]
  private loop: LoopHandle | null = null
  private dead = false
  private readonly disposers: Array<() => void> = []
  private readonly ro: ResizeObserver | null
  private readonly startLoop: LoopStarter

  constructor(
    private readonly canvas: HTMLCanvasElement,
    g: CanvasRenderingContext2D,
    options: FieldOptions,
    hooks?: { startLoop?: LoopStarter; addListener?: ListenerRegistrar }
  ) {
    this.g = g
    this.o = { ...options }
    this.startLoop = hooks?.startLoop ?? defaultLoopStarter
    const on = hooks?.addListener ?? defaultAddListener

    this.look = ambienceLook(options.ambience)
    this.seed()
    this.makeSprites()

    this.ro =
      typeof ResizeObserver === 'function'
        ? new ResizeObserver(() => {
            this.resize()
            this.draw(performance.now())
          })
        : null
    this.ro?.observe(canvas)
    this.resize()

    const loc = (e: PointerEvent | WheelEvent | MouseEvent): [number, number] => {
      const r = canvas.getBoundingClientRect()
      return [e.clientX - r.left, e.clientY - r.top]
    }

    const pinchInfo = () => {
      const [a, b] = [...this.ptrs.values()]
      return { d: Math.hypot(a!.x - b!.x, a!.y - b!.y), x: (a!.x + b!.x) / 2, y: (a!.y + b!.y) / 2 }
    }

    const clampZ = (z: number) => Math.max(this.ZMIN, Math.min(this.ZMAX, z))

    const down = (e: Event) => {
      const pe = e as PointerEvent
      if (this.o.still) return
      if (pe.pointerType === 'mouse' && pe.button !== 0) return
      if (!isFieldSurface(pe.target, canvas, pe.altKey)) return
      const [x, y] = loc(pe)
      this.ptrs.set(pe.pointerId, { x, y })
      this.lastMove = performance.now()
      if (this.ptrs.size === 1) {
        this.wave(x, y, 1)
        this.vyaw = 0
        this.vpitch = 0
      }
      if (this.ptrs.size === 2) {
        this.pinch = pinchInfo()
      }
    }

    const move = (e: Event) => {
      const pe = e as PointerEvent
      const [x, y] = loc(pe)
      this.hover.x = x
      this.hover.y = y
      this.hover.inside = isFieldSurface(pe.target, canvas, pe.altKey)
      const p = this.ptrs.get(pe.pointerId)
      if (!p) return
      const dx = x - p.x
      const dy = y - p.y
      p.x = x
      p.y = y
      const now = performance.now()
      if (this.ptrs.size === 1) {
        const F = this.F()
        const dt = Math.max(0.008, (now - this.lastMove) / 1000)
        this.lastMove = now
        const dyaw = -dx / F
        const dpitch = dy / F
        this.yaw += dyaw
        this.pitch = this.clampP(this.pitch + dpitch)
        this.vyaw = this.vyaw * 0.55 + (dyaw / dt) * 0.45
        this.vpitch = this.vpitch * 0.55 + (dpitch / dt) * 0.45
        if (Math.abs(dx) + Math.abs(dy) > 2 && !this.dragging) {
          this.dragging = true
          document.documentElement.dataset.spaceFieldGrab = 'on'
        }
      } else if (this.ptrs.size === 2) {
        const info = pinchInfo()
        if (this.pinch && this.pinch.d > 0 && info.d > 0) {
          this.zt = clampZ(this.zt + Math.log(info.d / this.pinch.d))
          this.anchor = { x: info.x, y: info.y, t: now }
          const F = this.F()
          this.yaw -= (info.x - this.pinch.x) / F
          this.pitch = this.clampP(this.pitch + (info.y - this.pinch.y) / F)
        }
        this.pinch = info
      }
    }

    const up = (e: Event) => {
      const pe = e as PointerEvent
      if (!this.ptrs.has(pe.pointerId)) return
      this.ptrs.delete(pe.pointerId)
      if (this.ptrs.size < 2) this.pinch = null
      if (!this.ptrs.size) {
        if (performance.now() - this.lastMove > 90) {
          this.vyaw = 0
          this.vpitch = 0
        }
        this.dragging = false
        delete document.documentElement.dataset.spaceFieldGrab
      }
    }

    const wheel = (e: Event) => {
      const we = e as WheelEvent
      if (this.o.still) return
      if (!isFieldSurface(we.target, canvas, we.altKey)) return
      if (!we.altKey && hasScrollableAncestor(we.target, we.deltaX, we.deltaY)) return
      we.preventDefault()
      const [x, y] = loc(we)
      const k = we.deltaMode === 1 ? 16 : we.deltaMode === 2 ? 400 : 1
      this.zt = clampZ(this.zt - we.deltaY * k * 0.0016)
      this.anchor = { x, y, t: performance.now() }
    }

    const noSelect = (e: Event) => {
      const me = e as MouseEvent
      if (me.button === 0 && !this.o.still && isFieldSurface(me.target, canvas, me.altKey)) {
        // Only suppress selection when starting on pure empty field space so dragging doesn't flash-select headlines.
        const sel = window.getSelection?.()
        if (!sel || sel.isCollapsed) {
          me.preventDefault()
        }
      }
    }

    const dbl = (e: Event) => {
      const me = e as MouseEvent
      if (!this.o.still && isFieldSurface(me.target, canvas, me.altKey)) {
        this.resetZoom()
      }
    }

    const leave = () => {
      this.hover.inside = false
    }

    const root = document.documentElement
    this.disposers.push(
      on(window, 'pointerdown', down, { passive: true }),
      on(window, 'pointermove', move, { passive: true }),
      on(window, 'pointerup', up),
      on(window, 'pointercancel', up),
      on(window, 'wheel', wheel, { passive: false }),
      on(window, 'dblclick', dbl),
      on(window, 'mousedown', noSelect),
      on(root, 'mouseleave', leave)
    )

    this.syncLoop()
  }

  update(options: FieldOptions): void {
    const prev = this.o
    this.o = { ...options }
    if (prev.density !== options.density || prev.compact !== options.compact) {
      this.seed()
    }
    if (prev.accent !== options.accent) {
      this.makeSprites()
    }
    if (prev.ambience !== options.ambience || prev.accent !== options.accent) {
      this.look = ambienceLook(options.ambience)
      this.backdrop()
    }
    if (prev.still !== options.still || prev.compact !== options.compact) {
      this.syncLoop()
    } else if (options.still) {
      this.draw(performance.now())
    }
  }

  /** Dive forward when a message is sent: brief warp streak burst that smoothly settles back to calm stars. */
  dive(): void {
    if (this.o.still) return
    this.warp = 1
    this.cruising = false
    // Gentle forward step without runaway magnification across long conversations.
    if (this.zt < 1.8) {
      this.zt = Math.min(1.8, this.zt + 0.32)
    }
    this.anchor = null
  }

  /** Hold smooth warp cruise while awaiting an agent response or loading. */
  cruise(on: boolean): void {
    this.cruising = on && !this.o.still
  }

  /** Smoothly return deep-field zoom to 1x sky sphere. */
  resetZoom(): void {
    this.zt = 0
    this.anchor = null
    if (this.o.still) {
      this.z = 0
      this.draw(performance.now())
    }
  }

  destroy(): void {
    if (this.dead) return
    this.dead = true
    this.loop?.dispose()
    this.loop = null
    this.ro?.disconnect()
    for (const dispose of this.disposers.splice(0)) {
      dispose()
    }
    delete document.documentElement.dataset.spaceFieldGrab
  }

  private syncLoop(): void {
    this.loop?.dispose()
    this.loop = null
    if (this.dead) return
    if (this.o.still) {
      this.draw(performance.now())
      return
    }
    this.last = performance.now()
    const fps = this.o.compact ? 30 : 60
    this.loop = this.startLoop(now => this.draw(now), fps)
  }

  private resize(): void {
    const r = this.canvas.getBoundingClientRect()
    const d = Math.min(window.devicePixelRatio || 1, 2)
    this.w = Math.max(1, r.width || window.innerWidth || 1)
    this.h = Math.max(1, r.height || window.innerHeight || 1)
    this.dpr = d
    this.canvas.width = Math.round(this.w * d)
    this.canvas.height = Math.round(this.h * d)
    this.backdrop()
  }

  private backdrop(): void {
    const { w, h, g, look } = this
    const max = Math.max(w, h)
    const bg = g.createRadialGradient(w * 0.5, h * 0.45, 0, w * 0.5, h * 0.45, max * 0.78)
    bg.addColorStop(0, look.sky[0])
    bg.addColorStop(0.55, look.sky[1])
    bg.addColorStop(1, look.sky[2])
    this.bg = bg
    this.glow = []
    if (look.airglow <= 0) return
    const wash = (x: number, y: number, r: number, rgb: string, k: number) => {
      const grd = g.createRadialGradient(x, y, 0, x, y, r)
      grd.addColorStop(0, `rgba(${rgb},${look.airglow * k})`)
      grd.addColorStop(1, `rgba(${rgb},0)`)
      this.glow.push(grd)
    }
    wash(w * 0.3, h * 0.25, max * 0.8, hexRgb(this.o.accent).join(','), 0.55)
    wash(w * 0.78, h * 0.75, max * 0.75, '140,105,255', 0.5)
  }

  private clampP(p: number): number {
    return Math.max(-1.45, Math.min(1.45, p))
  }

  private F(): number {
    return Math.min(this.w || 800, this.h || 600) * 0.55 * Math.exp(this.z || 0)
  }

  private wave(x: number, y: number, s: number): void {
    this.waves.push({ x, y, r: 0, life: 1, s })
    if (this.waves.length > 10) this.waves.shift()
  }

  private bandDir(spread: number): Vec {
    const [nx, ny, nz] = this.bandN
    const [ax, ay, az] = this.bandA
    const [bx, by, bz] = this.bandB
    const ph = Math.random() * 6.283185
    const lat = gauss() * spread
    const cl = Math.cos(lat)
    const sl = Math.sin(lat)
    const cp = Math.cos(ph)
    const sp = Math.sin(ph)
    return [
      ax * cp * cl + bx * sp * cl + nx * sl,
      ay * cp * cl + by * sp * cl + ny * sl,
      az * cp * cl + bz * sp * cl + nz * sl
    ]
  }

  private seed(): void {
    this.bandN = norm(0.32, 0.86, 0.4)
    const [nx, ny, nz] = this.bandN
    this.bandA = norm(ny, -nx, 0.0001)
    const [ax, ay, az] = this.bandA
    this.bandB = [ny * az - nz * ay, nz * ax - nx * az, nx * ay - ny * ax]
    const tints = ['255,255,255', '255,255,255', '214,230,255', '255,238,214', '196,206,255']
    const n = starCount(this.o.density, this.o.compact)
    const stars: Star[] = []
    for (let i = 0; i < n; i++) {
      let d: Vec
      if (Math.random() < 0.42) {
        d = this.bandDir(0.13)
      } else {
        const z = Math.random() * 2 - 1
        const t = Math.random() * 6.283185
        const q = Math.sqrt(1 - z * z)
        d = [q * Math.cos(t), q * Math.sin(t), z]
      }
      const mag = Math.pow(Math.random(), 3)
      const big = Math.random() < 0.015
      stars.push({
        x: d[0],
        y: d[1],
        z: d[2],
        mag,
        r: (0.35 + mag * 1.5) * (big ? 1.9 : 1),
        a: 0.25 + mag * 0.75,
        tw: Math.random() * 6.283,
        ts: 0.35 + Math.random() * 2.2,
        c: tints[(Math.random() * tints.length) | 0]!
      })
    }
    this.stars = stars

    const blobs: Blob[] = []
    for (let i = 0; i < 70; i++) {
      const d = this.bandDir(0.08)
      blobs.push({
        d,
        R: 0.1 + Math.random() * 0.18,
        a: 0.035 + Math.random() * 0.05,
        k: Math.random() < 0.6 ? 'w' : Math.random() < 0.5 ? 'v' : 'acc'
      })
    }
    for (let i = 0; i < 8; i++) {
      const z = Math.random() * 2 - 1
      const t = Math.random() * 6.283185
      const q = Math.sqrt(1 - z * z)
      blobs.push({
        d: [q * Math.cos(t), q * Math.sin(t), z],
        R: 0.22 + Math.random() * 0.3,
        a: 0.07 + Math.random() * 0.06,
        k: (['acc', 'v', 'p', 'acc'] as const)[i % 4]!
      })
    }
    this.blobs = blobs
  }

  private sprite(col: string, soft: boolean): HTMLCanvasElement {
    const s = document.createElement('canvas')
    s.width = 128
    s.height = 128
    const g = s.getContext('2d')
    if (!g) return s
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    grd.addColorStop(0, `rgba(${col},1)`)
    grd.addColorStop(soft ? 0.4 : 0.15, `rgba(${col},${soft ? 0.45 : 0.35})`)
    grd.addColorStop(1, `rgba(${col},0)`)
    g.fillStyle = grd
    g.fillRect(0, 0, 128, 128)
    return s
  }

  private makeSprites(): void {
    const acc = hexRgb(this.o.accent).join(',')
    this.spr = {
      star: this.sprite('225,236,255', false),
      w: this.sprite('200,212,255', true),
      v: this.sprite('140,105,255', true),
      p: this.sprite('255,125,195', true),
      acc: this.sprite(acc, true)
    }
  }

  private draw(now: number): void {
    if (!this.stars.length || !this.w || !this.bg) return
    const dt = this.o.still ? 0 : Math.min(0.05, Math.max(0, (now - this.last) / 1000))
    this.last = now
    const o = this.o
    const g = this.g
    const w = this.w
    const h = this.h
    const W2 = w / 2
    const H2 = h / 2
    const sp = o.speed
    const t = now / 1000

    // Smooth pointer-anchored zoom
    const Fold = this.F()
    this.z += (this.zt - this.z) * Math.min(1, dt * 5)
    const F = this.F()
    if (this.anchor && now - this.anchor.t < 900) {
      const dA = 1 / Fold - 1 / F
      this.yaw += (this.anchor.x - W2) * dA
      this.pitch = this.clampP(this.pitch - (this.anchor.y - H2) * dA)
    }
    const m = Math.exp(this.z)

    // Inertia + ambient sky drift
    if (!this.ptrs.size) {
      this.yaw += this.vyaw * dt
      this.pitch = this.clampP(this.pitch + this.vpitch * dt)
      const dmp = Math.exp(-2.2 * dt)
      this.vyaw *= dmp
      this.vpitch *= dmp
      this.yaw += (0.012 * sp * dt) / Math.max(1, m)
    }

    const cy = Math.cos(this.yaw)
    const sy = Math.sin(this.yaw)
    const cp = Math.cos(this.pitch)
    const spi = Math.sin(this.pitch)
    const fx = cp * sy
    const fy = spi
    const fz = cp * cy
    const rx = cy
    const ry = 0
    const rz = -sy
    const ux = -spi * sy
    const uy = cp
    const uz = -spi * cy
    const acc = hexRgb(o.accent).join(',')

    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    g.globalCompositeOperation = 'source-over'
    g.globalAlpha = 1
    g.fillStyle = this.bg
    g.fillRect(0, 0, w, h)
    g.globalCompositeOperation = 'lighter'

    const maxDim = Math.max(w, h)
    const look = this.look

    if (this.glow.length) {
      g.globalAlpha = 0.9 + 0.1 * Math.sin(t * 0.13)
      for (const wash of this.glow) {
        g.fillStyle = wash
        g.fillRect(0, 0, w, h)
      }
      g.globalAlpha = 1
    }

    // Nebulae & galactic band
    if (o.nebula) {
      const breathe = 0.8 + 0.2 * Math.sin(t * 0.11)
      for (const b of this.blobs) {
        const [dx, dy, dz] = b.d
        const cz = dx * fx + dy * fy + dz * fz
        if (cz < -0.2) continue
        const k = 2 / (1 + cz)
        const X = W2 + (dx * rx + dy * ry + dz * rz) * k * F
        const Y = H2 - (dx * ux + dy * uy + dz * uz) * k * F
        const R = b.R * F * k * look.nebulaSize
        if (R < 3 || X + R < 0 || X - R > w || Y + R < 0 || Y - R > h) continue
        const fade = Math.max(0, Math.min(1, 2.4 - R / maxDim))
        if (fade <= 0) continue
        g.globalAlpha = Math.min(1, b.a * fade * breathe * look.nebula)
        g.drawImage(this.spr[b.k], X - R, Y - R, R * 2, R * 2)
      }
      g.globalAlpha = 1
    }

    // Ripple waves & gentle pointer parting
    for (const v of this.waves) {
      v.r += 560 * dt
      v.life -= dt * 0.75
    }
    this.waves = this.waves.filter(v => v.life > 0)
    const waves = this.waves
    const hv = this.hover
    const hoverOn = hv.inside && !this.dragging && !o.compact
    const push = (X: number, Y: number): [number, number] => {
      let ox = 0
      let oy = 0
      for (let i = 0; i < waves.length; i++) {
        const v = waves[i]!
        const ddx = X - v.x
        const ddy = Y - v.y
        const d = Math.sqrt(ddx * ddx + ddy * ddy) || 1
        const band = 1 - Math.abs(d - v.r) / 46
        if (band > 0) {
          const f = band * band * v.life * 18 * v.s
          ox += (ddx / d) * f
          oy += (ddy / d) * f
        }
      }
      if (hoverOn) {
        const ddx = X - hv.x
        const ddy = Y - hv.y
        const d2 = ddx * ddx + ddy * ddy
        if (d2 < 8100) {
          const d = Math.sqrt(d2) || 1
          const k = 1 - d / 90
          ox += (ddx / d) * k * k * 16
          oy += (ddy / d) * k * k * 16
        }
      }
      return [X + ox, Y + oy]
    }

    this.warp = this.cruising ? Math.min(1, this.warp + dt * 1.4) : Math.max(0, this.warp - dt * 1.15)
    const warp = this.warp * this.warp
    const sizeScale = Math.max(0.6, Math.min(2.4, 1 + 0.18 * this.z))
    const near: Array<[number, number, number]> = []
    const star = this.spr.star

    // Batch warp streaks into 3 intensity buckets (3 stroke() calls total instead of thousands)
    // to keep main-thread & GPU command buffers effortless during React streaming.
    const warping = warp > 0.015
    const warpBuckets: [number[], number[], number[]] = [[], [], []]
    const warpL = warp * 0.2

    // Primary sky sphere
    for (const s of this.stars) {
      const cz = s.x * fx + s.y * fy + s.z * fz
      if (cz < -0.3) continue
      const k = 2 / (1 + cz)
      let X = W2 + (s.x * rx + s.y * ry + s.z * rz) * k * F
      let Y = H2 - (s.x * ux + s.y * uy + s.z * uz) * k * F
      if (X < -30 || X > w + 30 || Y < -30 || Y > h + 30) continue
      ;[X, Y] = push(X, Y)
      const a = Math.min(1, s.a * (0.62 + 0.38 * Math.sin(t * s.ts + s.tw)) * look.starLift)
      if (warping) {
        const bIdx = a > 0.7 ? 2 : a > 0.4 ? 1 : 0
        warpBuckets[bIdx]!.push(X, Y, X + (X - W2) * warpL, Y + (Y - H2) * warpL)
        continue
      }
      const q = s.r * sizeScale
      if (q > 1.7) {
        const sz = q * 6
        g.globalAlpha = Math.min(1, a * 0.55 * look.halo)
        g.drawImage(star, X - sz / 2, Y - sz / 2, sz, sz)
        g.globalAlpha = 1
        g.fillStyle = `rgba(${s.c},${a})`
        g.beginPath()
        g.arc(X, Y, q * 0.45, 0, 6.283)
        g.fill()
      } else {
        g.fillStyle = `rgba(${s.c},${a})`
        const qq = q * 1.5
        g.fillRect(X - qq / 2, Y - qq / 2, qq, qq)
      }
      if (hoverOn && s.mag > 0.3 && near.length < 16) {
        const ddx = X - hv.x
        const ddy = Y - hv.y
        const d2 = ddx * ddx + ddy * ddy
        if (d2 < 25600) near.push([X, Y, Math.sqrt(d2)])
      }
    }

    if (warping) {
      const alphas = [0.28, 0.56, 0.88] as const
      const widths = [0.8, 1.05, 1.35] as const
      for (let b = 0; b < 3; b++) {
        const pts = warpBuckets[b]!
        if (!pts.length) continue
        g.strokeStyle = `rgba(225,236,255,${alphas[b]})`
        g.lineWidth = widths[b]!
        g.beginPath()
        for (let i = 0; i < pts.length; i += 4) {
          g.moveTo(pts[i]!, pts[i + 1]!)
          g.lineTo(pts[i + 2]!, pts[i + 3]!)
        }
        g.stroke()
      }
    }

    this.deepField(g, { w, h, W2, H2, F, t, maxDim, fx, fy, fz, rx, ry, rz, ux, uy, uz, push })

    // Pointer constellations
    g.lineWidth = 0.6
    for (let i = 0; i < near.length; i++) {
      for (let j = i + 1; j < near.length; j++) {
        const ni = near[i]!
        const nj = near[j]!
        const ddx = ni[0] - nj[0]
        const ddy = ni[1] - nj[1]
        const d = Math.sqrt(ddx * ddx + ddy * ddy)
        if (d < 120) {
          const al = (1 - d / 120) * (1 - Math.max(ni[2], nj[2]) / 160) * 0.55
          g.strokeStyle = `rgba(${acc},${al})`
          g.beginPath()
          g.moveTo(ni[0], ni[1])
          g.lineTo(nj[0], nj[1])
          g.stroke()
        }
      }
    }

    for (const v of this.waves) {
      g.strokeStyle = `rgba(${acc},${v.life * v.life * 0.2 * v.s})`
      g.lineWidth = 1
      g.beginPath()
      g.arc(v.x, v.y, v.r, 0, 6.283)
      g.stroke()
    }

    // Shooting stars
    if (!o.still && sp > 0 && now > this.nextMeteor) {
      const ang = Math.PI * 0.72 + Math.random() * 0.18
      this.meteors.push({
        x: w * (0.25 + Math.random() * 0.8),
        y: -20 + Math.random() * h * 0.25,
        ang,
        v: 650 + Math.random() * 550,
        life: 1
      })
      this.nextMeteor = now + (5000 + Math.random() * 9000) / Math.max(0.3, sp)
    }
    for (const mt of this.meteors) {
      mt.x += Math.cos(mt.ang) * mt.v * dt
      mt.y += Math.sin(mt.ang) * mt.v * dt
      mt.life -= dt * 0.85
      const tx = mt.x - Math.cos(mt.ang) * 170
      const ty = mt.y - Math.sin(mt.ang) * 170
      const grd = g.createLinearGradient(mt.x, mt.y, tx, ty)
      grd.addColorStop(0, `rgba(255,255,255,${Math.max(0, mt.life) * 0.85})`)
      grd.addColorStop(1, `rgba(${acc},0)`)
      g.strokeStyle = grd
      g.lineWidth = 1.2
      g.beginPath()
      g.moveTo(mt.x, mt.y)
      g.lineTo(tx, ty)
      g.stroke()
    }
    this.meteors = this.meteors.filter(mt => mt.life > 0)
    g.globalCompositeOperation = 'source-over'
  }

  /** Procedural 42-octave deep field: finer star fields and distant galaxies bloom as you zoom in. */
  private deepField(
    g: CanvasRenderingContext2D,
    v: {
      w: number
      h: number
      W2: number
      H2: number
      F: number
      t: number
      maxDim: number
      fx: number
      fy: number
      fz: number
      rx: number
      ry: number
      rz: number
      ux: number
      uy: number
      uz: number
      push: (X: number, Y: number) => [number, number]
    }
  ): void {
    const { w, h, W2, H2, F, t, maxDim, fx, fy, fz, rx, ry, rz, ux, uy, uz, push } = v
    const star = this.spr.star
    const hd = Math.hypot(W2, H2)
    const alpha = 2 * Math.atan(hd / (2 * F))
    const gf = Math.max(0, Math.min(1, (0.95 - alpha) / 0.35))
    if (gf <= 0) return

    const A = w / F
    const sIdeal = A * Math.sqrt(((h / w) * 0.3) / (170 * this.o.density))
    const Ls = Math.log2(0.25 / sIdeal)
    const Lmax = Math.min(42, Math.floor(Ls + 1))
    const Lmin = Math.max(1, Math.ceil(Ls - 4))

    const box: Array<[number, number, number, number]> = []
    for (let f = 0; f < 6; f++) box.push([Infinity, Infinity, -Infinity, -Infinity])

    const sample = (dx: number, dy: number, dz: number) => {
      const axx = Math.abs(dx)
      const ayy = Math.abs(dy)
      const azz = Math.abs(dz)
      let f: number
      let u: number
      let vv: number
      if (axx >= ayy && axx >= azz) {
        f = dx > 0 ? 0 : 1
        u = dz / axx
        vv = dy / axx
      } else if (ayy >= azz) {
        f = dy > 0 ? 2 : 3
        u = dx / ayy
        vv = dz / ayy
      } else {
        f = dz > 0 ? 4 : 5
        u = dx / azz
        vv = dy / azz
      }
      const b = box[f]!
      if (u < b[0]) b[0] = u
      if (vv < b[1]) b[1] = vv
      if (u > b[2]) b[2] = u
      if (vv > b[3]) b[3] = vv
    }

    sample(fx, fy, fz)
    for (const [ring, cnt] of [
      [1.05, 28],
      [0.65, 18],
      [0.3, 10]
    ] as const) {
      const ang = Math.min(1.5, alpha * ring)
      const ca = Math.cos(ang)
      const sa = Math.sin(ang)
      for (let i = 0; i < cnt; i++) {
        const ph = (i / cnt) * 6.283185
        const c1 = Math.cos(ph) * sa
        const s1 = Math.sin(ph) * sa
        sample(fx * ca + rx * c1 + ux * s1, fy * ca + ry * c1 + uy * s1, fz * ca + rz * c1 + uz * s1)
      }
    }

    for (let L = Lmin; L <= Lmax; L++) {
      const lf = Math.max(0, Math.min(1, Ls + 1 - L)) * Math.max(0, Math.min(1, L - (Ls - 4))) * gf
      if (lf <= 0.01) continue
      const s = 0.25 / Math.pow(2, L)
      const grow = Math.min(3.4, 1 + Math.max(0, Ls - L) * 0.32)
      for (let f = 0; f < 6; f++) {
        const b = box[f]!
        if (b[0] > b[2]) continue
        const i0 = Math.floor(Math.max(-1, b[0]) / s) - 1
        const i1 = Math.floor(Math.min(1, b[2]) / s) + 1
        const j0 = Math.floor(Math.max(-1, b[1]) / s) - 1
        const j1 = Math.floor(Math.min(1, b[3]) / s) + 1
        if ((i1 - i0 + 1) * (j1 - j0 + 1) > 7000) continue
        for (let i = i0; i <= i1; i++) {
          for (let j = j0; j <= j1; j++) {
            const hs = hash(f, L, i, j)
            const n1 = vnoise(f, L - 2, (i + 0.5) / 4, (j + 0.5) / 4)
            const n2 = vnoise(f, L - 4, (i + 0.5) / 16, (j + 0.5) / 16)
            const n = n1 * 0.55 + n2 * 0.45
            if (hs / 4294967296 > 0.03 + 1.15 * n * n * n) continue
            const r2 = rnd(hs, 1)
            const r3 = rnd(hs, 2)
            const uu = (i + r2) * s
            const vv = (j + r3) * s
            if (uu < -1 || uu > 1 || vv < -1 || vv > 1) continue
            let dx: number
            let dy: number
            let dz: number
            if (f === 0) {
              dx = 1
              dy = vv
              dz = uu
            } else if (f === 1) {
              dx = -1
              dy = vv
              dz = uu
            } else if (f === 2) {
              dx = uu
              dy = 1
              dz = vv
            } else if (f === 3) {
              dx = uu
              dy = -1
              dz = vv
            } else if (f === 4) {
              dx = uu
              dy = vv
              dz = 1
            } else {
              dx = uu
              dy = vv
              dz = -1
            }
            const inv = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz)
            dx *= inv
            dy *= inv
            dz *= inv
            const cz = dx * fx + dy * fy + dz * fz
            if (cz <= 0) continue
            const k = 2 / (1 + cz)
            let X = W2 + (dx * rx + dy * ry + dz * rz) * k * F
            let Y = H2 - (dx * ux + dy * uy + dz * uz) * k * F
            if (X < -40 || X > w + 40 || Y < -40 || Y > h + 40) continue
            ;[X, Y] = push(X, Y)
            const r4 = rnd(hs, 3)
            const r5 = rnd(hs, 4)
            if (r5 > 0.993 && n > 0.55) {
              const G = Math.min(maxDim, s * F * k * 1.6)
              if (G > 4) {
                g.save()
                g.translate(X, Y)
                g.rotate(r2 * 3.1416)
                g.scale(1, 0.35 + r3 * 0.3)
                g.globalAlpha = Math.min(1, 0.3 * lf * this.look.nebula)
                g.drawImage(r4 > 0.5 ? this.spr.w : this.spr.v, -G, -G, G * 2, G * 2)
                g.restore()
                g.globalAlpha = 1
              }
            }
            const a = (0.25 + 0.75 * r4) * lf * (0.65 + 0.35 * Math.sin(t * (0.5 + r5 * 2) + r2 * 6.283))
            const q = (0.55 + r5 * 0.9) * grow
            const col = r3 < 0.2 ? '214,230,255' : r3 > 0.86 ? '255,238,214' : '255,255,255'
            if (q > 1.8) {
              const sz = q * 6
              g.globalAlpha = Math.min(1, a * 0.5 * this.look.halo)
              g.drawImage(star, X - sz / 2, Y - sz / 2, sz, sz)
              g.globalAlpha = 1
              g.fillStyle = `rgba(${col},${a})`
              g.beginPath()
              g.arc(X, Y, q * 0.45, 0, 6.283)
              g.fill()
            } else {
              g.fillStyle = `rgba(${col},${a})`
              const qq = q * 1.5
              g.fillRect(X - qq / 2, Y - qq / 2, qq, qq)
            }
          }
        }
      }
    }
  }
}
