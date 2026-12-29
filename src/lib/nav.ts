/**
 * A small navigation stack for the browser: occupancy grid, distance field,
 * A* over an inflated costmap, path smoothing and a pure-pursuit controller.
 * The same ideas as Nav2, scaled down to a few hundred lines of canvas code.
 */
export type NavStatus = 'planning' | 'driving' | 'arrived' | 'paused'
type Pt = { x: number; y: number }

const CELL = 6
const GREEN = '61,255,90'

export type NavOptions = {
  /** Paint anything solid. The context is already scaled to CSS pixels. */
  paintObstacles: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
  drawObstacles?: boolean
  reducedMotion: boolean
  onStatus?: (s: NavStatus) => void
}

export class NavSim {
  private ctx: CanvasRenderingContext2D
  private w = 0
  private h = 0
  private gw = 0
  private gh = 0
  private dist = new Float32Array(0)
  private reach = new Uint8Array(0)
  private mask: HTMLCanvasElement | null = null
  private wave: { order: Int32Array; total: number; start: number; canvas: HTMLCanvasElement; img: ImageData } | null = null
  private robot = { x: 0, y: 0, a: -0.6, v: 0, r: 10 }
  private path: Pt[] = []
  private goal: Pt | null = null
  private hits: { x: number; y: number; t: number }[] = []
  private sweep = 0
  private raf = 0
  private last = 0
  private clock = 0
  private nextAuto = Infinity
  private paused = false
  private visible = true
  private pointer: Pt | null = null

  constructor(private canvas: HTMLCanvasElement, private o: NavOptions) {
    this.ctx = canvas.getContext('2d')!
  }

  /** Rebuild the map. Call on first layout and whenever the size changes. */
  layout() {
    const box = this.canvas.getBoundingClientRect()
    if (!box.width || !box.height) return
    const first = this.w === 0
    const old = { w: this.w || box.width, h: this.h || box.height }
    this.w = box.width; this.h = box.height
    const dpr = Math.min(devicePixelRatio || 1, 2)
    this.canvas.width = Math.round(this.w * dpr); this.canvas.height = Math.round(this.h * dpr)
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    this.robot.r = this.w < 700 ? 7 : 11
    this.gw = Math.ceil(this.w / CELL); this.gh = Math.ceil(this.h / CELL)

    const c = document.createElement('canvas'); c.width = this.gw; c.height = this.gh
    const g = c.getContext('2d', { willReadFrequently: true })!
    g.scale(1 / CELL, 1 / CELL); g.fillStyle = '#000'
    this.o.paintObstacles(g, this.w, this.h)
    this.mask = this.o.drawObstacles ? this.paintMask() : null
    const px = g.getImageData(0, 0, this.gw, this.gh).data
    this.dist = this.distanceField(px)

    const start = first ? { x: this.w * 0.5, y: this.h * 0.52 } : { x: this.robot.x * this.w / old.w, y: this.robot.y * this.h / old.h }
    const at = this.biggestRegionFrom(start)
    this.robot.x = at.x; this.robot.y = at.y
    this.path = []; this.goal = null; this.hits = []; this.wave = null
    if (this.o.reducedMotion) { this.scanAll(); this.setGoal(this.randomGoal()) }
    else { this.nextAuto = this.clock + (first ? 1100 : 300); this.draw() }
  }

  private paintMask() {
    const dpr = Math.min(devicePixelRatio || 1, 2)
    const c = document.createElement('canvas'); c.width = this.w * dpr; c.height = this.h * dpr
    const g = c.getContext('2d')!; g.scale(dpr, dpr); g.fillStyle = '#2a2e2a'
    this.o.paintObstacles(g, this.w, this.h); return c
  }

