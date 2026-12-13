// src/plugin.tsx
import {
  $accentOverride as $accentOverride2,
  APPEARANCE_AREAS,
  host as host2,
  PALETTE_AREA,
  requestTheme as requestTheme2,
  setAccentOverride as setAccentOverride2,
  STATUSBAR_AREAS,
  THEMES_AREA
} from "@hermes/plugin-sdk";

// src/backdrop.ts
import { createBudgetedLoop } from "@hermes/plugin-sdk";

// src/chats.ts
var LOOSE_CHATS = ".portal-agent-projects + .portal-session-list";
var CHATS_ATTR = "data-space-chats";
var CHATS_COUNT_ATTR = "data-space-count";
function isChatsHeaderHit(offsetY, headerHeight) {
  return offsetY >= 0 && offsetY <= Math.max(headerHeight, 12);
}
function onChatsHeader(event) {
  if (typeof document === "undefined") return false;
  if (!(event instanceof MouseEvent) || !(event.target instanceof HTMLElement) || !event.target.matches(LOOSE_CHATS)) {
    return false;
  }
  const list = event.target;
  const head = getComputedStyle(list, "::before");
  const height = (parseFloat(head.height) || 0) + (parseFloat(head.marginBottom) || 0) + (parseFloat(getComputedStyle(list).paddingTop) || 0);
  return isChatsHeaderHit(event.clientY - list.getBoundingClientRect().top, height);
}
function paintChats(folded) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (folded === null) {
    root.removeAttribute(CHATS_ATTR);
    for (const el of document.querySelectorAll(`[${CHATS_COUNT_ATTR}]`)) el.removeAttribute(CHATS_COUNT_ATTR);
    return;
  }
  const state = folded ? "folded" : "open";
  if (root.getAttribute(CHATS_ATTR) !== state) root.setAttribute(CHATS_ATTR, state);
  for (const list of document.querySelectorAll(LOOSE_CHATS)) {
    const n = String(list.querySelectorAll("[data-slot=row-button]").length);
    if (list.getAttribute(CHATS_COUNT_ATTR) !== n) list.setAttribute(CHATS_COUNT_ATTR, n);
  }
}
function chatsCss(rootAttr) {
  const R = `:root[${rootAttr}][data-shell='portal']`;
  const LIST = `.portal-agent-projects + .portal-session-list:has([data-slot=row-button])`;
  return `
/* CHATS section: its own collapsible header beneath the projects (toggled in chats.ts). */
${R} ${LIST} { margin-top: 12px; }
${R} ${LIST}::before {
  content: '\u25BE\\2002 Chats'; display: flex; align-items: center; gap: 8px; margin: 0 0 4px 10px; padding: 6px 0;
  font-size: 0.6875rem; font-weight: 500; letter-spacing: 0.22em; text-transform: uppercase;
  color: color-mix(in srgb, currentColor 52%, transparent);
  background: linear-gradient(90deg, color-mix(in srgb, var(--sp-accent, #0000f2) 55%, transparent), transparent) right center / calc(100% - 7em) 1px no-repeat;
  cursor: pointer; user-select: none; transition: color 0.15s ease;
}
${R} ${LIST}:hover::before { color: color-mix(in srgb, currentColor 82%, transparent); }
${R}[${CHATS_ATTR}='folded'] ${LIST}::before {
  content: '\u25B8\\2002 Chats\\2002 \\00B7\\2002 ' attr(${CHATS_COUNT_ATTR}); background-size: calc(100% - 10em) 1px;
}
${R}[${CHATS_ATTR}='folded'] ${LIST} > * { display: none !important; }
`;
}

// src/greeting.ts
var HERMETIC = [
  "Everything is mind; the Universe is mental.",
  "As above, so below; as below, so above.",
  "Nothing rests; everything moves; everything vibrates.",
  "Everything is dual; everything has poles.",
  "Everything flows, out and in; everything has its tides.",
  "Every cause has its effect; every effect has its cause.",
  "Gender is in everything."
];
var PRINCIPLE_VAR = "--sp-principle";
function nextPrinciple(current, random = Math.random) {
  const pool = HERMETIC.filter((text) => text !== current);
  return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
}
function principleCssValue(text) {
  return `"${text.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, " ")}"`;
}

