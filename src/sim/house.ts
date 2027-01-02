/* A browser version of the Smart-navigation-robot search. The house plan, object positions and search spots come from that
   repository (maps/house.pgm, sim/objects.json, config/viewpoints.json). The camera, the detector and the driving are simplified here:
   the robot sees an object when it is inside its view and no wall is in the way. */
import * as T from 'three'
import { GREEN, INK, Past, Stage, Trail, floor, label, lights, pin, type Message, type Sim, type Snapshot, type Stat, type View } from './stage'

type P = { x: number; y: number }
// Walls traced from the map picture, in quarter pixels: left, top, right, bottom. 80 of them are one metre.
const WALLS = [[0, 0, 1192, 10], [0, 0, 8, 732], [1184, 0, 1192, 840], [180, 0, 196, 58], [180, 246, 196, 430], [0, 338, 58, 354], [130, 338, 184, 354], [176, 354, 184, 732], [0, 724, 184, 732],
  [188, 424, 1056, 434], [986, 430, 1056, 446], [1124, 430, 1192, 446], [584, 0, 602, 354], [584, 338, 788, 354], [772, 85, 788, 354], [772, 0, 790, 14], [984, 430, 992, 840], [984, 832, 1192, 840]]
const TABLES = [[322, 184, 448, 262], [900, 134, 1072, 262]], SHELF = [140, 524, 180, 608]
const SPOTS = [[-1.3, 2.9], [-3.9, 3.3], [-2.6, .7], [-6.1, 2.6], [-6.4, -.9], [-6.4, -2.6], [1.1, 3.3], [3.7, 1.2], [3.4, 4.2], [6.4, 2.8], [5.7, -1.2], [5.6, -4.3]]
type Thing = { name: string; kind: string; colour?: string; words: string[]; x: number; y: number; yaw: number; size: [number, number, number] }
const THINGS: Thing[] = [
  { name: 'Red chair', kind: 'chair', colour: 'red', words: ['chair'], x: -6.9, y: 3.6, yaw: 90, size: [.7, .81, 1.18] },
  { name: 'Blue chair', kind: 'chair', colour: 'blue', words: ['chair'], x: 6.8, y: 4.6, yaw: -45, size: [.7, .81, 1.18] },
  { name: 'Grey sofa', kind: 'sofa', colour: 'grey', words: ['sofa', 'couch'], x: -2.6, y: 4.6, yaw: 0, size: [1.8, 1.04, .94] },
  { name: 'Refrigerator', kind: 'fridge', words: ['refrigerator', 'fridge'], x: .45, y: 4.8, yaw: -90, size: [.74, .72, 1.74] },
  { name: 'Blue suitcase', kind: 'case', colour: 'blue', words: ['suitcase'], x: -6.9, y: -3.4, yaw: 45, size: [.29, .49, .77] },
  { name: 'Fire extinguisher', kind: 'bottle', colour: 'red', words: ['extinguisher'], x: -.35, y: 1.4, yaw: 0, size: [.18, .18, .5] },
  { name: 'Lamp', kind: 'lamp', words: ['lamp'], x: 2.75, y: 2.4, yaw: 0, size: [.5, .5, 1.02] },
  { name: 'Trash can', kind: 'can', words: ['trash', 'bin'], x: 1.88, y: 1.91, yaw: 0, size: [.4, .4, .6] },
  { name: 'Trash can', kind: 'can', words: ['trash', 'bin'], x: -4.69, y: 4.89, yaw: 0, size: [.4, .4, .6] },
  { name: 'Bookshelf', kind: 'shelf', words: ['bookshelf', 'shelf'], x: -6.54, y: 5, yaw: 0, size: [.92, .4, 1.2] },
  { name: 'Bookshelf', kind: 'shelf', words: ['bookshelf', 'shelf'], x: 4.72, y: 4.98, yaw: 0, size: [.92, .4, 1.2] },
  { name: 'Bookshelf', kind: 'shelf', words: ['bookshelf', 'shelf'], x: 5.64, y: 4.98, yaw: 0, size: [.92, .4, 1.2] },
]
const COLOURS = ['red', 'blue', 'grey', 'gray', 'purple', 'green', 'yellow', 'black', 'white', 'orange', 'pink', 'brown']
const metre = ([l, t, r, b]: number[]) => ({ x: (l + r) / 160 - 7.46, y: (844 - (t + b) / 2) / 80 - 5.29, w: (r - l) / 80, h: (b - t) / 80 })