  private distanceField(px: Uint8ClampedArray) {
    const { gw, gh } = this, d = new Float32Array(gw * gh), D = Math.SQRT2
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
      const i = y * gw + x
      const edge = Math.min(x, y, gw - 1 - x, gh - 1 - y) + 1
      d[i] = px[i * 4 + 3] > 90 ? 0 : edge
    }
    for (let y = 1; y < gh; y++) for (let x = 0; x < gw; x++) {
      const i = y * gw + x
      d[i] = Math.min(d[i], d[i - gw] + 1, x ? d[i - 1] + 1 : 1e9, x ? d[i - gw - 1] + D : 1e9, x < gw - 1 ? d[i - gw + 1] + D : 1e9)
    }
    for (let y = gh - 2; y >= 0; y--) for (let x = gw - 1; x >= 0; x--) {
      const i = y * gw + x
      d[i] = Math.min(d[i], d[i + gw] + 1, x < gw - 1 ? d[i + 1] + 1 : 1e9, x < gw - 1 ? d[i + gw + 1] + D : 1e9, x ? d[i + gw - 1] + D : 1e9)
    }
    for (let i = 0; i < d.length; i++) d[i] *= CELL
    return d
  }

  private at(x: number, y: number) {
    const gx = (x / CELL) | 0, gy = (y / CELL) | 0
    return x < 0 || y < 0 || gx >= this.gw || gy >= this.gh ? 0 : this.dist[gy * this.gw + gx]
  }
  private get clear() { return this.robot.r + 3 }

  /** Flood fill every open region, keep the largest, return its point nearest to p. */
  private biggestRegionFrom(p: Pt): Pt {
    const { gw, gh, dist } = this, n = gw * gh, label = new Int32Array(n), stack = new Int32Array(n)
    let best = 0, bestSize = 0, id = 0
    for (let s = 0; s < n; s++) {
      if (label[s] || dist[s] < this.clear) continue
      let top = 0, size = 0; stack[top++] = s; label[s] = ++id
      while (top) {
        const i = stack[--top]; size++
        const x = i % gw
        for (const j of [x ? i - 1 : -1, x < gw - 1 ? i + 1 : -1, i - gw, i + gw])
          if (j >= 0 && j < n && !label[j] && dist[j] >= this.clear) { label[j] = id; stack[top++] = j }
      }
      if (size > bestSize) { bestSize = size; best = id }
    }
    this.reach = new Uint8Array(n)
    for (let i = 0; i < n; i++) this.reach[i] = best && label[i] === best ? 1 : 0
    return this.snap(p)
  }

  private snap(p: Pt): Pt {
    let best = -1, bd = Infinity; const px = p.x / CELL, py = p.y / CELL
    for (let i = 0; i < this.reach.length; i++) if (this.reach[i]) {
      const d = (i % this.gw - px) ** 2 + (((i / this.gw) | 0) - py) ** 2
      if (d < bd) { bd = d; best = i }
    }
    return best < 0 ? p : { x: (best % this.gw + 0.5) * CELL, y: (((best / this.gw) | 0) + 0.5) * CELL }
  }

  private randomGoal(): Pt {
    let pick: Pt = this.robot
    for (let k = 0; k < 400; k++) {
      const p = { x: Math.random() * this.w, y: Math.random() * this.h }
      const i = ((p.y / CELL) | 0) * this.gw + ((p.x / CELL) | 0)
      if (!this.reach[i] || this.dist[i] < this.robot.r * 1.8) continue
      pick = p
      if (Math.hypot(p.x - this.robot.x, p.y - this.robot.y) > Math.min(this.w, this.h) * 0.5) break
    }
    return pick
  }

  sendAnywhere() { this.setGoal(this.randomGoal()) }

  setGoal(p: Pt) {
    const goal = this.snap(p), found = this.plan(goal)
    if (!found) return
    this.goal = goal; this.path = found; this.nextAuto = Infinity
    if (this.o.reducedMotion) { this.draw(); return }
    this.o.onStatus?.('planning')
    if (this.paused) this.setPaused(false)
    this.start()
  }

  private plan(goal: Pt): Pt[] | null {
    const { gw, gh, dist, reach } = this, n = gw * gh
    const cell = (p: Pt) => Math.min(gh - 1, (p.y / CELL) | 0) * gw + Math.min(gw - 1, (p.x / CELL) | 0)
    const s = cell(this.snap(this.robot)), t = cell(goal), tx = t % gw, ty = (t / gw) | 0
    const G = new Float32Array(n).fill(Infinity), from = new Int32Array(n).fill(-1), order = new Int32Array(n)
    const heap: number[] = [], F: number[] = []
    const push = (i: number, f: number) => {
      let k = heap.length; heap.push(i); F.push(f)
      while (k) { const u = (k - 1) >> 1; if (F[u] <= F[k]) break;[heap[u], heap[k]] = [heap[k], heap[u]];[F[u], F[k]] = [F[k], F[u]]; k = u }
    }
    const pop = () => {
      const top = heap[0], li = heap.pop()!, lf = F.pop()!
      if (heap.length) {
        heap[0] = li; F[0] = lf; let k = 0
        for (;;) {
          let m = k; const a = 2 * k + 1, b = a + 1
          if (a < heap.length && F[a] < F[m]) m = a
          if (b < heap.length && F[b] < F[m]) m = b
          if (m === k) break
          ;[heap[m], heap[k]] = [heap[k], heap[m]];[F[m], F[k]] = [F[k], F[m]]; k = m
        }
      }
      return top
    }
    const H = (i: number) => { const dx = Math.abs(i % gw - tx), dy = Math.abs(((i / gw) | 0) - ty); return Math.max(dx, dy) + 0.414 * Math.min(dx, dy) }
    G[s] = 0; push(s, H(s)); let count = 0
    const inflate = this.robot.r * 3.4
    while (heap.length) {
      const i = pop(); if (order[i]) continue
      order[i] = ++count; if (i === t) break
      const x = i % gw, y = (i / gw) | 0
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue
        const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= gw || Y >= gh) continue
        const j = Y * gw + X; if (!reach[j] || order[j]) continue
        const near = Math.max(0, 1 - dist[j] / inflate)
        const g = G[i] + (dx && dy ? 1.414 : 1) * (1 + 5 * near * near)
        if (g < G[j]) { G[j] = g; from[j] = i; push(j, g + H(j)) }
      }
    }
    if (from[t] < 0 && s !== t) return null
    const canvas = document.createElement('canvas'); canvas.width = gw; canvas.height = gh
    this.wave = { order, total: count, start: this.clock, canvas, img: new ImageData(gw, gh) }

    let pts: Pt[] = []
    for (let i = t; i >= 0; i = from[i]) pts.push({ x: (i % gw + 0.5) * CELL, y: (((i / gw) | 0) + 0.5) * CELL })
    pts.reverse()
    for (let pass = 0; pass < 60; pass++) for (let k = 1; k < pts.length - 1; k++) {
      const a = pts[k - 1], b = pts[k + 1], p = pts[k]
      const x = p.x + 0.5 * ((a.x + b.x) / 2 - p.x), y = p.y + 0.5 * ((a.y + b.y) / 2 - p.y)
      if (this.at(x, y) >= this.clear) { p.x = x; p.y = y }
    }
    return pts
  }

  private cast(a: number, range = 300): Pt | null {
    const dx = Math.cos(a), dy = Math.sin(a); let t = this.robot.r
    while (t < range) {
      const x = this.robot.x + dx * t, y = this.robot.y + dy * t
      if (x < 1 || y < 1 || x > this.w - 1 || y > this.h - 1) return null
      const d = this.at(x, y)
      if (d < 1) return { x, y }
      t += Math.max(1.5, d * 0.7 - CELL)
    }
    return null
  }
  private scanAll() {
    this.hits = []
    for (let k = 0; k < 540; k++) { const p = this.cast(k / 540 * Math.PI * 2, 480); if (p) this.hits.push({ ...p, t: this.clock }) }
  }

  private step(dt: number) {
    const r = this.robot
    if (this.wave && this.clock - this.wave.start < 420) { r.v *= 0.86 }
    else if (this.path.length) {
      let near = 0, nd = Infinity
      for (let k = 0; k < Math.min(this.path.length, 24); k++) { const d = Math.hypot(this.path[k].x - r.x, this.path[k].y - r.y); if (d < nd) { nd = d; near = k } }
      if (near) this.path.splice(0, near)
      const look = r.r * 2.2; let target = this.path[this.path.length - 1]
      for (const p of this.path) if (Math.hypot(p.x - r.x, p.y - r.y) > look) { target = p; break }
      const end = this.path[this.path.length - 1], left = Math.hypot(end.x - r.x, end.y - r.y)
      if (left < 5) {
        this.path = []; r.v = 0; this.nextAuto = this.clock + 1500; this.o.onStatus?.('arrived')
      } else {
        let e = Math.atan2(target.y - r.y, target.x - r.x) - r.a
        e = Math.atan2(Math.sin(e), Math.cos(e))
        const max = r.r * 13, want = Math.abs(e) > 1 ? 0 : max * Math.cos(e) * Math.min(1, left / 50 + 0.2)
        r.v += (want - r.v) * Math.min(1, dt * 5)
        r.a += Math.max(-5.5, Math.min(5.5, e * 6)) * dt
        const nx = r.x + Math.cos(r.a) * r.v * dt, ny = r.y + Math.sin(r.a) * r.v * dt
        if (this.at(nx, ny) > r.r * 0.6) { r.x = nx; r.y = ny } else { r.v = 0; r.x += (this.path[0].x - r.x) * 0.1; r.y += (this.path[0].y - r.y) * 0.1 }
        this.o.onStatus?.('driving')
      }
    } else if (this.clock > this.nextAuto) this.sendAnywhere()

    const turn = dt * Math.PI * 2 * 1.1, rays = Math.min(40, Math.ceil(turn / 0.0125))
    for (let k = 0; k < rays; k++) { const p = this.cast(this.sweep + turn * k / rays); if (p) this.hits.push({ ...p, t: this.clock }) }
    this.sweep += turn
    let cut = 0; while (cut < this.hits.length && this.clock - this.hits[cut].t > 2600) cut++
    if (cut) this.hits.splice(0, cut)
  }

  private draw() {
    const { ctx: g, w, h, robot: r } = this
    g.clearRect(0, 0, w, h)
    if (this.mask) g.drawImage(this.mask, 0, 0, w, h)

    if (this.wave && !this.o.reducedMotion) {
      const { order, total, start, canvas, img } = this.wave, k = (this.clock - start) / 1100
      if (k > 1) this.wave = null
      else {
        const front = k * 2.1 * total, d = img.data
        for (let i = 0; i < order.length; i++) {
          const age = front - order[i]
          const a = order[i] && age > 0 ? Math.max(0, 1 - age / (total * 0.9)) : 0
          d[i * 4] = 61; d[i * 4 + 1] = 255; d[i * 4 + 2] = 90; d[i * 4 + 3] = a * a * 62
        }
        canvas.getContext('2d')!.putImageData(img, 0, 0)
        g.imageSmoothingEnabled = false; g.drawImage(canvas, 0, 0, this.gw * CELL, this.gh * CELL)
      }
    }
    if (this.pointer) {
      const s = 24, x = Math.floor(this.pointer.x / s) * s, y = Math.floor(this.pointer.y / s) * s
      g.strokeStyle = `rgba(${GREEN},.9)`; g.lineWidth = 1.5; g.beginPath()
      for (const [cx, cy, ix, iy] of [[x, y, 1, 1], [x + s, y, -1, 1], [x + s, y + s, -1, -1], [x, y + s, 1, -1]]) { g.moveTo(cx + ix * 7, cy); g.lineTo(cx, cy); g.lineTo(cx, cy + iy * 7) }
      g.stroke()
    }
    for (const p of this.hits) {
      const a = this.o.reducedMotion ? 1 : 1 - (this.clock - p.t) / 2600
      g.fillStyle = `rgba(${GREEN},${(a * a).toFixed(2)})`; g.fillRect(p.x - 1.5, p.y - 1.5, 3, 3)
    }
    if (this.path.length > 1) {
      g.strokeStyle = `rgba(${GREEN},.95)`; g.lineWidth = 2; g.lineJoin = 'round'; g.beginPath(); g.moveTo(r.x, r.y)
      for (const p of this.path) g.lineTo(p.x, p.y)
      g.stroke()
    }
    if (this.goal && this.path.length) {
      g.strokeStyle = '#f1f4ef'; g.lineWidth = 1.5
      for (const q of [4, 10]) { g.beginPath(); g.arc(this.goal.x, this.goal.y, q, 0, 7); g.stroke() }
    }
    if (!this.o.reducedMotion) {
      g.strokeStyle = `rgba(${GREEN},.35)`; g.lineWidth = 1; g.beginPath(); g.moveTo(r.x, r.y)
      const p = this.cast(this.sweep) ?? { x: r.x + Math.cos(this.sweep) * 120, y: r.y + Math.sin(this.sweep) * 120 }
      g.lineTo(p.x, p.y); g.stroke()
    }
    g.save(); g.translate(r.x, r.y); g.rotate(r.a)
    g.fillStyle = '#090a09'; g.beginPath(); g.arc(0, 0, r.r + 3, 0, 7); g.fill()
    g.fillStyle = `rgb(${GREEN})`; g.beginPath(); g.arc(0, 0, r.r, 0, 7); g.fill()
    g.fillStyle = '#090a09'; g.beginPath(); g.moveTo(r.r * 0.72, 0); g.lineTo(-r.r * 0.3, -r.r * 0.52); g.lineTo(-r.r * 0.3, r.r * 0.52); g.fill()
    g.restore()
  }

  private tick = (now: number) => {
    this.raf = 0
    const dt = Math.min(0.04, (now - this.last) / 1000 || 0.016); this.last = now; this.clock += dt * 1000
    this.step(dt); this.draw(); this.start()
  }
  start() {
    if (this.raf || this.paused || !this.visible || this.o.reducedMotion || !this.w) return
    this.raf = requestAnimationFrame(this.tick)
  }
  private halt() { cancelAnimationFrame(this.raf); this.raf = 0 }
  setPaused(p: boolean) { this.paused = p; if (p) { this.halt(); this.o.onStatus?.('paused') } else { this.o.onStatus?.('driving'); this.last = performance.now(); this.start() } }
  setVisible(v: boolean) { this.visible = v; if (v) { this.last = performance.now(); this.start() } else this.halt() }
  setPointer(p: Pt | null) { this.pointer = p; if (!this.raf && this.w) this.draw() }
  destroy() { this.halt() }
}