// src/starfield.ts
var lerp = (a, b, t) => a + (b - a) * t;
function hexRgb(hex) {
  let h = String(hex || "#0000f2").replace("#", "");
  if (h.length === 3) {
    h = h.split("").map((c) => c + c).join("");
  }
  const n = Number.parseInt(h.slice(0, 6), 16);
  const v = Number.isFinite(n) ? n : 242;
  return [v >> 16 & 255, v >> 8 & 255, v & 255];
}
function mixHex(a, b, t) {
  const A = hexRgb(a);
  const B = hexRgb(b);
  return "#" + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, "0")).join("");
}
function ambienceLook(ambience = 0.5) {
  const a = Math.min(1, Math.max(0, Number.isFinite(ambience) ? ambience : 0.5));
  const dark = a < 0.5;
  const t = dark ? a / 0.5 : (a - 0.5) / 0.5;
  const pick = (night, mid, light) => dark ? lerp(night, mid, t) : lerp(mid, light, t);
  const col = (night, mid, light) => dark ? mixHex(night, mid, t) : mixHex(mid, light, t);
  return {
    sky: [
      col("#000000", "#070b1c", "#161e46"),
      col("#000000", "#03050e", "#0b112b"),
      col("#000000", "#010207", "#060918")
    ],
    nebula: pick(0.05, 1, 2.5),
    nebulaSize: pick(0.85, 1, 1.25),
    halo: pick(0.15, 1, 1.9),
    airglow: dark ? 0 : t * t * 0.16,
    starLift: pick(1.08, 1, 0.92)
  };
}
function starCount(density, compact) {
  const n = Math.round(Math.min(7e3, Math.max(400, 3200 * density)));
  return compact ? Math.round(n / 2) : n;
}
var INTERACTIVE_SELECTOR = [
  "button",
  "a[href]",
  "input",
  "textarea",
  "select",
  "label",
  "summary",
  "details",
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
  "[data-glass-opaque]",
  "[data-space-ui]"
].join(",");
var PROSE_SELECTOR = [
  "p",
  "pre",
  "code",
  "kbd",
  "samp",
  "blockquote",
  "li",
  "td",
  "th",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6"
].join(",");
var EDITABLE_SELECTOR = 'input, textarea, select, [contenteditable="true"], [contenteditable=""]';
function hasDirectText(el) {
  for (let node = el.firstChild; node; node = node.nextSibling) {
    if (node.nodeType === 3 && node.nodeValue && node.nodeValue.trim().length > 0) {
      return true;
    }
  }
  return false;
}
function isFieldSurface(target, canvas, altKey = false) {
  if (!target) return false;
  if (canvas && target === canvas) return true;
  if (!(target instanceof Element)) return false;
  if (altKey) {
    return !target.closest(EDITABLE_SELECTOR);
  }
  if (target.hasAttribute("data-space-field")) return true;
  if (target.closest(INTERACTIVE_SELECTOR)) return false;
  if (hasDirectText(target) || target.closest(PROSE_SELECTOR)) return false;
  return true;
}
function hasScrollableAncestor(target, deltaX, deltaY) {
  if (!(target instanceof Element) || typeof window === "undefined") return false;
  let el = target;
  while (el && el !== document.body && el !== document.documentElement) {
    if (el instanceof HTMLElement) {
      const style = window.getComputedStyle(el);
      const oy = style.overflowY;
      if ((oy === "auto" || oy === "scroll" || oy === "overlay") && el.scrollHeight > el.clientHeight + 2) {
        if (deltaY < 0 && el.scrollTop > 0) return true;
        if (deltaY > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
        return true;
      }
      const ox = style.overflowX;
      if (Math.abs(deltaX) > Math.abs(deltaY) && (ox === "auto" || ox === "scroll" || ox === "overlay") && el.scrollWidth > el.clientWidth + 2) {
        return true;
      }
    }
    el = el.parentElement;
  }
  return false;
}
function mx(h, v) {
  h ^= Math.imul(v | 0, 3432918353);
  h = h << 13 | h >>> 19;
  h = Math.imul(h, 5) + 3864292196 | 0;
  h ^= h >>> 16;
  h = Math.imul(h, 2246822507);
  h ^= h >>> 13;
  h = Math.imul(h, 3266489909);
  h ^= h >>> 16;
  return h;
}
function hash(f, L, i, j) {
  let h = Math.imul(f + 1, 668265261) ^ Math.imul(L + 7, 374761393);
  h = mx(h, i % 4294967296);
  h = mx(h, Math.floor(i / 4294967296));
  h = mx(h, j % 4294967296);
  h = mx(h, Math.floor(j / 4294967296));
  return h >>> 0;
}
function rnd(seed, k) {
  return (mx(seed, k * 2654435761) >>> 0) / 4294967296;
}
function vnoise(f, k, x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  let fx = x - xi;
  let fy = y - yi;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const K = 1e3 + k;
  const a = hash(f, K, xi, yi) / 4294967296;
  const b = hash(f, K, xi + 1, yi) / 4294967296;
  const c = hash(f, K, xi, yi + 1) / 4294967296;
  const d = hash(f, K, xi + 1, yi + 1) / 4294967296;
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}
function norm(x, y, z) {
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
}
function gauss() {
  let u = 0;
  let v = 0;
  while (!u) u = Math.random();
  while (!v) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283185 * v);
}
function defaultLoopStarter(draw, fps) {
  const interval = 1e3 / Math.max(1, fps);
  let raf = 0;
  let last = -Infinity;
  let dead = false;
  const tick = (now) => {
    raf = 0;
    if (dead) return;
    if (!document.hidden && now - last >= interval) {
      draw(now);
      last = now;
    }
    raf = window.requestAnimationFrame(tick);
  };
  const onVis = () => {
    if (!dead && !document.hidden && !raf) {
      raf = window.requestAnimationFrame(tick);
    }
  };
  document.addEventListener("visibilitychange", onVis);
  raf = window.requestAnimationFrame(tick);
  return {
    dispose() {
      dead = true;
      window.cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVis);
    }
  };
}
var defaultAddListener = (target, type, listener, options) => {
  target.addEventListener(type, listener, options);
  return () => target.removeEventListener(type, listener, options);
};
var Starfield = class {
  constructor(canvas, g, options, hooks) {
    this.canvas = canvas;
    this.g = g;
    this.o = { ...options };
    this.startLoop = hooks?.startLoop ?? defaultLoopStarter;
    const on = hooks?.addListener ?? defaultAddListener;
    this.look = ambienceLook(options.ambience);
    this.seed();
    this.makeSprites();
    this.ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => {
      this.resize();
      this.draw(performance.now());
    }) : null;
    this.ro?.observe(canvas);
    this.resize();
    const loc = (e) => {
      const r = canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    const pinchInfo = () => {
      const [a, b] = [...this.ptrs.values()];
      return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    };
    const clampZ = (z) => Math.max(this.ZMIN, Math.min(this.ZMAX, z));
    const down = (e) => {
      const pe = e;
      if (this.o.still) return;
      if (pe.pointerType === "mouse" && pe.button !== 0) return;
      if (!isFieldSurface(pe.target, canvas, pe.altKey)) return;
      const [x, y] = loc(pe);
      this.ptrs.set(pe.pointerId, { x, y });
      this.lastMove = performance.now();
      if (this.ptrs.size === 1) {
        this.wave(x, y, 1);
        this.vyaw = 0;
        this.vpitch = 0;
      }
      if (this.ptrs.size === 2) {
        this.pinch = pinchInfo();
      }
    };
    const move = (e) => {
      const pe = e;
      const [x, y] = loc(pe);
      this.hover.x = x;
      this.hover.y = y;
      this.hover.inside = isFieldSurface(pe.target, canvas, pe.altKey);
      const p = this.ptrs.get(pe.pointerId);
      if (!p) return;
      const dx = x - p.x;
      const dy = y - p.y;
      p.x = x;
      p.y = y;
      const now = performance.now();
      if (this.ptrs.size === 1) {
        const F = this.F();
        const dt = Math.max(8e-3, (now - this.lastMove) / 1e3);
        this.lastMove = now;
        const dyaw = -dx / F;
        const dpitch = dy / F;
        this.yaw += dyaw;
        this.pitch = this.clampP(this.pitch + dpitch);
        this.vyaw = this.vyaw * 0.55 + dyaw / dt * 0.45;
        this.vpitch = this.vpitch * 0.55 + dpitch / dt * 0.45;
        if (Math.abs(dx) + Math.abs(dy) > 2 && !this.dragging) {
          this.dragging = true;
          document.documentElement.dataset.spaceFieldGrab = "on";
        }
      } else if (this.ptrs.size === 2) {
        const info = pinchInfo();
        if (this.pinch && this.pinch.d > 0 && info.d > 0) {
          this.zt = clampZ(this.zt + Math.log(info.d / this.pinch.d));
          this.anchor = { x: info.x, y: info.y, t: now };
          const F = this.F();
          this.yaw -= (info.x - this.pinch.x) / F;
          this.pitch = this.clampP(this.pitch + (info.y - this.pinch.y) / F);
        }
        this.pinch = info;
      }
    };
    const up = (e) => {
      const pe = e;
      if (!this.ptrs.has(pe.pointerId)) return;
      this.ptrs.delete(pe.pointerId);
      if (this.ptrs.size < 2) this.pinch = null;
      if (!this.ptrs.size) {
        if (performance.now() - this.lastMove > 90) {
          this.vyaw = 0;
          this.vpitch = 0;
        }
        this.dragging = false;
        delete document.documentElement.dataset.spaceFieldGrab;
      }
    };
    const wheel = (e) => {
      const we = e;
      if (this.o.still) return;
      if (!isFieldSurface(we.target, canvas, we.altKey)) return;
      if (!we.altKey && hasScrollableAncestor(we.target, we.deltaX, we.deltaY)) return;
      we.preventDefault();
      const [x, y] = loc(we);
      const k = we.deltaMode === 1 ? 16 : we.deltaMode === 2 ? 400 : 1;
      this.zt = clampZ(this.zt - we.deltaY * k * 16e-4);
      this.anchor = { x, y, t: performance.now() };
    };
    const noSelect = (e) => {
      const me = e;
      if (me.button === 0 && !this.o.still && isFieldSurface(me.target, canvas, me.altKey)) {
        const sel = window.getSelection?.();
        if (!sel || sel.isCollapsed) {
          me.preventDefault();
        }
      }
    };
    const dbl = (e) => {
      const me = e;
      if (!this.o.still && isFieldSurface(me.target, canvas, me.altKey)) {
        this.resetZoom();
      }
    };
    const leave = () => {
      this.hover.inside = false;
    };
    const root = document.documentElement;
    this.disposers.push(
      on(window, "pointerdown", down, { passive: true }),
      on(window, "pointermove", move, { passive: true }),
      on(window, "pointerup", up),
      on(window, "pointercancel", up),
      on(window, "wheel", wheel, { passive: false }),
      on(window, "dblclick", dbl),
      on(window, "mousedown", noSelect),
      on(root, "mouseleave", leave)
    );
    this.syncLoop();
  }
  g;
  o;
  ZMIN = Math.log(0.35);
  ZMAX = Math.log(1e9);
  yaw = 0.7;
  pitch = 0.12;
  vyaw = 0;
  vpitch = 0;
  z = 0;
  zt = 0;
  anchor = null;
  waves = [];
  meteors = [];
  warp = 0;
  cruising = false;
  ptrs = /* @__PURE__ */ new Map();
  pinch = null;
  dragging = false;
  lastMove = 0;
  hover = { x: -9999, y: -9999, inside: false };
  last = performance.now();
  nextMeteor = this.last + 3e3;
  w = 1;
  h = 1;
  dpr = 1;
  bg = null;
  look;
  glow = [];
  stars = [];
  blobs = [];
  spr;
  bandN = [0, 1, 0];
  bandA = [1, 0, 0];
  bandB = [0, 0, 1];
  loop = null;
  dead = false;
  disposers = [];
  ro;
  startLoop;
  update(options) {
    const prev = this.o;
    this.o = { ...options };
    if (prev.density !== options.density || prev.compact !== options.compact) {
      this.seed();
    }
    if (prev.accent !== options.accent) {
      this.makeSprites();
    }
    if (prev.ambience !== options.ambience || prev.accent !== options.accent) {
      this.look = ambienceLook(options.ambience);
      this.backdrop();
    }
    if (prev.still !== options.still || prev.compact !== options.compact) {
      this.syncLoop();
    } else if (options.still) {
      this.draw(performance.now());
    }
  }
  /** Dive forward when a message is sent: brief warp streak burst that smoothly settles back to calm stars. */
  dive() {
    if (this.o.still) return;
    this.warp = 1;
    this.cruising = false;
    if (this.zt < 1.8) {
      this.zt = Math.min(1.8, this.zt + 0.32);
    }
    this.anchor = null;
  }
  /** Hold smooth warp cruise while awaiting an agent response or loading. */
  cruise(on) {
    this.cruising = on && !this.o.still;
  }
  /** Smoothly return deep-field zoom to 1x sky sphere. */
  resetZoom() {
    this.zt = 0;
    this.anchor = null;
    if (this.o.still) {
      this.z = 0;
      this.draw(performance.now());
    }
  }
  destroy() {
    if (this.dead) return;
    this.dead = true;
    this.loop?.dispose();
    this.loop = null;
    this.ro?.disconnect();
    for (const dispose of this.disposers.splice(0)) {
      dispose();
    }
    delete document.documentElement.dataset.spaceFieldGrab;
  }
  syncLoop() {
    this.loop?.dispose();
    this.loop = null;
    if (this.dead) return;
    if (this.o.still) {
      this.draw(performance.now());
      return;
    }
    this.last = performance.now();
    const fps = this.o.compact ? 30 : 60;
    this.loop = this.startLoop((now) => this.draw(now), fps);
  }
  resize() {
    const r = this.canvas.getBoundingClientRect();
    const d = Math.min(window.devicePixelRatio || 1, 2);
    this.w = Math.max(1, r.width || window.innerWidth || 1);
    this.h = Math.max(1, r.height || window.innerHeight || 1);
    this.dpr = d;
    this.canvas.width = Math.round(this.w * d);
    this.canvas.height = Math.round(this.h * d);
    this.backdrop();
  }
  backdrop() {
    const { w, h, g, look } = this;
    const max = Math.max(w, h);
    const bg = g.createRadialGradient(w * 0.5, h * 0.45, 0, w * 0.5, h * 0.45, max * 0.78);
    bg.addColorStop(0, look.sky[0]);
    bg.addColorStop(0.55, look.sky[1]);
    bg.addColorStop(1, look.sky[2]);
    this.bg = bg;
    this.glow = [];
    if (look.airglow <= 0) return;
    const wash = (x, y, r, rgb, k) => {
      const grd = g.createRadialGradient(x, y, 0, x, y, r);
      grd.addColorStop(0, `rgba(${rgb},${look.airglow * k})`);
      grd.addColorStop(1, `rgba(${rgb},0)`);
      this.glow.push(grd);
    };
    wash(w * 0.3, h * 0.25, max * 0.8, hexRgb(this.o.accent).join(","), 0.55);
    wash(w * 0.78, h * 0.75, max * 0.75, "140,105,255", 0.5);
  }
  clampP(p) {
    return Math.max(-1.45, Math.min(1.45, p));
  }
  F() {
    return Math.min(this.w || 800, this.h || 600) * 0.55 * Math.exp(this.z || 0);
  }
  wave(x, y, s) {
    this.waves.push({ x, y, r: 0, life: 1, s });
    if (this.waves.length > 10) this.waves.shift();
  }
  bandDir(spread) {
    const [nx, ny, nz] = this.bandN;
    const [ax, ay, az] = this.bandA;
    const [bx, by, bz] = this.bandB;
    const ph = Math.random() * 6.283185;
    const lat = gauss() * spread;
    const cl = Math.cos(lat);
    const sl = Math.sin(lat);
    const cp = Math.cos(ph);
    const sp = Math.sin(ph);
    return [
      ax * cp * cl + bx * sp * cl + nx * sl,
      ay * cp * cl + by * sp * cl + ny * sl,
      az * cp * cl + bz * sp * cl + nz * sl
    ];
  }
  seed() {
    this.bandN = norm(0.32, 0.86, 0.4);
    const [nx, ny, nz] = this.bandN;
    this.bandA = norm(ny, -nx, 1e-4);
    const [ax, ay, az] = this.bandA;
    this.bandB = [ny * az - nz * ay, nz * ax - nx * az, nx * ay - ny * ax];
    const tints = ["255,255,255", "255,255,255", "214,230,255", "255,238,214", "196,206,255"];
    const n = starCount(this.o.density, this.o.compact);
    const stars = [];
    for (let i = 0; i < n; i++) {
      let d;
      if (Math.random() < 0.42) {
        d = this.bandDir(0.13);
      } else {
        const z = Math.random() * 2 - 1;
        const t = Math.random() * 6.283185;
        const q = Math.sqrt(1 - z * z);
        d = [q * Math.cos(t), q * Math.sin(t), z];
      }
      const mag = Math.pow(Math.random(), 3);
      const big = Math.random() < 0.015;
      stars.push({
        x: d[0],
        y: d[1],
        z: d[2],
        mag,
        r: (0.35 + mag * 1.5) * (big ? 1.9 : 1),
        a: 0.25 + mag * 0.75,
        tw: Math.random() * 6.283,
        ts: 0.35 + Math.random() * 2.2,
        c: tints[Math.random() * tints.length | 0]
      });
    }
    this.stars = stars;
    const blobs = [];
    for (let i = 0; i < 70; i++) {
      const d = this.bandDir(0.08);
      blobs.push({
        d,
        R: 0.1 + Math.random() * 0.18,
        a: 0.035 + Math.random() * 0.05,
        k: Math.random() < 0.6 ? "w" : Math.random() < 0.5 ? "v" : "acc"
      });
    }
    for (let i = 0; i < 8; i++) {
      const z = Math.random() * 2 - 1;
      const t = Math.random() * 6.283185;
      const q = Math.sqrt(1 - z * z);
      blobs.push({
        d: [q * Math.cos(t), q * Math.sin(t), z],
        R: 0.22 + Math.random() * 0.3,
        a: 0.07 + Math.random() * 0.06,
        k: ["acc", "v", "p", "acc"][i % 4]
      });
    }
    this.blobs = blobs;
  }
  sprite(col, soft) {
    const s = document.createElement("canvas");
    s.width = 128;
    s.height = 128;
    const g = s.getContext("2d");
    if (!g) return s;
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, `rgba(${col},1)`);
    grd.addColorStop(soft ? 0.4 : 0.15, `rgba(${col},${soft ? 0.45 : 0.35})`);
    grd.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    return s;
  }
  makeSprites() {
    const acc = hexRgb(this.o.accent).join(",");
    this.spr = {
      star: this.sprite("225,236,255", false),
      w: this.sprite("200,212,255", true),
      v: this.sprite("140,105,255", true),
      p: this.sprite("255,125,195", true),
      acc: this.sprite(acc, true)
    };
  }
  draw(now) {
    if (!this.stars.length || !this.w || !this.bg) return;
    const dt = this.o.still ? 0 : Math.min(0.05, Math.max(0, (now - this.last) / 1e3));
    this.last = now;
    const o = this.o;
    const g = this.g;
    const w = this.w;
    const h = this.h;
    const W2 = w / 2;
    const H2 = h / 2;
    const sp = o.speed;
    const t = now / 1e3;
    const Fold = this.F();
    this.z += (this.zt - this.z) * Math.min(1, dt * 5);
    const F = this.F();
    if (this.anchor && now - this.anchor.t < 900) {
      const dA = 1 / Fold - 1 / F;
      this.yaw += (this.anchor.x - W2) * dA;
      this.pitch = this.clampP(this.pitch - (this.anchor.y - H2) * dA);
    }
    const m = Math.exp(this.z);
    if (!this.ptrs.size) {
      this.yaw += this.vyaw * dt;
      this.pitch = this.clampP(this.pitch + this.vpitch * dt);
      const dmp = Math.exp(-2.2 * dt);
      this.vyaw *= dmp;
      this.vpitch *= dmp;
      this.yaw += 0.012 * sp * dt / Math.max(1, m);
    }
    const cy = Math.cos(this.yaw);
    const sy = Math.sin(this.yaw);
    const cp = Math.cos(this.pitch);
    const spi = Math.sin(this.pitch);
    const fx = cp * sy;
    const fy = spi;
    const fz = cp * cy;
    const rx = cy;
    const ry = 0;
    const rz = -sy;
    const ux = -spi * sy;
    const uy = cp;
    const uz = -spi * cy;
    const acc = hexRgb(o.accent).join(",");
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;
    g.fillStyle = this.bg;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = "lighter";
    const maxDim = Math.max(w, h);
    const look = this.look;
    if (this.glow.length) {
      g.globalAlpha = 0.9 + 0.1 * Math.sin(t * 0.13);
      for (const wash of this.glow) {
        g.fillStyle = wash;
        g.fillRect(0, 0, w, h);
      }
      g.globalAlpha = 1;
    }
    if (o.nebula) {
      const breathe = 0.8 + 0.2 * Math.sin(t * 0.11);
      for (const b of this.blobs) {
        const [dx, dy, dz] = b.d;
        const cz = dx * fx + dy * fy + dz * fz;
        if (cz < -0.2) continue;
        const k = 2 / (1 + cz);
        const X = W2 + (dx * rx + dy * ry + dz * rz) * k * F;
        const Y = H2 - (dx * ux + dy * uy + dz * uz) * k * F;
        const R = b.R * F * k * look.nebulaSize;
        if (R < 3 || X + R < 0 || X - R > w || Y + R < 0 || Y - R > h) continue;
        const fade = Math.max(0, Math.min(1, 2.4 - R / maxDim));
        if (fade <= 0) continue;
        g.globalAlpha = Math.min(1, b.a * fade * breathe * look.nebula);
        g.drawImage(this.spr[b.k], X - R, Y - R, R * 2, R * 2);
      }
      g.globalAlpha = 1;
    }
    for (const v of this.waves) {
      v.r += 560 * dt;
      v.life -= dt * 0.75;
    }
    this.waves = this.waves.filter((v) => v.life > 0);
    const waves = this.waves;
    const hv = this.hover;
    const hoverOn = hv.inside && !this.dragging && !o.compact;
    const push = (X, Y) => {
      let ox = 0;
      let oy = 0;
      for (let i = 0; i < waves.length; i++) {
        const v = waves[i];
        const ddx = X - v.x;
        const ddy = Y - v.y;
        const d = Math.sqrt(ddx * ddx + ddy * ddy) || 1;
        const band = 1 - Math.abs(d - v.r) / 46;
        if (band > 0) {
          const f = band * band * v.life * 18 * v.s;
          ox += ddx / d * f;
          oy += ddy / d * f;
        }
      }
      if (hoverOn) {
        const ddx = X - hv.x;
        const ddy = Y - hv.y;
        const d2 = ddx * ddx + ddy * ddy;
        if (d2 < 8100) {
          const d = Math.sqrt(d2) || 1;
          const k = 1 - d / 90;
          ox += ddx / d * k * k * 16;
          oy += ddy / d * k * k * 16;
        }
      }
      return [X + ox, Y + oy];
    };
    this.warp = this.cruising ? Math.min(1, this.warp + dt * 1.4) : Math.max(0, this.warp - dt * 1.15);
    const warp = this.warp * this.warp;
    const sizeScale = Math.max(0.6, Math.min(2.4, 1 + 0.18 * this.z));
    const near = [];
    const star = this.spr.star;
    const warping = warp > 0.015;
    const warpBuckets = [[], [], []];
    const warpL = warp * 0.2;
    for (const s of this.stars) {
      const cz = s.x * fx + s.y * fy + s.z * fz;
      if (cz < -0.3) continue;
      const k = 2 / (1 + cz);
      let X = W2 + (s.x * rx + s.y * ry + s.z * rz) * k * F;
      let Y = H2 - (s.x * ux + s.y * uy + s.z * uz) * k * F;
      if (X < -30 || X > w + 30 || Y < -30 || Y > h + 30) continue;
      [X, Y] = push(X, Y);
      const a = Math.min(1, s.a * (0.62 + 0.38 * Math.sin(t * s.ts + s.tw)) * look.starLift);
      if (warping) {
        const bIdx = a > 0.7 ? 2 : a > 0.4 ? 1 : 0;
        warpBuckets[bIdx].push(X, Y, X + (X - W2) * warpL, Y + (Y - H2) * warpL);
        continue;
      }
      const q = s.r * sizeScale;
      if (q > 1.7) {
        const sz = q * 6;
        g.globalAlpha = Math.min(1, a * 0.55 * look.halo);
        g.drawImage(star, X - sz / 2, Y - sz / 2, sz, sz);
        g.globalAlpha = 1;
        g.fillStyle = `rgba(${s.c},${a})`;
        g.beginPath();
        g.arc(X, Y, q * 0.45, 0, 6.283);
        g.fill();
      } else {
        g.fillStyle = `rgba(${s.c},${a})`;
        const qq = q * 1.5;
        g.fillRect(X - qq / 2, Y - qq / 2, qq, qq);
      }
      if (hoverOn && s.mag > 0.3 && near.length < 16) {
        const ddx = X - hv.x;
        const ddy = Y - hv.y;
        const d2 = ddx * ddx + ddy * ddy;
        if (d2 < 25600) near.push([X, Y, Math.sqrt(d2)]);
      }
    }
    if (warping) {
      const alphas = [0.28, 0.56, 0.88];
      const widths = [0.8, 1.05, 1.35];
      for (let b = 0; b < 3; b++) {
        const pts = warpBuckets[b];
        if (!pts.length) continue;
        g.strokeStyle = `rgba(225,236,255,${alphas[b]})`;
        g.lineWidth = widths[b];
        g.beginPath();
        for (let i = 0; i < pts.length; i += 4) {
          g.moveTo(pts[i], pts[i + 1]);
          g.lineTo(pts[i + 2], pts[i + 3]);
        }
        g.stroke();
      }
    }
    this.deepField(g, { w, h, W2, H2, F, t, maxDim, fx, fy, fz, rx, ry, rz, ux, uy, uz, push });
    g.lineWidth = 0.6;
    for (let i = 0; i < near.length; i++) {
      for (let j = i + 1; j < near.length; j++) {
        const ni = near[i];
        const nj = near[j];
        const ddx = ni[0] - nj[0];
        const ddy = ni[1] - nj[1];
        const d = Math.sqrt(ddx * ddx + ddy * ddy);
        if (d < 120) {
          const al = (1 - d / 120) * (1 - Math.max(ni[2], nj[2]) / 160) * 0.55;
          g.strokeStyle = `rgba(${acc},${al})`;
          g.beginPath();
          g.moveTo(ni[0], ni[1]);
          g.lineTo(nj[0], nj[1]);
          g.stroke();
        }
      }
    }
    for (const v of this.waves) {
      g.strokeStyle = `rgba(${acc},${v.life * v.life * 0.2 * v.s})`;
      g.lineWidth = 1;
      g.beginPath();
      g.arc(v.x, v.y, v.r, 0, 6.283);
      g.stroke();
    }
    if (!o.still && sp > 0 && now > this.nextMeteor) {
      const ang = Math.PI * 0.72 + Math.random() * 0.18;
      this.meteors.push({
        x: w * (0.25 + Math.random() * 0.8),
        y: -20 + Math.random() * h * 0.25,
        ang,
        v: 650 + Math.random() * 550,
        life: 1
      });
      this.nextMeteor = now + (5e3 + Math.random() * 9e3) / Math.max(0.3, sp);
    }
    for (const mt of this.meteors) {
      mt.x += Math.cos(mt.ang) * mt.v * dt;
      mt.y += Math.sin(mt.ang) * mt.v * dt;
      mt.life -= dt * 0.85;
      const tx = mt.x - Math.cos(mt.ang) * 170;
      const ty = mt.y - Math.sin(mt.ang) * 170;
      const grd = g.createLinearGradient(mt.x, mt.y, tx, ty);
      grd.addColorStop(0, `rgba(255,255,255,${Math.max(0, mt.life) * 0.85})`);
      grd.addColorStop(1, `rgba(${acc},0)`);
      g.strokeStyle = grd;
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(mt.x, mt.y);
      g.lineTo(tx, ty);
      g.stroke();
    }
    this.meteors = this.meteors.filter((mt) => mt.life > 0);
    g.globalCompositeOperation = "source-over";
  }
  /** Procedural 42-octave deep field: finer star fields and distant galaxies bloom as you zoom in. */
  deepField(g, v) {
    const { w, h, W2, H2, F, t, maxDim, fx, fy, fz, rx, ry, rz, ux, uy, uz, push } = v;
    const star = this.spr.star;
    const hd = Math.hypot(W2, H2);
    const alpha = 2 * Math.atan(hd / (2 * F));
    const gf = Math.max(0, Math.min(1, (0.95 - alpha) / 0.35));
    if (gf <= 0) return;
    const A = w / F;
    const sIdeal = A * Math.sqrt(h / w * 0.3 / (170 * this.o.density));
    const Ls = Math.log2(0.25 / sIdeal);
    const Lmax = Math.min(42, Math.floor(Ls + 1));
    const Lmin = Math.max(1, Math.ceil(Ls - 4));
    const box = [];
    for (let f = 0; f < 6; f++) box.push([Infinity, Infinity, -Infinity, -Infinity]);
    const sample = (dx, dy, dz) => {
      const axx = Math.abs(dx);
      const ayy = Math.abs(dy);
      const azz = Math.abs(dz);
      let f;
      let u;
      let vv;
      if (axx >= ayy && axx >= azz) {
        f = dx > 0 ? 0 : 1;
        u = dz / axx;
        vv = dy / axx;
      } else if (ayy >= azz) {
        f = dy > 0 ? 2 : 3;
        u = dx / ayy;
        vv = dz / ayy;
      } else {
        f = dz > 0 ? 4 : 5;
        u = dx / azz;
        vv = dy / azz;
      }
      const b = box[f];
      if (u < b[0]) b[0] = u;
      if (vv < b[1]) b[1] = vv;
      if (u > b[2]) b[2] = u;
      if (vv > b[3]) b[3] = vv;
    };
    sample(fx, fy, fz);
    for (const [ring, cnt] of [
      [1.05, 28],
      [0.65, 18],
      [0.3, 10]
    ]) {
      const ang = Math.min(1.5, alpha * ring);
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      for (let i = 0; i < cnt; i++) {
        const ph = i / cnt * 6.283185;
        const c1 = Math.cos(ph) * sa;
        const s1 = Math.sin(ph) * sa;
        sample(fx * ca + rx * c1 + ux * s1, fy * ca + ry * c1 + uy * s1, fz * ca + rz * c1 + uz * s1);
      }
    }
    for (let L = Lmin; L <= Lmax; L++) {
      const lf = Math.max(0, Math.min(1, Ls + 1 - L)) * Math.max(0, Math.min(1, L - (Ls - 4))) * gf;
      if (lf <= 0.01) continue;
      const s = 0.25 / Math.pow(2, L);
      const grow = Math.min(3.4, 1 + Math.max(0, Ls - L) * 0.32);
      for (let f = 0; f < 6; f++) {
        const b = box[f];
        if (b[0] > b[2]) continue;
        const i0 = Math.floor(Math.max(-1, b[0]) / s) - 1;
        const i1 = Math.floor(Math.min(1, b[2]) / s) + 1;
        const j0 = Math.floor(Math.max(-1, b[1]) / s) - 1;
        const j1 = Math.floor(Math.min(1, b[3]) / s) + 1;
        if ((i1 - i0 + 1) * (j1 - j0 + 1) > 7e3) continue;
        for (let i = i0; i <= i1; i++) {
          for (let j = j0; j <= j1; j++) {
            const hs = hash(f, L, i, j);
            const n1 = vnoise(f, L - 2, (i + 0.5) / 4, (j + 0.5) / 4);
            const n2 = vnoise(f, L - 4, (i + 0.5) / 16, (j + 0.5) / 16);
            const n = n1 * 0.55 + n2 * 0.45;
            if (hs / 4294967296 > 0.03 + 1.15 * n * n * n) continue;
            const r2 = rnd(hs, 1);
            const r3 = rnd(hs, 2);
            const uu = (i + r2) * s;
            const vv = (j + r3) * s;
            if (uu < -1 || uu > 1 || vv < -1 || vv > 1) continue;
            let dx;
            let dy;
            let dz;
            if (f === 0) {
              dx = 1;
              dy = vv;
              dz = uu;
            } else if (f === 1) {
              dx = -1;
              dy = vv;
              dz = uu;
            } else if (f === 2) {
              dx = uu;
              dy = 1;
              dz = vv;
            } else if (f === 3) {
              dx = uu;
              dy = -1;
              dz = vv;
            } else if (f === 4) {
              dx = uu;
              dy = vv;
              dz = 1;
            } else {
              dx = uu;
              dy = vv;
              dz = -1;
            }
            const inv = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);
            dx *= inv;
            dy *= inv;
            dz *= inv;
            const cz = dx * fx + dy * fy + dz * fz;
            if (cz <= 0) continue;
            const k = 2 / (1 + cz);
            let X = W2 + (dx * rx + dy * ry + dz * rz) * k * F;
            let Y = H2 - (dx * ux + dy * uy + dz * uz) * k * F;
            if (X < -40 || X > w + 40 || Y < -40 || Y > h + 40) continue;
            [X, Y] = push(X, Y);
            const r4 = rnd(hs, 3);
            const r5 = rnd(hs, 4);
            if (r5 > 0.993 && n > 0.55) {
              const G = Math.min(maxDim, s * F * k * 1.6);
              if (G > 4) {
                g.save();
                g.translate(X, Y);
                g.rotate(r2 * 3.1416);
                g.scale(1, 0.35 + r3 * 0.3);
                g.globalAlpha = Math.min(1, 0.3 * lf * this.look.nebula);
                g.drawImage(r4 > 0.5 ? this.spr.w : this.spr.v, -G, -G, G * 2, G * 2);
                g.restore();
                g.globalAlpha = 1;
              }
            }
            const a = (0.25 + 0.75 * r4) * lf * (0.65 + 0.35 * Math.sin(t * (0.5 + r5 * 2) + r2 * 6.283));
            const q = (0.55 + r5 * 0.9) * grow;
            const col = r3 < 0.2 ? "214,230,255" : r3 > 0.86 ? "255,238,214" : "255,255,255";
            if (q > 1.8) {
              const sz = q * 6;
              g.globalAlpha = Math.min(1, a * 0.5 * this.look.halo);
              g.drawImage(star, X - sz / 2, Y - sz / 2, sz, sz);
              g.globalAlpha = 1;
              g.fillStyle = `rgba(${col},${a})`;
              g.beginPath();
              g.arc(X, Y, q * 0.45, 0, 6.283);
              g.fill();
            } else {
              g.fillStyle = `rgba(${col},${a})`;
              const qq = q * 1.5;
              g.fillRect(X - qq / 2, Y - qq / 2, qq, qq);
            }
          }
        }
      }
    }
  }
};