/* ---- the plan as a grid of 10 cm squares ---- */
const RES = .1, NX = 152, NY = 110, X0 = -7.6, Y0 = -5.4, FREE = .24
const cell = (x: number, y: number) => Math.floor((x - X0) / RES) * NY + Math.floor((y - Y0) / RES)
const middle = (c: number): P => ({ x: X0 + (Math.floor(c / NY) + .5) * RES, y: Y0 + (c % NY + .5) * RES })
const opaque = new Uint8Array(NX * NY), solid = new Uint8Array(NX * NY)
function fill(grid: Uint8Array, x: number, y: number, w: number, h: number, grow: number) {
  for (let i = Math.floor((x - w / 2 - grow - X0) / RES); i <= (x + w / 2 + grow - X0) / RES; i++) for (let j = Math.floor((y - h / 2 - grow - Y0) / RES); j <= (y + h / 2 + grow - Y0) / RES; j++) if (i >= 0 && i < NX && j >= 0 && j < NY) grid[i * NY + j] = 1
}
WALLS.map(metre).forEach(w => { fill(opaque, w.x, w.y, w.w, w.h, 0); fill(solid, w.x, w.y, w.w, w.h, FREE) })
;[...TABLES, SHELF].map(metre).forEach(w => fill(solid, w.x, w.y, w.w, w.h, FREE))
THINGS.forEach(o => { const s = Math.abs(Math.sin(o.yaw * Math.PI / 180)), c = Math.abs(Math.cos(o.yaw * Math.PI / 180)); fill(solid, o.x, o.y, o.size[0] * c + o.size[1] * s, o.size[0] * s + o.size[1] * c, FREE) })
/** Everything the robot can drive to from the room it starts in. */
const START = { x: -3, y: 1 }, open = new Uint8Array(NX * NY)
{
  const todo = [cell(START.x, START.y)]; open[todo[0]] = 1
  while (todo.length) { const c = todo.pop()!; for (const n of [c - NY, c + NY, c - 1, c + 1]) if (n >= 0 && n < open.length && !solid[n] && !open[n]) { open[n] = 1; todo.push(n) } }
}
function nearest(p: P): P {
  if (open[cell(p.x, p.y)]) return p
  let best = START as P, d = Infinity
  for (let c = 0; c < open.length; c++) if (open[c]) { const q = middle(c), l = Math.hypot(q.x - p.x, q.y - p.y); if (l < d) { d = l; best = q } }
  return best
}
function clear(a: P, b: P, grid: Uint8Array) { const l = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(l / (RES * .4)); for (let i = 0; i <= n; i++) if (grid[cell(a.x + (b.x - a.x) * i / (n || 1), a.y + (b.y - a.y) * i / (n || 1))]) return false; return true }
/** A* over the grid, then cut the corners that can be cut. */
function route(from: P, to: P): P[] {
  const a = cell(nearest(from).x, nearest(from).y), goal = cell(nearest(to).x, nearest(to).y), g = new Float32Array(NX * NY).fill(Infinity), back = new Int32Array(NX * NY).fill(-1), done = new Uint8Array(NX * NY)
  const far = (c: number) => Math.hypot(Math.floor(c / NY) - Math.floor(goal / NY), c % NY - goal % NY), heap: [number, number][] = [[far(a), a]]
  g[a] = 0
  const push = (v: [number, number]) => { let i = heap.push(v) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p } }
  const pop = () => { const top = heap[0], l = heap.pop()!; if (heap.length) { heap[0] = l; let i = 0; for (;;) { let m = i; for (const k of [2 * i + 1, 2 * i + 2]) if (k < heap.length && heap[k][0] < heap[m][0]) m = k; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m } } return top }
  while (heap.length) {
    const c = pop()[1]; if (c === goal) break; if (done[c]) continue; done[c] = 1
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const n = c + di * NY + dj; if (!open[n] || done[n] || (di && dj && (!open[c + di * NY] || !open[c + dj]))) continue
      const d = g[c] + Math.hypot(di, dj); if (d < g[n]) { g[n] = d; back[n] = c; push([d + far(n), n]) }
    }
  }
  const way: P[] = []; for (let c = goal; c >= 0; c = back[c]) way.unshift(middle(c))
  const out = [way[0]]; for (let i = 0; i < way.length - 1;) { let j = way.length - 1; while (j > i + 1 && !clear(way[i], way[j], solid)) j--; out.push(way[j]); i = j }
  return out.slice(1)
}
const long = (from: P, way: P[]) => way.reduce((s, p, i) => s + Math.hypot(p.x - (i ? way[i - 1] : from).x, p.y - (i ? way[i - 1] : from).y), 0)
const bend = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const SIGHT = 5, VIEW = 31 * Math.PI / 180, DRIVE = 1.5, TURN = 2.6

/* ---- the robot's decisions ---- */
type Want = { label: string; fits: (i: number) => boolean }
class Brain {
  at: P & { a: number } = { ...START, a: 0 }
  way: P[] = []
  seen = new Set<number>()
  spoken: Message = { text: 'Ready. Pick something to find, or type it' }
  time = 0; busy = false; fresh: number[] = []
  private want: Want | null = null
  private plan: Generator<void, void, void> | null = null
  ask(text: string) {
    const t = text.toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\b(please|go|drive|find|to|the|a|an|me|my)\b/g, ' ').replace(/\s+/g, ' ').trim()
    if (!t) { this.spoken = { text: 'Say what to find, for example: go to the red chair' }; return }
    const colour = COLOURS.find(c => t.split(' ').includes(c))?.replace('gray', 'grey')
    const fits = (i: number) => THINGS[i].words.some(w => t.includes(w)) && (!colour || THINGS[i].colour === colour)
    this.want = { label: t, fits }; this.time = 0; this.busy = true; this.way = []; this.plan = this.run(this.want)
  }
  forget() { this.seen.clear(); this.fresh = [] }
  private sees(i: number) {
    const o = THINGS[i], dx = o.x - this.at.x, dy = o.y - this.at.y, l = Math.hypot(dx, dy)
    if (l > SIGHT || Math.abs(bend(Math.atan2(dy, dx) - this.at.a)) > VIEW) return false
    const k = Math.max(0, l - .45) / l
    return clear(this.at, { x: this.at.x + dx * k, y: this.at.y + dy * k }, opaque)
  }
  private *face(a: number) { while (Math.abs(bend(a - this.at.a)) > .03) yield }
  private goal = 0; private turning = false
  private *turnTo(a: number) { this.goal = a; this.turning = true; yield* this.face(a); this.turning = false }
  private *drive(to: P, stop?: () => boolean) { this.way = route(this.at, to); while (this.way.length) { if (stop?.()) { this.way = []; return } yield } }
  private *hold(s: number) { const end = this.time + s; while (this.time < end) yield }
  private *run(w: Want): Generator<void, void, void> {
    const known = () => [...this.seen].filter(w.fits).sort((a, b) => Math.hypot(THINGS[a].x - this.at.x, THINGS[a].y - this.at.y) - Math.hypot(THINGS[b].x - this.at.x, THINGS[b].y - this.at.y))[0]
    let hit = known()
    if (hit !== undefined) { this.spoken = { text: `I remember a ${w.label}. Looking again to be sure` }; yield* this.confirm(hit, w, null); return }
    this.spoken = { text: `Looking for a ${w.label}` }
    const left = SPOTS.map(([x, y]) => nearest({ x, y }))
    while (left.length) {
      left.sort((a, b) => long(this.at, route(this.at, a)) - long(this.at, route(this.at, b)))
      yield* this.drive(left.shift()!, () => known() !== undefined)
      for (let k = 0; k < 4 && known() === undefined; k++) { this.goal = this.at.a + Math.PI / 2; this.turning = true; const g = this.goal; while (Math.abs(bend(g - this.at.a)) > .03 && known() === undefined) yield; this.turning = false }
      hit = known()
      if (hit !== undefined) { const from = { ...this.at }; this.spoken = { text: `That could be a ${w.label}. Taking a second look` }; yield* this.hold(.6); yield* this.confirm(hit, w, from); return }
    }
    this.spoken = { text: `I looked everywhere and did not find a ${w.label}`, tone: 'bad' }
  }
  /** Look once more from a clearly different side, then drive up to it. */
  private *confirm(i: number, w: Want, from: P | null): Generator<void, void, void> {
    const o = THINGS[i], ring = (r0: number, r1: number) => { const out: P[] = []; for (let r = r0; r <= r1; r += .2) for (let a = 0; a < 24; a++) { const p = { x: o.x + r * Math.cos(a * Math.PI / 12), y: o.y + r * Math.sin(a * Math.PI / 12) }; if (open[cell(p.x, p.y)]) out.push(p) } return out }
    const k = (p: P) => { const l = Math.hypot(o.x - p.x, o.y - p.y), f = Math.max(0, l - .45) / l; return clear(p, { x: p.x + (o.x - p.x) * f, y: p.y + (o.y - p.y) * f }, opaque) }
    const first = from && Math.atan2(from.y - o.y, from.x - o.x), views = ring(1.6, 3.4).filter(k)
    const other = first === null ? views : views.filter(p => Math.abs(bend(Math.atan2(p.y - o.y, p.x - o.x) - first)) > .6)
    const spot = (other.length ? other : views).sort((a, b) => Math.hypot(a.x - this.at.x, a.y - this.at.y) - Math.hypot(b.x - this.at.x, b.y - this.at.y))[0]
    if (spot) { yield* this.drive(spot); yield* this.turnTo(Math.atan2(o.y - this.at.y, o.x - this.at.x)); yield* this.hold(.5) }
    this.spoken = { text: `Yes, a ${w.label}. Driving up to it` }
    const near = ring(.5, 1.5).filter(k).sort((a, b) => (Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y)) * 2 + Math.hypot(a.x - this.at.x, a.y - this.at.y) - Math.hypot(b.x - this.at.x, b.y - this.at.y))[0]
    if (near) yield* this.drive(near)
    yield* this.turnTo(Math.atan2(o.y - this.at.y, o.x - this.at.x))
    this.spoken = { text: `I am at the ${w.label}`, tone: 'good' }
  }
  step(dt: number) {
    for (let left = dt; left > 1e-6; left -= .02) {
      const h = Math.min(left, .02)
      if (!this.busy) break
      this.time += h
      if (this.way.length) {
        const p = this.way[0], dx = p.x - this.at.x, dy = p.y - this.at.y, l = Math.hypot(dx, dy), e = bend(Math.atan2(dy, dx) - this.at.a)
        if (l < .04) this.way.shift()
        else { this.at.a += Math.max(-TURN * h, Math.min(TURN * h, e)); if (Math.abs(e) < .5) { const s = Math.min(l, DRIVE * h); this.at.x += dx / l * s; this.at.y += dy / l * s } }
      } else if (this.turning) this.at.a += Math.max(-TURN * h, Math.min(TURN * h, bend(this.goal - this.at.a)))
      for (let i = 0; i < THINGS.length; i++) if (!this.seen.has(i) && this.sees(i)) { this.seen.add(i); this.fresh.push(i) }
      if (this.plan?.next().done) { this.plan = null; this.busy = false }
    }
  }
}