// src/theme.ts
var PLUGIN_ID = "space";
var PLUGIN_LABEL = "Space";
var THEME_NAME = "space";
function isSpaceThemeName(name) {
  if (!name) return false;
  const normalized = name.replace(/-(light|dark)$/, "");
  return normalized === THEME_NAME || normalized.startsWith(`${THEME_NAME}-accent-`);
}
function extractThemeAccentSuffix(name) {
  if (!name) return null;
  const match = /-accent-([0-9a-f]{6})(?:-(?:light|dark))?$/i.exec(name);
  return match ? `#${match[1].toLowerCase()}` : null;
}
function rgbLuminance(r, g, b) {
  const lin = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
function foregroundOnAccent(hex) {
  const [r, g, b] = hexRgb(hex);
  const bgL = rgbLuminance(r, g, b);
  const darkInk = "#040714";
  const lightInk = "#f8faff";
  const darkL = rgbLuminance(4, 7, 20);
  const lightL = rgbLuminance(248, 250, 255);
  const contrastDark = (bgL + 0.05) / (darkL + 0.05);
  const contrastLight = (lightL + 0.05) / (bgL + 0.05);
  return contrastDark >= contrastLight ? darkInk : lightInk;
}
function liftInkForDark(hex) {
  const [r, g, b] = hexRgb(hex);
  if (rgbLuminance(r, g, b) >= 0.15) return hex;
  const lift = (c) => Math.min(255, Math.round(c + (255 - c) * 0.52));
  const toHex = (n) => n.toString(16).padStart(2, "0");
  return `#${toHex(lift(r))}${toHex(lift(g))}${toHex(lift(b))}`;
}
function darkenForLight(hex) {
  const [r, g, b] = hexRgb(hex);
  if (rgbLuminance(r, g, b) <= 0.155) return hex;
  let factor = 0.72;
  while (factor > 0.28) {
    const sr = Math.round(r * factor);
    const sg = Math.round(g * factor);
    const sb = Math.round(b * factor);
    if (rgbLuminance(sr, sg, sb) <= 0.155) break;
    factor -= 0.02;
  }
  const toHex = (n) => Math.max(0, Math.min(255, Math.round(n * factor))).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}
var SANS_STACK = "'Sora', 'Mona Sans', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif";
var MONO_STACK = "'JetBrains Mono', 'IBM Plex Mono', ui-monospace, 'SF Mono', 'Cascadia Mono', Consolas, monospace";
var SPACE_TYPOGRAPHY = {
  fontSans: SANS_STACK,
  fontMono: MONO_STACK,
  fontUrl: "https://fonts.googleapis.com/css2?family=Sora:wght@200;300;400;500&display=swap"
};
function buildDarkColors(accentHex) {
  const fgOnAccent = foregroundOnAccent(accentHex);
  return {
    background: "#02030a",
    foreground: "#f2f5fc",
    card: "#080c1e",
    cardForeground: "#f2f5fc",
    muted: "#0e142c",
    mutedForeground: "#9aa6c4",
    popover: "#060916",
    popoverForeground: "#f2f5fc",
    primary: accentHex,
    primaryForeground: fgOnAccent,
    secondary: "#101733",
    secondaryForeground: "#e8ecf6",
    accent: "#131b3a",
    accentForeground: "#f2f5fc",
    border: "#1c2547",
    input: "#222d54",
    ring: accentHex,
    midground: accentHex,
    midgroundForeground: fgOnAccent,
    composerRing: accentHex,
    destructive: "#ff6b7a",
    destructiveForeground: "#060812",
    sidebarBackground: "#03050e",
    sidebarBorder: "#151d3b",
    userBubble: "#101836",
    userBubbleBorder: "#233160"
  };
}
function buildLightColors(accentHex) {
  const deepAccent = darkenForLight(accentHex);
  return {
    background: "#eff3fa",
    foreground: "#0b1024",
    card: "#f8faff",
    cardForeground: "#0b1024",
    muted: "#e2e8f5",
    mutedForeground: "#4b5675",
    popover: "#ffffff",
    popoverForeground: "#0b1024",
    primary: deepAccent,
    primaryForeground: "#ffffff",
    secondary: "#e4eaf7",
    secondaryForeground: "#0b1024",
    accent: "#dce4f5",
    accentForeground: "#0b1024",
    border: "#cbd5ea",
    input: "#bcc8e2",
    ring: deepAccent,
    midground: deepAccent,
    midgroundForeground: "#ffffff",
    composerRing: deepAccent,
    destructive: "#c92a3e",
    destructiveForeground: "#ffffff",
    sidebarBackground: "#e8eef9",
    sidebarBorder: "#cbd5ea",
    userBubble: "#e1e9f8",
    userBubbleBorder: "#c4d1ec"
  };
}
function buildDarkTerminal(accentHex) {
  return {
    foreground: "#f2f5fc",
    cursor: accentHex,
    selectionBackground: `${accentHex}38`,
    black: "#050814",
    red: "#ff6b7a",
    green: "#6dffb0",
    yellow: "#ffd86b",
    blue: "#8fd3ff",
    magenta: "#b9a6ff",
    cyan: "#9effd8",
    white: "#d6def0",
    brightBlack: "#5e6b8f",
    brightRed: "#ff8f9b",
    brightGreen: "#9effc8",
    brightYellow: "#ffe599",
    brightBlue: "#b5e3ff",
    brightMagenta: "#d1c4ff",
    brightCyan: "#c2ffe7",
    brightWhite: "#ffffff"
  };
}
function buildLightTerminal(accentHex) {
  const deepAccent = darkenForLight(accentHex);
  return {
    foreground: "#0b1024",
    cursor: deepAccent,
    selectionBackground: `${deepAccent}26`,
    black: "#0b1024",
    red: "#c92a3e",
    green: "#137a4b",
    yellow: "#8f6200",
    blue: "#165d99",
    magenta: "#6538b5",
    cyan: "#0d7480",
    white: "#5b6685",
    brightBlack: "#424c6b",
    brightRed: "#e03e52",
    brightGreen: "#1a965d",
    brightYellow: "#ad7800",
    brightBlue: "#2176bd",
    brightMagenta: "#7c4dd1",
    brightCyan: "#138f9e",
    brightWhite: "#0b1024"
  };
}
var T = `:root:is([data-hermes-theme="${THEME_NAME}"], [data-hermes-theme^="${THEME_NAME}-accent-"], [data-hermes-theme="${THEME_NAME}-dark"], [data-hermes-theme="${THEME_NAME}-light"])`;
var P = `:root:root[data-shell='portal'][data-custom-skin]:is([data-hermes-theme="${THEME_NAME}"], [data-hermes-theme^="${THEME_NAME}-accent-"], [data-hermes-theme="${THEME_NAME}-dark"], [data-hermes-theme="${THEME_NAME}-light"])`;
var SPACE_CUSTOM_CSS = `
/* \u2550\u2550\u2550 Space \u2014 SDK token & variable styling (zero internal DOM selectors) \u2550\u2550\u2550 */

${T} {
  /* Soft Space geometry in Classic shell (9px..18px steps). */
  --radius-scalar: 1.15;
  --dt-font-kbd: ${MONO_STACK};
  --dt-input-inset: none;
}

${P} {
  /* Typography: Sora across display & body, preserving user's explicit Appearance font override if set. */
  --portal-font-display: var(--dt-font-chosen, 'Sora'), var(--dt-font-sans);
  --portal-font-body: var(--dt-font-chosen, 'Sora'), var(--dt-font-sans);
  --portal-weight-display: 300;
  --portal-weight-light: 200;
  --portal-weight-regular: 300;
  --portal-weight-medium: 400;
  --portal-weight-semibold: 500;
  --font-weight-normal: 300;
  --font-weight-medium: 400;

  /* Space's airy tracking on headlines and spaced uppercase signal captions. */
  --portal-tracking-title: -0.015em;
  --portal-tracking-overview: -0.015em;
  --portal-tracking-display: -0.01em;
  --portal-tracking-ui: 0.005em;
  --portal-tracking-chip: 0.08em;
  --portal-tracking-caption: 0.16em;
  --portal-sidebar-wordmark-tracking: 0.14em;
  --portal-type-display-sm-size: 1.05rem;
  --portal-sidebar-row-weight: 300;
  --portal-sidebar-action-weight: 400;

  /* Space's signature rounded glass geometry (9px rows, 12px inputs, 14px popovers, 18px cards, 22px panels). */
  --portal-radius-chip: 6px;
  --portal-radius-control: 9px;
  --portal-radius-card: 16px;
  --portal-radius-tile: 16px;
  --portal-radius-surface: 10px;
  --portal-radius-floating: 14px;
  --portal-radius-panel: 18px;
  --portal-radius-composer: 18px;
  --portal-radius-composer-control: 11px;
  --portal-radius-frame: 20px;
  --portal-radius-settings-link: 12px;
  --portal-radius-settings-nav-row: 9px;
  --portal-sidebar-machine-radius: 12px;
  --portal-sidebar-agent-radius: 14px;
  --portal-sidebar-popover-radius: 14px;
  --portal-sidebar-count-radius: 999px;

  /* Status tones matching Space's breathing activity indicators. */
  --portal-status-online: #6dffb0;
  --portal-status-attention: #ffd86b;
  --portal-status-error-ink: #ff6b7a;

  /* Deep cosmic elevation shadows. */
  --portal-shadow-floating: 0 20px 50px rgba(0, 0, 0, 0.62);
  --portal-shadow-composer: 0 18px 54px rgba(0, 0, 0, 0.42);
  --portal-shadow-workspace: 0 24px 72px rgba(0, 0, 0, 0.38);
  --portal-shadow-workspace-highlight: inset 0 1px 0 rgba(255, 255, 255, 0.07);
}
`;
function buildSpaceTheme(accentHex) {
  return {
    name: THEME_NAME,
    label: PLUGIN_LABEL,
    description: "Interactive 3D sky-sphere starfield and fractal deep field behind smoked glass, with Sora typography and lunar ambience",
    colors: buildLightColors(accentHex),
    darkColors: buildDarkColors(accentHex),
    typography: SPACE_TYPOGRAPHY,
    terminal: buildLightTerminal(accentHex),
    darkTerminal: buildDarkTerminal(accentHex),
    customCSS: SPACE_CUSTOM_CSS
  };
}

// src/backdrop.ts
var LAYER_ID = "space-backdrop";
var STYLE_ID = "space-backdrop-style";
var DYNAMIC_STYLE_ID = "space-dynamic-style";
var INTRO_ID = "space-intro";
var ROOT_ATTR = "data-space-theme";
var GLASS_ATTR = "data-space-glass";
var INTRO_ATTR = "data-space-intro";
var INTRO_DURATION_MS = 1650;
var INTRO_COOLDOWN_MS = 520;
var INTRO_HOST_SELECTOR = "[data-chat-surface]";
var HIDDEN_PANE_SELECTOR = "[data-pane-hidden]";
function chooseIntroHost(candidates) {
  const visible = candidates.filter((c) => !c.hidden);
  const pick = visible.find((c) => c.containsOrigin) ?? visible.find((c) => c.containsFocus) ?? visible.find((c) => c.primary) ?? visible[0];
  return pick ? pick.host : null;
}
function findIntroHost(origin) {
  if (typeof document === "undefined") return null;
  const active = document.activeElement;
  const candidates = [...document.querySelectorAll(INTRO_HOST_SELECTOR)].map((host3) => {
    const rect = host3.getBoundingClientRect();
    return {
      host: host3,
      hidden: Boolean(host3.closest(HIDDEN_PANE_SELECTOR)) || rect.width < 1 || rect.height < 1,
      containsOrigin: Boolean(origin && host3.contains(origin)),
      containsFocus: Boolean(active && active !== document.body && host3.contains(active)),
      primary: host3.dataset.sessionAnchor === "workspace"
    };
  });
  return chooseIntroHost(candidates);
}
var GLASS_PRESETS = {
  clear: { stageTint: "8%", focusTint: "18%", panelKeep: "42%", cardKeep: "52%" },
  balanced: { stageTint: "18%", focusTint: "32%", panelKeep: "58%", cardKeep: "68%" },
  deep: { stageTint: "38%", focusTint: "52%", panelKeep: "76%", cardKeep: "82%" }
};
var BACKDROP_CSS = `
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

/* Clear ONLY the React app root and shell wrapper \u2014 never Radix portals (body > div) such as Cmd+K or dialogs! */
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

/* Pure Space typography & geometry (ported directly from the original space.css):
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

${chatsCss(ROOT_ATTR)}
/* Space's signature glowing 1px vertical sidebar seam on hover (space.css:58-60). */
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

/* Replace Portal's red-yellow bottom spectrum strip on the command bar with Space's cosmic accent-to-violet glow. */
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
  animation: space-sp-greet 0.6s cubic-bezier(0.22, 1, 0.36, 1) both;
}
:root.dark[${ROOT_ATTR}][data-shell='portal'] [data-chat-landing='true'] [data-slot='composer-dock'][data-redesigned-composer]:not([data-popped-out])::before {
  color: rgba(236, 240, 250, 0.9);
  text-shadow: 0 2px 30px rgba(0, 0, 0, 0.8);
}
:root[${ROOT_ATTR}][data-shell='portal'] [data-chat-landing='true'] [data-slot='composer-dock'][data-redesigned-composer]:not([data-popped-out]):has(> .discovery-landing-greeting:not([data-moment]))::before {
  content: none;
}

@keyframes space-sp-greet {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: none; }
}

/* Space's accent-tinted frosted glass user bubbles (space.css:225). */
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

@keyframes space-sp-breathe {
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

#${LAYER_ID} > canvas.space-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  opacity: 0;
  transition: opacity 480ms cubic-bezier(0.2, 0.8, 0.2, 1);
}

#${LAYER_ID} > canvas.space-canvas[data-ready] {
  opacity: 1;
}

#${LAYER_ID} > .space-veil {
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
:root:not(.dark)[${ROOT_ATTR}] #${LAYER_ID} > .space-veil {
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
  animation: space-sp-intro-top 0.72s cubic-bezier(0.75, 0, 0.2, 1) 0.36s both;
}

#${INTRO_ID} > .sp-intro-top {
  top: 0;
}

#${INTRO_ID} > .sp-intro-bottom {
  bottom: 0;
  animation-name: space-sp-intro-bottom;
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
  animation: space-sp-intro-line 0.78s cubic-bezier(0.6, 0, 0.2, 1) 0.04s both;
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
  animation: space-sp-intro-bloom 1.05s cubic-bezier(0.2, 0.8, 0.2, 1) 0.36s both;
}

/* Beat 3: This pane's own UI materializes right after the shutters reveal open space (stays interactive the whole time). */
:root[${ROOT_ATTR}] [${INTRO_ATTR}] > :not(#${INTRO_ID}) {
  animation: space-sp-intro-ui 0.52s ease-out 0.76s both;
}

@keyframes space-sp-intro-line {
  0% { opacity: 0; transform: scaleX(0); }
  55% { opacity: 1; transform: scaleX(1); }
  100% { opacity: 0; transform: scaleX(1); }
}

@keyframes space-sp-intro-top {
  from { transform: translateY(0); }
  to { transform: translateY(-100%); }
}

@keyframes space-sp-intro-bottom {
  from { transform: translateY(0); }
  to { transform: translateY(100%); }
}

@keyframes space-sp-intro-bloom {
  from { opacity: 1; transform: scaleY(1.6) scaleX(1.1); }
  to { opacity: 0; transform: scale(1); }
}

@keyframes space-sp-intro-ui {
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
`;
var SpaceBackdropManager = class {
  ctx = null;
  layer = null;
  canvas = null;
  styleEl = null;
  dynamicStyleEl = null;
  introEl = null;
  introHost = null;
  clearIntroTimer = null;
  introFrame = 0;
  lastIntroAt = 0;
  field = null;
  reducedMotionQuery = null;
  offMotion = null;
  latest = null;
  principle = null;
  attach(ctx) {
    this.ctx = ctx;
  }
  isReducedMotion() {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  show(state) {
    this.latest = state;
    this.ensureMounted(state);
    this.applyDynamicTokens(state);
    const still = this.isReducedMotion();
    const options = {
      density: state.prefs.stars,
      speed: state.prefs.drift,
      accent: state.effectiveAccent,
      ambience: state.ambience,
      nebula: true,
      compact: state.compact,
      still
    };
    if (!this.field && this.canvas) {
      const g = this.canvas.getContext("2d");
      if (g) {
        this.field = new Starfield(this.canvas, g, options, {
          startLoop: (draw, fps) => createBudgetedLoop(draw, { fps, pauseWhenUnfocused: false }),
          addListener: (target, type, listener, opts) => this.ctx ? this.ctx.addEventListener(target, type, listener, opts) : (() => {
            target.addEventListener(type, listener, opts);
            return () => target.removeEventListener(type, listener, opts);
          })()
        });
        this.canvas.setAttribute("data-ready", "");
      }
    } else if (this.field) {
      this.field.update(options);
    }
  }
  /**
   * Play Aperture inside the active chat pane only. Host resolution waits two frames so a
   * New chat tab (Ctrl+T) targets the freshly mounted pane rather than the one being hidden.
   * `origin` is the element that triggered it (a clicked control), used to pick its own pane.
   */
  playIntro(force = true, origin = null) {
    if (this.isReducedMotion() || typeof document === "undefined" || typeof window === "undefined") return;
    const now = Date.now();
    if (!force && now - this.lastIntroAt < INTRO_COOLDOWN_MS) return;
    this.lastIntroAt = now;
    this.removeIntro();
    this.introFrame = window.requestAnimationFrame(() => {
      this.introFrame = window.requestAnimationFrame(() => {
        this.introFrame = 0;
        const host3 = findIntroHost(origin && origin.isConnected ? origin : null);
        if (host3) this.mountIntro(host3);
      });
    });
  }
  mountIntro(host3) {
    this.removeIntro();
    host3.setAttribute(INTRO_ATTR, "");
    const el = document.createElement("div");
    el.id = INTRO_ID;
    el.setAttribute("aria-hidden", "true");
    const bloom = document.createElement("i");
    bloom.className = "sp-intro-bloom";
    const top = document.createElement("i");
    top.className = "sp-intro-top";
    const bottom = document.createElement("i");
    bottom.className = "sp-intro-bottom";
    const line = document.createElement("i");
    line.className = "sp-intro-line";
    el.append(bloom, top, bottom, line);
    host3.appendChild(el);
    this.introEl = el;
    this.introHost = host3;
    const cleanup = () => this.removeIntro();
    if (this.ctx) {
      this.clearIntroTimer = this.ctx.setTimeout(cleanup, INTRO_DURATION_MS);
    } else {
      const id = window.setTimeout(cleanup, INTRO_DURATION_MS);
      this.clearIntroTimer = () => window.clearTimeout(id);
    }
  }
  removeIntro() {
    if (this.introFrame && typeof window !== "undefined") {
      window.cancelAnimationFrame(this.introFrame);
      this.introFrame = 0;
    }
    if (this.clearIntroTimer) {
      this.clearIntroTimer();
      this.clearIntroTimer = null;
    }
    if (this.introEl) {
      this.introEl.remove();
      this.introEl = null;
    }
    if (this.introHost) {
      this.introHost.removeAttribute(INTRO_ATTR);
      this.introHost = null;
    }
  }
  /** Pick a fresh Hermetic principle for the new-chat greeting (a new one per new chat). */
  rotatePrinciple() {
    this.principle = nextPrinciple(this.principle);
    this.applyPrinciple();
  }
  applyPrinciple() {
    if (typeof document === "undefined" || !this.principle) return;
    document.documentElement.style.setProperty(PRINCIPLE_VAR, principleCssValue(this.principle));
  }
  dive() {
    this.field?.dive();
  }
  cruise(on) {
    this.field?.cruise(on);
  }
  resetZoom() {
    this.field?.resetZoom();
  }
  ensureMounted(state) {
    if (!this.styleEl || !this.styleEl.isConnected) {
      this.styleEl = document.createElement("style");
      this.styleEl.id = STYLE_ID;
      this.styleEl.textContent = BACKDROP_CSS;
      document.head.appendChild(this.styleEl);
    }
    if (!this.dynamicStyleEl || !this.dynamicStyleEl.isConnected) {
      this.dynamicStyleEl = document.createElement("style");
      this.dynamicStyleEl.id = DYNAMIC_STYLE_ID;
      document.head.appendChild(this.dynamicStyleEl);
    }
    if (!this.layer || !this.layer.isConnected) {
      const layer = document.createElement("div");
      layer.id = LAYER_ID;
      layer.setAttribute("aria-hidden", "true");
      const canvas = document.createElement("canvas");
      canvas.className = "space-canvas";
      const veil = document.createElement("div");
      veil.className = "space-veil";
      layer.append(canvas, veil);
      document.body.prepend(layer);
      this.layer = layer;
      this.canvas = canvas;
      if (typeof window !== "undefined" && window.matchMedia) {
        this.reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
        const onMotionChange = () => {
          if (this.latest) this.show(this.latest);
        };
        this.offMotion = this.ctx ? this.ctx.addEventListener(this.reducedMotionQuery, "change", onMotionChange) : (() => {
          this.reducedMotionQuery.addEventListener("change", onMotionChange);
          return () => this.reducedMotionQuery?.removeEventListener("change", onMotionChange);
        })();
      }
    }
    document.documentElement.setAttribute(ROOT_ATTR, "");
    document.documentElement.setAttribute(GLASS_ATTR, state.prefs.glass);
    if (!this.principle) this.principle = nextPrinciple();
    this.applyPrinciple();
  }
  applyDynamicTokens(state) {
    if (!this.dynamicStyleEl) return;
    const preset = GLASS_PRESETS[state.prefs.glass] ?? GLASS_PRESETS.balanced;
    const accent = state.effectiveAccent;
    const fg = foregroundOnAccent(accent);
    const darkInk = liftInkForDark(accent);
    const lightAccent = darkenForLight(accent);
    document.documentElement.setAttribute(GLASS_ATTR, state.prefs.glass);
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
}`;
  }
  hide() {
    this.removeIntro();
    if (this.field) {
      this.field.destroy();
      this.field = null;
    }
    if (this.offMotion) {
      this.offMotion();
      this.offMotion = null;
    }
    this.reducedMotionQuery = null;
    if (this.layer) {
      this.layer.remove();
      this.layer = null;
    }
    this.canvas = null;
    if (this.styleEl) {
      this.styleEl.remove();
      this.styleEl = null;
    }
    if (this.dynamicStyleEl) {
      this.dynamicStyleEl.remove();
      this.dynamicStyleEl = null;
    }
    if (typeof document !== "undefined") {
      document.documentElement.removeAttribute(ROOT_ATTR);
      document.documentElement.removeAttribute(GLASS_ATTR);
      document.documentElement.style.removeProperty(PRINCIPLE_VAR);
      delete document.documentElement.dataset.spaceFieldGrab;
    }
    this.latest = null;
  }
};
var spaceBackdrop = new SpaceBackdropManager();

// src/sky.ts
var SYNODIC_DAYS = 29.530588853;
var NEW_MOON_EPOCH_UTC = Date.UTC(2e3, 0, 6, 18, 14);
var PHASES = [
  [1.84, "New moon"],
  [5.53, "Waxing crescent"],
  [9.22, "First quarter"],
  [12.91, "Waxing gibbous"],
  [16.61, "Full moon"],
  [20.3, "Waning gibbous"],
  [23.99, "Last quarter"],
  [27.68, "Waning crescent"],
  [99, "New moon"]
];
function moonPhase(ms) {
  const ageDays = ((ms - NEW_MOON_EPOCH_UTC) / 864e5 % SYNODIC_DAYS + SYNODIC_DAYS) % SYNODIC_DAYS;
  const pct = Math.round((1 - Math.cos(2 * Math.PI * ageDays / SYNODIC_DAYS)) / 2 * 100);
  const match = PHASES.find(([limit]) => ageDays < limit);
  return {
    name: match ? match[1] : "New moon",
    pct,
    ageDays
  };
}
function moonAmbience(ms) {
  return moonPhase(ms).pct / 100;
}

// src/prefs.ts
var NOUS_BLUE_HEX = "#0000f2";
var QUICKSILVER_HEX = "#dce6f7";
var SPACE_ACCENTS = [
  ["Nous Blue", NOUS_BLUE_HEX],
  ["Cobalt Star", "#2979ff"],
  ["Sky", "#8fd3ff"],
  ["Electric Cyan", "#00e5ff"],
  ["Mint", "#9effd8"],
  ["Neon Green", "#39ff14"],
  ["Acid Lime", "#b7ff00"],
  ["Neon Yellow", "#f5ff00"],
  ["Golden Yellow", "#ffd447"],
  ["Solar Yellow", "#f0cf29"],
  ["Amber", "#ffd29a"],
  ["Burnished Gold", "#c68b12"],
  ["Antiqued Gold", "#a6740e"],
  ["Solar Flare", "#ff5e00"],
  ["Supernova Coral", "#ff6b6b"],
  ["Crimson Pulse", "#ff1744"],
  ["Scarlet Red", "#d61118"],
  ["Rose Quartz", "#ff85c0"],
  ["Nebula Magenta", "#ff2bd6"],
  ["Violet", "#b9a6ff"],
  ["Ultraviolet", "#7b2fff"],
  ["Quicksilver", QUICKSILVER_HEX]
];
var GLASS_LEVELS = [
  ["clear", "Clear"],
  ["balanced", "Balanced"],
  ["deep", "Deep"]
];
var FIELD_RANGE = {
  stars: [0.3, 2.2],
  drift: [0, 3],
  ambience: [0, 1]
};
var DEFAULT_PREFS = {
  accent: SPACE_ACCENTS[0][1],
  stars: 1,
  drift: 1,
  ambience: 0.5,
  ambienceOverride: false,
  glass: "balanced",
  warpOnActivity: true,
  introOnActivate: true,
  statusbarMoon: true,
  chatsFolded: false
};
var STORAGE_KEY = "prefs.v1";
var clamp = (value, [min, max], fallback) => typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value * 100) / 100)) : fallback;
var isHexColor = (value) => typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value);
var isGlassDepth = (value) => value === "clear" || value === "balanced" || value === "deep";
function sanitizePrefs(raw) {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_PREFS };
  }
  const v = raw;
  const rawAccent = isHexColor(v.accent) ? v.accent.toLowerCase() : DEFAULT_PREFS.accent;
  const accent = rawAccent === "#4a84fe" ? NOUS_BLUE_HEX : rawAccent;
  return {
    accent,
    stars: clamp(v.stars, FIELD_RANGE.stars, DEFAULT_PREFS.stars),
    drift: clamp(v.drift, FIELD_RANGE.drift, DEFAULT_PREFS.drift),
    ambience: clamp(v.ambience, FIELD_RANGE.ambience, DEFAULT_PREFS.ambience),
    ambienceOverride: v.ambienceOverride === true,
    glass: isGlassDepth(v.glass) ? v.glass : DEFAULT_PREFS.glass,
    warpOnActivity: typeof v.warpOnActivity === "boolean" ? v.warpOnActivity : DEFAULT_PREFS.warpOnActivity,
    introOnActivate: typeof v.introOnActivate === "boolean" ? v.introOnActivate : DEFAULT_PREFS.introOnActivate,
    statusbarMoon: typeof v.statusbarMoon === "boolean" ? v.statusbarMoon : DEFAULT_PREFS.statusbarMoon,
    chatsFolded: typeof v.chatsFolded === "boolean" ? v.chatsFolded : DEFAULT_PREFS.chatsFolded
  };
}
var currentPrefs = { ...DEFAULT_PREFS };
var boundStorage = null;
var listeners = /* @__PURE__ */ new Set();
function emit() {
  for (const listener of listeners) {
    listener();
  }
}
function bindPrefsStorage(storage) {
  boundStorage = storage;
  try {
    const stored = storage.get(STORAGE_KEY, null);
    currentPrefs = sanitizePrefs(stored);
  } catch {
    currentPrefs = { ...DEFAULT_PREFS };
  }
  emit();
}
function getPrefs() {
  return currentPrefs;
}
function updatePrefs(patch) {
  currentPrefs = sanitizePrefs({ ...currentPrefs, ...patch });
  if (boundStorage) {
    try {
      boundStorage.set(STORAGE_KEY, currentPrefs);
    } catch {
    }
  }
  emit();
  return currentPrefs;
}
function resetPrefs() {
  return updatePrefs({ ...DEFAULT_PREFS });
}
function subscribePrefs(listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
function resolveAmbience(prefs, nowMs = Date.now()) {
  return prefs.ambienceOverride ? prefs.ambience : moonAmbience(nowMs);
}

// src/ui.tsx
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
} from "@hermes/plugin-sdk";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
function useSpacePrefs() {
  return useSyncExternalStore(subscribePrefs, getPrefs, getPrefs);
}
function useLiveMoon() {
  const [moon, setMoon] = useState(() => moonPhase(Date.now()));
  useEffect(() => {
    setMoon(moonPhase(Date.now()));
    const id = window.setInterval(() => setMoon(moonPhase(Date.now())), 6e5);
    return () => window.clearInterval(id);
  }, []);
  return moon;
}
function useActiveSpaceState() {
  const { theme, themeName, resolvedMode, setTheme, setMode } = useTheme();
  const prefs = useSpacePrefs();
  const accentOverride = $accentOverride ? useValue($accentOverride) : null;
  const active = isSpaceThemeName(theme?.name) || isSpaceThemeName(themeName);
  const suffixAccent = extractThemeAccentSuffix(themeName) || extractThemeAccentSuffix(theme?.name);
  const effectiveAccent = accentOverride || suffixAccent || prefs.accent;
  return {
    active,
    effectiveAccent,
    resolvedMode: resolvedMode === "light" ? "light" : "dark",
    setTheme,
    setMode
  };
}
function selectSpaceAccent(hex) {
  haptic?.("tap");
  updatePrefs({ accent: hex });
  if (typeof setAccentOverride === "function") {
    setAccentOverride(null);
  }
  window.setTimeout(() => {
    if (isSpaceThemeName(document.documentElement.dataset.hermesTheme)) {
      requestTheme(THEME_NAME);
    }
  }, 24);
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
}) {
  return /* @__PURE__ */ jsxs(
    "label",
    {
      "data-space-ui": "",
      style: {
        display: "grid",
        gridTemplateColumns: "76px 1fr 48px",
        alignItems: "center",
        gap: 10,
        fontSize: "0.8125rem",
        color: disabled ? "var(--ui-text-tertiary)" : "var(--ui-text-secondary)"
      },
      children: [
        /* @__PURE__ */ jsx("span", { children: label }),
        /* @__PURE__ */ jsx(
          "input",
          {
            "aria-label": label,
            disabled,
            max,
            min,
            onChange: (e) => onChange(Number(e.target.value)),
            step,
            style: {
              width: "100%",
              accentColor: "var(--ui-accent)",
              cursor: disabled ? "default" : "pointer",
              opacity: disabled ? 0.45 : 1
            },
            type: "range",
            value
          }
        ),
        /* @__PURE__ */ jsx(
          "output",
          {
            style: {
              textAlign: "right",
              fontVariantNumeric: "tabular-nums",
              fontSize: "0.75rem",
              color: "var(--ui-text-tertiary)"
            },
            children: display
          }
        )
      ]
    }
  );
}
function SpaceControls({ showExtended }) {
  const prefs = useSpacePrefs();
  const moon = useLiveMoon();
  const ambience = resolveAmbience(prefs);
  return /* @__PURE__ */ jsxs("div", { "data-space-ui": "", style: { display: "flex", flexDirection: "column", gap: 14 }, children: [
    /* @__PURE__ */ jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 8 }, children: [
      /* @__PURE__ */ jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }, children: [
        /* @__PURE__ */ jsx("span", { style: { fontSize: "0.8125rem", color: "var(--ui-text-secondary)", flexShrink: 0 }, children: "Accent" }),
        /* @__PURE__ */ jsx(
          "span",
          {
            style: {
              fontSize: "0.75rem",
              color: "var(--ui-text-tertiary)",
              fontVariantNumeric: "tabular-nums"
            },
            children: SPACE_ACCENTS.find(([, hex]) => hex.toLowerCase() === prefs.accent.toLowerCase())?.[0] ?? prefs.accent
          }
        )
      ] }),
      /* @__PURE__ */ jsx(
        "div",
        {
          "aria-label": "Space accent",
          role: "radiogroup",
          style: { display: "flex", alignItems: "center", flexWrap: "wrap", gap: 6 },
          children: SPACE_ACCENTS.map(([name, hex]) => {
            const selected = prefs.accent.toLowerCase() === hex.toLowerCase();
            const isQuicksilver = hex.toLowerCase() === QUICKSILVER_HEX;
            const fill = isQuicksilver ? "radial-gradient(circle at 32% 28%, #ffffff 0%, #dce6f7 56%, #9cb2d8 100%)" : hex;
            const shadow = selected ? isQuicksilver ? "0 0 14px rgba(232, 240, 255, 0.92)" : `0 0 12px ${hex}` : isQuicksilver ? "0 0 8px rgba(220, 230, 247, 0.48)" : "none";
            return /* @__PURE__ */ jsx(
              "button",
              {
                "aria-checked": selected,
                "aria-label": name,
                onClick: () => selectSpaceAccent(hex),
                role: "radio",
                style: {
                  width: 22,
                  height: 22,
                  flexShrink: 0,
                  borderRadius: "999px",
                  background: fill,
                  border: selected ? "2px solid var(--ui-text-primary)" : "1px solid var(--ui-stroke-secondary)",
                  boxShadow: shadow,
                  cursor: "pointer",
                  padding: 0,
                  transition: "transform 140ms ease, box-shadow 140ms ease",
                  transform: selected ? "scale(1.1)" : "scale(1)"
                },
                title: `${name} (${hex})`,
                type: "button"
              },
              hex
            );
          })
        }
      )
    ] }),
    /* @__PURE__ */ jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 10 }, children: [
      /* @__PURE__ */ jsx(
        RangeRow,
        {
          display: `${prefs.stars.toFixed(1)}\xD7`,
          label: "Stars",
          max: FIELD_RANGE.stars[1],
          min: FIELD_RANGE.stars[0],
          onChange: (stars) => updatePrefs({ stars }),
          step: 0.1,
          value: prefs.stars
        }
      ),
      /* @__PURE__ */ jsx(
        RangeRow,
        {
          display: prefs.drift === 0 ? "Still" : `${prefs.drift.toFixed(1)}\xD7`,
          label: "Drift",
          max: FIELD_RANGE.drift[1],
          min: FIELD_RANGE.drift[0],
          onChange: (drift) => updatePrefs({ drift }),
          step: 0.1,
          value: prefs.drift
        }
      ),
      /* @__PURE__ */ jsx(
        RangeRow,
        {
          disabled: !prefs.ambienceOverride,
          display: `${Math.round(ambience * 100)}%`,
          label: "Ambience",
          max: FIELD_RANGE.ambience[1],
          min: FIELD_RANGE.ambience[0],
          onChange: (next) => updatePrefs({ ambience: next }),
          step: 0.01,
          value: ambience
        }
      )
    ] }),
    /* @__PURE__ */ jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }, children: [
      /* @__PURE__ */ jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 2 }, children: [
        /* @__PURE__ */ jsx("span", { style: { fontSize: "0.8125rem", color: "var(--ui-text-secondary)" }, children: "Manual ambience" }),
        /* @__PURE__ */ jsx("span", { style: { fontSize: "0.75rem", color: "var(--ui-text-tertiary)" }, children: prefs.ambienceOverride ? "Custom sky glow" : `Following ${moon.name.toLowerCase()} (${moon.pct}% lit)` })
      ] }),
      /* @__PURE__ */ jsx(
        Switch,
        {
          "aria-label": "Manually override moon ambience",
          checked: prefs.ambienceOverride,
          onCheckedChange: (checked) => updatePrefs(
            checked ? { ambienceOverride: true, ambience: moon.pct / 100 } : { ambienceOverride: false }
          )
        }
      )
    ] }),
    /* @__PURE__ */ jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }, children: [
      /* @__PURE__ */ jsx("span", { style: { fontSize: "0.8125rem", color: "var(--ui-text-secondary)" }, children: "Glass" }),
      /* @__PURE__ */ jsx("div", { style: { display: "flex", gap: 6 }, children: GLASS_LEVELS.map(([id, label]) => /* @__PURE__ */ jsx(
        Button,
        {
          onClick: () => {
            haptic?.("tap");
            updatePrefs({ glass: id });
          },
          size: "sm",
          variant: prefs.glass === id ? "default" : "secondary",
          children: label
        },
        id
      )) })
    ] }),
    showExtended ? /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsx(
        "div",
        {
          style: {
            height: 1,
            background: "var(--ui-stroke-secondary)",
            opacity: 0.5,
            margin: "2px 0"
          }
        }
      ),
      /* @__PURE__ */ jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }, children: [
        /* @__PURE__ */ jsx("span", { style: { fontSize: "0.8125rem", color: "var(--ui-text-secondary)" }, children: "Dive on message send" }),
        /* @__PURE__ */ jsx(
          Switch,
          {
            "aria-label": "Dive on message send",
            checked: prefs.warpOnActivity,
            onCheckedChange: (warpOnActivity) => updatePrefs({ warpOnActivity })
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }, children: [
        /* @__PURE__ */ jsx("span", { style: { fontSize: "0.8125rem", color: "var(--ui-text-secondary)" }, children: "Aperture on new chat" }),
        /* @__PURE__ */ jsx(
          Switch,
          {
            "aria-label": "Play Aperture shutter intro on new chat",
            checked: prefs.introOnActivate,
            onCheckedChange: (introOnActivate) => updatePrefs({ introOnActivate })
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }, children: [
        /* @__PURE__ */ jsx("span", { style: { fontSize: "0.8125rem", color: "var(--ui-text-secondary)" }, children: "Statusbar moon pill" }),
        /* @__PURE__ */ jsx(
          Switch,
          {
            "aria-label": "Show lunar ambience readout in statusbar",
            checked: prefs.statusbarMoon,
            onCheckedChange: (statusbarMoon) => updatePrefs({ statusbarMoon })
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("div", { style: { display: "flex", flexWrap: "wrap", gap: 8, paddingTop: 4 }, children: [
        /* @__PURE__ */ jsx(
          Button,
          {
            onClick: () => {
              haptic?.("tap");
              spaceBackdrop.dive();
            },
            size: "sm",
            variant: "secondary",
            children: "Dive"
          }
        ),
        /* @__PURE__ */ jsx(
          Button,
          {
            onClick: () => {
              haptic?.("tap");
              spaceBackdrop.resetZoom();
            },
            size: "sm",
            variant: "secondary",
            children: "Reset zoom"
          }
        ),
        /* @__PURE__ */ jsx(
          Button,
          {
            onClick: () => {
              haptic?.("tap");
              spaceBackdrop.playIntro();
            },
            size: "sm",
            variant: "secondary",
            children: "Replay intro"
          }
        ),
        /* @__PURE__ */ jsx(
          Button,
          {
            onClick: () => {
              haptic?.("tap");
              resetPrefs();
              if (typeof setAccentOverride === "function") setAccentOverride(null);
            },
            size: "sm",
            variant: "ghost",
            children: "Reset defaults"
          }
        )
      ] })
    ] }) : null
  ] });
}
function SpaceAppearanceCard() {
  const { active, resolvedMode, setTheme, setMode } = useActiveSpaceState();
  const moon = useLiveMoon();
  return /* @__PURE__ */ jsxs(
    "div",
    {
      "data-space-ui": "",
      style: {
        display: "flex",
        flexDirection: "column",
        gap: 12,
        padding: "12px 0"
      },
      children: [
        /* @__PURE__ */ jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }, children: [
          /* @__PURE__ */ jsxs("div", { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }, children: [
            /* @__PURE__ */ jsx("span", { style: { fontWeight: 600, fontSize: "0.875rem", color: "var(--ui-text-primary)" }, children: "Space" }),
            /* @__PURE__ */ jsxs(Badge, { variant: "secondary", children: [
              moon.name,
              " \xB7 ",
              moon.pct,
              "%"
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { style: { display: "flex", alignItems: "center", gap: 6 }, children: [
            active && resolvedMode === "light" ? /* @__PURE__ */ jsx(
              Button,
              {
                onClick: () => {
                  haptic?.("tap");
                  setMode("dark");
                },
                size: "sm",
                variant: "secondary",
                children: "Dark mode"
              }
            ) : null,
            active ? /* @__PURE__ */ jsx(
              Button,
              {
                onClick: () => {
                  haptic?.("tap");
                  spaceBackdrop.dive();
                },
                size: "sm",
                variant: "secondary",
                children: "Dive"
              }
            ) : /* @__PURE__ */ jsx(
              Button,
              {
                onClick: () => {
                  haptic?.("tap");
                  setTheme(THEME_NAME);
                },
                size: "sm",
                variant: "secondary",
                children: "Apply"
              }
            )
          ] })
        ] }),
        active ? /* @__PURE__ */ jsx(SpaceControls, { showExtended: false }) : null
      ]
    }
  );
}
function SpaceSettingsPage() {
  const { active, resolvedMode, setTheme, setMode } = useActiveSpaceState();
  const moon = useLiveMoon();
  return /* @__PURE__ */ jsxs(
    "div",
    {
      "data-space-ui": "",
      style: {
        display: "flex",
        flexDirection: "column",
        gap: 18,
        maxWidth: 560,
        padding: "8px 4px"
      },
      children: [
        /* @__PURE__ */ jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }, children: [
          /* @__PURE__ */ jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 4 }, children: [
            /* @__PURE__ */ jsxs("div", { style: { display: "flex", alignItems: "center", gap: 8 }, children: [
              /* @__PURE__ */ jsx("span", { style: { fontWeight: 600, fontSize: "1rem", color: "var(--ui-text-primary)" }, children: "Space" }),
              /* @__PURE__ */ jsx(Badge, { variant: active ? "default" : "secondary", children: active ? "Active" : "Inactive" })
            ] }),
            /* @__PURE__ */ jsxs("span", { style: { fontSize: "0.75rem", color: "var(--ui-text-tertiary)" }, children: [
              moon.name,
              " \xB7 ",
              moon.pct,
              "% illuminated"
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { style: { display: "flex", gap: 8 }, children: [
            resolvedMode === "light" ? /* @__PURE__ */ jsx(
              Button,
              {
                onClick: () => {
                  haptic?.("tap");
                  setMode("dark");
                },
                size: "sm",
                variant: "secondary",
                children: "Switch to Dark"
              }
            ) : null,
            !active ? /* @__PURE__ */ jsx(
              Button,
              {
                onClick: () => {
                  haptic?.("tap");
                  setTheme(THEME_NAME);
                },
                size: "sm",
                variant: "default",
                children: "Apply theme"
              }
            ) : null
          ] })
        ] }),
        /* @__PURE__ */ jsx(SpaceControls, { showExtended: true }),
        /* @__PURE__ */ jsx(
          "div",
          {
            style: {
              fontSize: "0.75rem",
              color: "var(--ui-text-tertiary)",
              lineHeight: 1.5,
              paddingTop: 4
            },
            children: "Drag open sky to orbit \xB7 Scroll open sky to zoom deep field \xB7 Click for ripple \xB7 Double-click to reset \xB7 Hold Alt to orbit or zoom anywhere"
          }
        )
      ]
    }
  );
}
function SpaceStatusbarPill() {
  const prefs = useSpacePrefs();
  const moon = useLiveMoon();
  const { active } = useActiveSpaceState();
  if (!active || !prefs.statusbarMoon) return null;
  const pctLabel = prefs.ambienceOverride ? `${Math.round(prefs.ambience * 100)}% sky` : `${moon.name} \xB7 ${moon.pct}% lit`;
  return /* @__PURE__ */ jsxs(
    "button",
    {
      onClick: () => {
        haptic?.("tap");
        host?.navigate?.("/settings");
      },
      style: {
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        background: "transparent",
        border: 0,
        padding: "0 6px",
        height: "100%",
        color: "var(--ui-text-secondary)",
        fontFamily: "inherit",
        fontSize: "0.6875rem",
        fontWeight: 300,
        cursor: "pointer"
      },
      title: "Space lunar ambience \u2014 click to open Settings",
      type: "button",
      children: [
        /* @__PURE__ */ jsx(
          "span",
          {
            "aria-hidden": "true",
            style: {
              width: 5,
              height: 5,
              borderRadius: "50%",
              background: "var(--sp-accent, #0000f2)",
              boxShadow: "0 0 8px var(--sp-accent, #0000f2)",
              animation: "space-sp-breathe 3s ease-in-out infinite",
              flexShrink: 0
            }
          }
        ),
        /* @__PURE__ */ jsxs("span", { children: [
          "Space \xB7 ",
          pctLabel
        ] })
      ]
    }
  );
}

// src/plugin.tsx
import { jsx as jsx2 } from "react/jsx-runtime";
var NON_CHAT_PATH_RE = /^\/(settings|command-center|session-import|connections|capabilities|messaging|webhooks|artifacts|cron|inbox|profiles|agents|starmap|design-system)(\/|$)/;
var EXPLICIT_NEW_CHAT_ARIA_RE = /^new (chat|session)( tab)?$/i;
var BOOT_QUIET_MS = 1200;
function currentHashPathname() {
  if (typeof window === "undefined") return "/";
  const raw = window.location.hash.startsWith("#") ? window.location.hash.slice(1) : window.location.hash;
  const pathname = (raw.split("?")[0] || "/").trim();
  return pathname.startsWith("/") ? pathname : `/${pathname}`;
}
function shouldPlayApertureOnSessionTransition(params) {
  if (!params.active || !params.introEnabled || params.busy) return false;
  if (params.now < params.bootQuietUntil) return false;
  if (NON_CHAT_PATH_RE.test(params.pathname)) return false;
  return params.prevStoredId !== null && params.nextStoredId === null;
}
function isExplicitNewChatTarget(target) {
  if (typeof Element === "undefined" || !(target instanceof Element)) return false;
  if (target.closest(".portal-new-session-main, .new-session-option, .portal-session-tab button")) {
    return true;
  }
  const button = target.closest('button, [role="menuitem"], [role="option"]');
  if (!button) return false;
  const label = (button.getAttribute("aria-label") || "").trim();
  return EXPLICIT_NEW_CHAT_ARIA_RE.test(label);
}
function startBackdropSync(ctx) {
  if (typeof document === "undefined") return () => {
  };
  const root = document.documentElement;
  const cleanups = [];
  let rafId = 0;
  let prevBusy = Boolean(host2?.state?.busy?.get?.());
  let lastStoredSessionId = host2?.state?.focusedStoredSessionId?.get?.() ?? null;
  const bootQuietUntil = Date.now() + BOOT_QUIET_MS;
  const isActive = () => isSpaceThemeName(root.dataset.hermesTheme);
  const handleStoredSessionTransition = () => {
    const nextStoredId = host2?.state?.focusedStoredSessionId?.get?.() ?? null;
    const prevStoredId = lastStoredSessionId;
    lastStoredSessionId = nextStoredId;
    if (isActive() && prevStoredId !== null && nextStoredId === null) {
      spaceBackdrop.rotatePrinciple();
    }
    if (shouldPlayApertureOnSessionTransition({
      active: isActive(),
      introEnabled: getPrefs().introOnActivate,
      prevStoredId,
      nextStoredId,
      pathname: currentHashPathname(),
      busy: Boolean(host2?.state?.busy?.get?.()),
      now: Date.now(),
      bootQuietUntil
    })) {
      spaceBackdrop.playIntro(false);
    }
  };
  const syncBackdrop = () => {
    rafId = 0;
    const painted = root.dataset.hermesTheme ?? "";
    if (!isSpaceThemeName(painted)) {
      spaceBackdrop.cruise(false);
      spaceBackdrop.hide();
      paintChats(null);
      return;
    }
    paintChats(getPrefs().chatsFolded);
    const prefs = getPrefs();
    const override = $accentOverride2?.get?.() ?? null;
    const suffix = extractThemeAccentSuffix(painted);
    const effectiveAccent = override || suffix || prefs.accent;
    const compact = Boolean(host2?.state?.viewport?.get?.()?.narrow);
    spaceBackdrop.show({
      prefs,
      ambience: resolveAmbience(prefs),
      effectiveAccent,
      compact
    });
  };
  const scheduleSync = () => {
    if (!rafId && typeof window !== "undefined") {
      rafId = window.requestAnimationFrame(syncBackdrop);
    }
  };
  const syncActivity = () => {
    const prefs = getPrefs();
    const active = isActive();
    const busy = Boolean(host2?.state?.busy?.get?.());
    const started = busy && !prevBusy;
    prevBusy = busy;
    if (active && prefs.warpOnActivity && started) {
      spaceBackdrop.dive();
    }
  };
  const observer = new MutationObserver(scheduleSync);
  observer.observe(root, {
    attributes: true,
    attributeFilter: ["data-hermes-theme", "data-portal-accent", "data-shell", "class"]
  });
  cleanups.push(() => observer.disconnect());
  if (typeof document !== "undefined" && document.body) {
    let chatsRaf = 0;
    const chatsObserver = new MutationObserver(() => {
      if (chatsRaf || !isActive()) return;
      chatsRaf = window.requestAnimationFrame(() => {
        chatsRaf = 0;
        if (isActive()) paintChats(getPrefs().chatsFolded);
      });
    });
    chatsObserver.observe(document.body, { childList: true, subtree: true });
    cleanups.push(() => {
      chatsObserver.disconnect();
      if (chatsRaf) window.cancelAnimationFrame(chatsRaf);
    });
  }
  cleanups.push(
    subscribePrefs(() => {
      syncBackdrop();
    })
  );
  if ($accentOverride2?.subscribe) {
    cleanups.push($accentOverride2.subscribe(scheduleSync));
  }
  if (host2?.state?.viewport?.subscribe) {
    cleanups.push(host2.state.viewport.subscribe(scheduleSync));
  }
  if (host2?.state?.busy?.subscribe) {
    cleanups.push(host2.state.busy.subscribe(syncActivity));
  }
  if (host2?.state?.focusedStoredSessionId?.subscribe) {
    cleanups.push(host2.state.focusedStoredSessionId.subscribe(handleStoredSessionTransition));
  }
  if (typeof window !== "undefined") {
    const onExplicitNewSession = () => {
      if (isActive()) spaceBackdrop.rotatePrinciple();
      if (isActive() && getPrefs().introOnActivate) {
        spaceBackdrop.playIntro(false);
      }
    };
    const onWindowClick = (event) => {
      if (isActive() && onChatsHeader(event)) {
        event.preventDefault();
        event.stopPropagation();
        updatePrefs({ chatsFolded: !getPrefs().chatsFolded });
        return;
      }
      if (!isActive() || !isExplicitNewChatTarget(event.target)) return;
      spaceBackdrop.rotatePrinciple();
      if (getPrefs().introOnActivate) {
        spaceBackdrop.playIntro(false, event.target instanceof Element ? event.target : null);
      }
    };
    const onWindowKeyDown = (event) => {
      if (!(event instanceof KeyboardEvent)) return;
      if (!isActive()) return;
      if (event.altKey || event.shiftKey || !(event.ctrlKey || event.metaKey)) return;
      const key = event.key.toLowerCase();
      if (key === "n" && currentHashPathname() !== "/agents" || key === "t") {
        spaceBackdrop.rotatePrinciple();
        if (getPrefs().introOnActivate) spaceBackdrop.playIntro(false);
      }
    };
    cleanups.push(ctx.addEventListener(window, "hermes:new-session-shortcut", onExplicitNewSession));
    cleanups.push(ctx.addEventListener(window, "click", onWindowClick, true));
    cleanups.push(ctx.addEventListener(window, "keydown", onWindowKeyDown, true));
  }
  cleanups.push(ctx.setInterval(scheduleSync, 6e5));
  if ((root.dataset.hermesTheme ?? "").startsWith("mercury")) {
    ctx.setTimeout(() => {
      requestTheme2(THEME_NAME);
    }, 32);
  }
  syncBackdrop();
  return () => {
    if (rafId && typeof window !== "undefined") {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    for (const fn of cleanups.splice(0)) {
      fn();
    }
    spaceBackdrop.hide();
    paintChats(null);
  };
}
function buildPaletteCommands() {
  const commands = [
    {
      id: "space.apply",
      label: "Space: Apply theme",
      keywords: ["space", "starfield", "theme", "stars"],
      run: () => {
        requestTheme2(THEME_NAME);
      }
    },
    {
      id: "space.dive",
      label: "Space: Trigger warp dive",
      keywords: ["space", "warp", "dive", "stars", "hyperdrive"],
      run: () => {
        if (typeof document !== "undefined" && !isSpaceThemeName(document.documentElement.dataset.hermesTheme)) {
          requestTheme2(THEME_NAME);
        }
        spaceBackdrop.dive();
      }
    },
    {
      id: "space.aperture",
      label: "Space: Play Aperture intro",
      keywords: ["space", "aperture", "intro", "shutter", "new chat"],
      run: () => {
        if (typeof document !== "undefined" && !isSpaceThemeName(document.documentElement.dataset.hermesTheme)) {
          requestTheme2(THEME_NAME);
        }
        spaceBackdrop.playIntro(true);
      }
    },
    {
      id: "space.reset-zoom",
      label: "Space: Reset starfield zoom",
      keywords: ["space", "zoom", "reset", "starfield"],
      run: () => {
        spaceBackdrop.resetZoom();
      }
    },
    {
      id: "space.cycle-accent",
      label: "Space: Cycle accent",
      keywords: [
        "space",
        "accent",
        "color",
        "nous",
        "blue",
        "cobalt",
        "sky",
        "cyan",
        "mint",
        "neon",
        "green",
        "lime",
        "yellow",
        "solar",
        "gold",
        "amber",
        "orange",
        "coral",
        "crimson",
        "scarlet",
        "red",
        "rose",
        "magenta",
        "violet",
        "ultraviolet",
        "purple",
        "quicksilver",
        "silver"
      ],
      run: () => {
        const current = getPrefs().accent.toLowerCase();
        const idx = SPACE_ACCENTS.findIndex(([, hex]) => hex.toLowerCase() === current);
        const [name, nextHex] = SPACE_ACCENTS[(idx + 1) % SPACE_ACCENTS.length];
        updatePrefs({ accent: nextHex });
        if (typeof setAccentOverride2 === "function") setAccentOverride2(null);
        if (typeof document !== "undefined" && isSpaceThemeName(document.documentElement.dataset.hermesTheme)) {
          requestTheme2(THEME_NAME);
        }
        host2?.notify?.({
          kind: "info",
          title: PLUGIN_LABEL,
          message: `Accent: ${name}`,
          durationMs: 2200
        });
      }
    },
    {
      id: "space.cycle-glass",
      label: "Space: Cycle glass depth (Clear, Balanced, Deep)",
      keywords: ["space", "glass", "veil", "blur", "opacity"],
      run: () => {
        const current = getPrefs().glass;
        const idx = GLASS_LEVELS.findIndex(([id]) => id === current);
        const [nextId, label] = GLASS_LEVELS[(idx + 1) % GLASS_LEVELS.length];
        updatePrefs({ glass: nextId });
        host2?.notify?.({
          kind: "info",
          title: PLUGIN_LABEL,
          message: `Glass: ${label}`,
          durationMs: 2200
        });
      }
    },
    {
      id: "space.toggle-chats",
      label: "Space: Fold or unfold the Chats section",
      keywords: ["space", "chats", "sidebar", "collapse", "expand", "fold"],
      run: () => updatePrefs({ chatsFolded: !getPrefs().chatsFolded })
    },
    {
      id: "space.toggle-moon",
      label: "Space: Toggle moon ambience override",
      keywords: ["space", "moon", "lunar", "ambience", "sky"],
      run: () => {
        const cur = getPrefs();
        const nextOverride = !cur.ambienceOverride;
        updatePrefs(
          nextOverride ? { ambienceOverride: true, ambience: moonAmbience(Date.now()) } : { ambienceOverride: false }
        );
        host2?.notify?.({
          kind: "info",
          title: PLUGIN_LABEL,
          message: nextOverride ? "Manual sky ambience enabled" : "Following live moon illumination",
          durationMs: 2400
        });
      }
    }
  ];
  return commands.map((data) => ({ id: data.id, area: PALETTE_AREA, data }));
}
var plugin = {
  id: PLUGIN_ID,
  name: PLUGIN_LABEL,
  description: "Interactive 3D sky-sphere starfield, fractal deep-field zoom, Sora typography, lunar ambience, nine cosmic accents, and smoked-glass panels for Hermes Desktop.",
  register(ctx) {
    bindPrefsStorage(ctx.storage);
    spaceBackdrop.attach(ctx);
    ctx.onDispose(() => spaceBackdrop.hide());
    let registeredAccent = "";
    let disposeTheme = null;
    const syncThemeRegistration = () => {
      const accent = getPrefs().accent;
      if (disposeTheme && accent === registeredAccent) return;
      if (disposeTheme) disposeTheme();
      registeredAccent = accent;
      disposeTheme = ctx.register({
        id: THEME_NAME,
        area: THEMES_AREA,
        data: buildSpaceTheme(accent)
      });
    };
    syncThemeRegistration();
    const unsubPrefs = subscribePrefs(syncThemeRegistration);
    ctx.onDispose(() => {
      unsubPrefs();
      if (disposeTheme) {
        disposeTheme();
        disposeTheme = null;
      }
    });
    ctx.onDispose(startBackdropSync(ctx));
    if (APPEARANCE_AREAS && APPEARANCE_AREAS.extra) {
      ctx.register({
        id: "appearance-card",
        area: APPEARANCE_AREAS.extra,
        render: () => /* @__PURE__ */ jsx2(SpaceAppearanceCard, {})
      });
    }
    if (STATUSBAR_AREAS && STATUSBAR_AREAS.right) {
      ctx.register({
        id: "moon-pill",
        area: STATUSBAR_AREAS.right,
        order: 40,
        render: () => /* @__PURE__ */ jsx2(SpaceStatusbarPill, {})
      });
    }
    if (typeof ctx.registerSettingsPage === "function") {
      ctx.registerSettingsPage({
        id: "settings",
        title: PLUGIN_LABEL,
        icon: "sparkle",
        render: () => /* @__PURE__ */ jsx2(SpaceSettingsPage, {})
      });
    }
    ctx.registerMany(buildPaletteCommands());
  }
};
var plugin_default = plugin;
export {
  HERMETIC,
  chooseIntroHost,
  plugin_default as default,
  isExplicitNewChatTarget,
  nextPrinciple,
  principleCssValue,
  shouldPlayApertureOnSessionTransition
};