/* ---- what it looks like ---- */
const PAINT: Record<string, number> = { red: 0xd8403a, blue: 0x3b78d8, grey: 0x8b938c }
function thing(o: Thing) {
  const g = new T.Group(), [w, d, h] = o.size, col = PAINT[o.colour ?? ''] ?? 0xcfd6cf, m = new T.MeshStandardMaterial({ color: col, roughness: .6 }), dark = new T.MeshStandardMaterial({ color: 0x2a2f2b, roughness: .7 })
  const box = (x: number, y: number, z: number, a: number, b: number, c: number, mat: T.Material = m) => { const k = new T.Mesh(new T.BoxGeometry(a, b, c), mat); k.position.set(x, y, z); k.castShadow = true; g.add(k) }
  const can = (y: number, r0: number, r1: number, b: number, mat: T.Material = m) => { const k = new T.Mesh(new T.CylinderGeometry(r0, r1, b, 20), mat); k.position.y = y; k.castShadow = true; g.add(k) }
  if (o.kind === 'chair') { box(0, .48, 0, w * .85, .09, d * .8); box(0, .85, d * .36, w * .85, .66, .08); for (const s of [-1, 1]) { box(s * w * .38, .22, -d * .32, .05, .44, .05, dark); box(s * w * .38, .22, d * .32, .05, .44, .05, dark); box(s * w * .45, .68, 0, .06, .05, d * .7) } }
  else if (o.kind === 'sofa') { box(0, .25, 0, w, .38, d); box(0, .62, -d * .4, w, .6, d * .2); for (const s of [-1, 1]) box(s * w * .45, .4, 0, w * .1, .55, d) }
  else if (o.kind === 'fridge') { box(0, h / 2, 0, w, h, d); box(w / 2 + .01, h * .62, 0, .012, .02, d * .96, dark) }
  else if (o.kind === 'case') { box(0, h * .42, 0, w, h * .78, d); box(0, h * .9, 0, .04, h * .2, d * .5, dark) }
  else if (o.kind === 'bottle') { can(h * .42, .085, .085, h * .84); can(h * .92, .03, .05, h * .16, dark) }
  else if (o.kind === 'lamp') { can(.03, .18, .2, .05, dark); can(h * .4, .02, .02, h * .8, dark); can(h * .85, .16, .25, h * .3, new T.MeshStandardMaterial({ color: 0xffe9b0, emissive: 0xffd98a, emissiveIntensity: .7 })) }
  else if (o.kind === 'can') can(h / 2, w / 2, w * .4, h, new T.MeshStandardMaterial({ color: 0x356b45, roughness: .6 }))
  else { const wood = new T.MeshStandardMaterial({ color: 0x9a7a52, roughness: .8 }); for (const y of [.03, h / 3, 2 * h / 3, h - .03]) box(0, y, 0, w, .05, d, wood); for (const s of [-1, 1]) box(s * w * .48, h / 2, 0, .05, h, d, wood); box(0, h / 2, -d * .46, w, h, .03, wood) }
  g.position.set(o.x, 0, -o.y); g.rotation.y = o.yaw * Math.PI / 180
  return g
}
function robot() {
  const g = new T.Group(), dark = new T.MeshStandardMaterial({ color: 0x313832, roughness: .5, metalness: .2 }), lit = new T.MeshStandardMaterial({ color: GREEN, emissive: GREEN, emissiveIntensity: .6 })
  const add = (geo: T.BufferGeometry, mat: T.Material, x: number, y: number, z: number) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m }
  for (const y of [.05, .1, .15]) add(new T.CylinderGeometry(.14, .14, .014, 8), dark, 0, y, 0)
  add(new T.CylinderGeometry(.11, .11, .1, 16), dark, 0, .1, 0); add(new T.CylinderGeometry(.045, .045, .04, 20), lit, -.02, .18, 0); add(new T.BoxGeometry(.03, .03, .09), lit, .12, .14, 0)
  for (const s of [-1, 1]) add(new T.CylinderGeometry(.033, .033, .02, 20), lit, 0, .033, s * .145).rotation.x = Math.PI / 2
  g.scale.setScalar(1.35)
  return g
}

export class House implements Sim {
  private stage: Stage
  private brain = new Brain()
  private dead = false
  constructor(canvas: HTMLCanvasElement, tell: (s: Snapshot) => void) {
    const st = this.stage = new Stage(canvas), root = new T.Group(), b = this.brain
    lights(root, [0, 0], 10, st.small)
    const yard = floor(120, 120, 0x0d0f0d, 0x1a1f1b); yard.position.y = -.02; root.add(yard)
    for (const r of [[0, 0, 1192, 434], [0, 354, 184, 732], [984, 430, 1192, 840]].map(metre)) { const f = floor(r.w, r.h, 0x3a413c, 0x59635c); f.position.set(r.x, 0, -r.y); root.add(f) }
    const wall = new T.MeshStandardMaterial({ color: 0x8d968f, roughness: .85 }), edge = new T.MeshStandardMaterial({ color: 0xe2e8e2, emissive: 0xe2e8e2, emissiveIntensity: .15 }), wood = new T.MeshStandardMaterial({ color: 0x8a6c49, roughness: .75 })
    const slab = (r: { x: number; y: number; w: number; h: number }, y: number, tall: number, mat: T.Material) => { const m = new T.Mesh(new T.BoxGeometry(r.w, tall, r.h), mat); m.position.set(r.x, y, -r.y); m.castShadow = m.receiveShadow = true; root.add(m) }
    for (const w of WALLS.map(metre)) { slab(w, .5, 1, wall); slab(w, 1.01, .03, edge) }
    for (const t of TABLES.map(metre)) { slab(t, .74, .05, wood); for (const sx of [-1, 1]) for (const sy of [-1, 1]) slab({ x: t.x + sx * (t.w / 2 - .06), y: t.y + sy * (t.h / 2 - .06), w: .06, h: .06 }, .36, .72, wood) }
    for (const y of [.1, .5, .9]) slab(metre(SHELF), y, .05, wood)
    THINGS.forEach(o => root.add(thing(o)))
    const body = robot(), trail = new Trail(GREEN, 170, .03), past = new Past(), mark = pin(GREEN), lamp = new T.PointLight(GREEN, 1.5, 4, 1.6); lamp.position.y = .5; body.add(lamp)
    root.add(body, trail.mesh, mark)
    // What the camera can see right now.
    const N = 26, geo = new T.BufferGeometry(), index: number[] = []; geo.setAttribute('position', new T.BufferAttribute(new Float32Array((N + 1) * 3), 3)); for (let k = 1; k < N; k++) index.push(0, k, k + 1); geo.setIndex(index)
    const fan = new T.Mesh(geo, new T.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: .2, side: T.DoubleSide, depthWrite: false, toneMapped: false })); fan.frustumCulled = false; root.add(fan)
    const dots = new T.InstancedMesh(new T.SphereGeometry(.035, 8, 6), new T.MeshBasicMaterial({ color: INK, toneMapped: false }), 140), m4 = new T.Matrix4(); dots.frustumCulled = false; root.add(dots)
    const notes = THINGS.map(o => { const s = label(o.name, st.small ? .62 : .42); s.position.set(o.x, o.size[2] + .5, -o.y); s.visible = false; root.add(s); return s })
    st.show(root, { wide: [new T.Vector3(-1.5, 11.9, 8.6), new T.Vector3(-.1, 0, -.1)], tall: [new T.Vector3(-16.5, 19.5, -.5), new T.Vector3(-.9, 0, -.5)], follow: { at: body.position, offset: new T.Vector3(-1.9, 3.3, 2.6) }, step() {}, stats: () => [], message: () => b.spoken })
    st.onTick = dt => {
      b.step(st.still ? dt * 3 : dt)
      const { x, y, a } = b.at
      body.position.set(x, 0, -y); body.rotation.y = a; mark.position.set(x, .85, -y)
      past.add(new T.Vector3(x, .09, -y)); trail.draw(past.at)
      const f = fan.geometry.attributes.position; f.setXYZ(0, x, .03, -y)
      for (let k = 0; k < N; k++) { const g = a + (k / (N - 1) * 2 - 1) * VIEW; let r = .1; while (r < SIGHT && !opaque[cell(x + r * Math.cos(g), y + r * Math.sin(g))]) r += .07; f.setXYZ(k + 1, x + r * Math.cos(g), .03, -(y + r * Math.sin(g))) }
      f.needsUpdate = true
      let n = 0, from: P = b.at; for (const p of b.way) { const l = Math.hypot(p.x - from.x, p.y - from.y); for (let s = .2; s < l && n < 140; s += .22) dots.setMatrixAt(n++, m4.makeTranslation(from.x + (p.x - from.x) * s / l, .05, -(from.y + (p.y - from.y) * s / l))); from = p }
      dots.count = n; dots.instanceMatrix.needsUpdate = true
      notes.forEach((s, i) => { s.visible = b.seen.has(i) })
    }
    st.onTell = () => { if (!this.dead) tell({ stats: this.stats(), message: b.spoken, t: 0, end: 0, playing: b.busy }) }
  }
  private stats(): Stat[] { return [{ label: 'Objects remembered', value: `${this.brain.seen.size} of ${THINGS.length}` }, { label: 'This command', value: `${Math.round(this.brain.time)} s` }] }
  async load() {}
  play() {} seek() {} speed() {} steer() {}
  view(v: View) { this.stage.setView(v) }
  command(text: string) { this.brain.ask(text) }
  forget() { this.brain.forget() }
  dispose() { this.dead = true; this.stage.dispose() }
}
export const start = (canvas: HTMLCanvasElement, tell: (s: Snapshot) => void): Sim => new House(canvas, tell)
