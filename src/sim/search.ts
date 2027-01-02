/* Two drones search a building: recorded flights from the 2-Drones-communication repository, and a hand-flown search of one building. */
import * as T from 'three'
import { GREEN, INK, Past, Track, Trail, YELLOW, bytes, clamp, floor, lights, makeDrone, pin, shorts, tag, words, type Message, type Snapshot, type Stat } from './stage'
import { Flights, type HandFlown, type Loaded, type Show } from './replay'
import { Pilot, type Solid } from './flying'

type Grid = { nx: number; ny: number; res: number; x0: number; y0: number }
type Drone = { pos: string; quat: string; est: string; laser: string | null; map: { count: number[]; cells: string; kinds: string }; found: Record<string, [number, number, number]>; events: [number, string, string][] }
type Run = {
  step: number; map_step: number; laser_step: number; laser_bins: number; path_step: number; grid: Grid; plain: boolean
  world: { building: [number, number, number, number]; walls: [number, number, number, number][]; furniture: [string, number, number, number, number, number, number][]; targets: [number, number, number, number][]; pads: [number, number, number][] }
  cover: { t: number[]; share: number[] }; link: number[]; drones: Drone[]
  result: { success: boolean; crash: string; covered: number; found: number; t_total_s: number; t_all_found_s: number | null; t_full_s: number | null }
}
const files: Record<string, () => Promise<unknown>> = {
  plain_two: () => import('./runs/search-plain_two.json'), no_scanner: () => import('./runs/search-no_scanner.json'), one: () => import('./runs/search-one.json'), two: () => import('./runs/search-two.json'),
}
const PAINT = [GREEN, INK], WALL = 1.9
const WORDS: Record<string, string> = { INIT: 'starting', TAKEOFF: 'taking off', SEARCH: 'searching', LOOK: 'looking round', TURN: 'looking round', RETURN: 'flying home', APPROACH: 'lining up', DESCEND: 'landing', DONE: 'landed', FAILSAFE: 'emergency landing' }

/** Solid things stay dark until a drone has seen that spot. */
function reveal<M extends T.MeshStandardMaterial>(material: M, known: T.Texture, g: Grid) {
  material.onBeforeCompile = s => {
    s.uniforms.known = { value: known }
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vMap;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 inWorld = modelMatrix * vec4(position, 1.0);
      vMap = vec2((inWorld.x - (${g.x0.toFixed(3)})) / ${(g.nx * g.res).toFixed(3)}, (-inWorld.z - (${g.y0.toFixed(3)})) / ${(g.ny * g.res).toFixed(3)});`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vMap;\nuniform sampler2D known;')
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat lit = texture2D(known, vMap).r;\ndiffuseColor.rgb *= mix(0.2, 1.0, lit);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= lit;')
  }
  return material
}

/** A drone's own map as it grew. 2 means searched by itself. */
class MapTape {
  now: Uint8Array; private cells: Uint16Array; private kinds: Uint8Array; private step = -1; private read = 0
  constructor(private d: Drone['map'], g: Grid) { this.cells = words(d.cells); this.kinds = bytes(d.kinds); this.now = new Uint8Array(g.nx * g.ny) }
  seek(step: number) {
    step = clamp(step, 0, this.d.count.length - 1)
    if (step === this.step) return false
    if (step < this.step) { this.now.fill(0); this.step = -1; this.read = 0 }
    while (this.step < step) { const n = this.d.count[++this.step]; for (let i = this.read; i < this.read + n; i++) this.now[this.cells[i]] = this.kinds[i]; this.read += n }
    return true
  }
}

function building(d: Run, maps: { now: Uint8Array }[], drones: number, small: boolean) {
  const { grid: g, world: w } = d, { nx, ny } = g, [x0, x1, y0, y1] = w.building, root = new T.Group(), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2
  lights(root, [cx, cy], 15, small)
  const yard = floor(150, 150, 0x0d0f0d, 0x1b201c); yard.position.y = -.05; root.add(yard)
  const knownData = new Uint8Array(nx * ny * 4), paintData = new Uint8Array(nx * ny * 4)
  const known = new T.DataTexture(knownData, nx, ny), paint = new T.DataTexture(paintData, nx, ny)
  for (const t of [known, paint]) { t.magFilter = t.minFilter = T.LinearFilter }
  paint.colorSpace = T.SRGBColorSpace
  const tint = PAINT.map(c => [c >> 16 & 255, c >> 8 & 255, c & 255])
  const repaint = () => {
    const seen = new Uint8Array(nx * ny)
    for (let c = 0; c < nx * ny; c++) {
      let who = -1
      maps.forEach((m, k) => { if (m.now[c]) seen[c] = 1; if (m.now[c] === 2 && who < 0) who = k })
      const col = who < 0 ? [0, 0, 0] : tint[who]
      paintData.set([col[0], col[1], col[2], who < 0 ? 0 : who ? 62 : 78], 4 * ((c % ny) * nx + Math.floor(c / ny)))
    }
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      let v = 0
      for (let a = -2; a <= 2 && !v; a++) for (let b = -2; b <= 2; b++) { const q = i + a, r = j + b; if (q >= 0 && q < nx && r >= 0 && r < ny && seen[q * ny + r]) { v = 255; break } }
      knownData.fill(v, 4 * (j * nx + i), 4 * (j * nx + i) + 4)
    }
    known.needsUpdate = paint.needsUpdate = true
  }
  const tiles = floor(x1 - x0, y1 - y0, 0x343b36, d.plain ? 0x343b36 : 0x59635c)
  reveal(tiles.material as T.MeshStandardMaterial, known, g); tiles.position.set(cx, 0, -cy); root.add(tiles)
  const sheet = new T.Mesh(new T.PlaneGeometry(nx * g.res, ny * g.res), new T.MeshBasicMaterial({ map: paint, transparent: true, depthWrite: false, toneMapped: false }))
  sheet.rotation.x = -Math.PI / 2; sheet.position.set(g.x0 + nx * g.res / 2, .012, -(g.y0 + ny * g.res / 2)); root.add(sheet)
  const wall = reveal(new T.MeshStandardMaterial({ color: 0x8d968f, roughness: .85 }), known, g), edge = reveal(new T.MeshStandardMaterial({ color: 0xe2e8e2, emissive: 0xe2e8e2, emissiveIntensity: .2 }), known, g)
  for (const [x, y, a, b] of w.walls) for (const [mat, h, at] of [[wall, WALL, WALL / 2], [edge, .03, WALL]] as const) {
    const m = new T.Mesh(new T.BoxGeometry(2 * a, h, 2 * b), mat); m.position.set(x, at, -y); m.castShadow = m.receiveShadow = true; root.add(m)
  }
  const wood = reveal(new T.MeshStandardMaterial({ color: 0x5d665f, roughness: .75 }), known, g)
  for (const [kind, x, y, a, b, yaw, h] of w.furniture) {
    const tall = Math.min(h, WALL), m = new T.Mesh(kind === 'pillar' ? new T.CylinderGeometry(a, a, tall, 24) : new T.BoxGeometry(2 * a, tall, 2 * b), wood)
    m.position.set(x, tall / 2, -y); m.rotation.y = yaw; m.castShadow = m.receiveShadow = true; root.add(m)
  }
  w.pads.slice(0, drones).forEach(([x, y, yaw], i) => {
    const p = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshStandardMaterial({ map: tag([7, 8][i]), roughness: .8 })); p.rotation.set(-Math.PI / 2, 0, yaw); p.position.set(x, .02, -y)
    const ring = new T.Mesh(new T.RingGeometry(.74, .81, 48), new T.MeshBasicMaterial({ color: PAINT[i], side: T.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(x, .025, -y)
    root.add(p, ring)
  })
  const boxes = w.targets.map(([id, x, y, yaw]) => {
    const coat = reveal(new T.MeshStandardMaterial({ color: YELLOW, roughness: .55, emissive: YELLOW, emissiveIntensity: .1 }), known, g), b = new T.Mesh(new T.BoxGeometry(.44, 1.5, .44), coat), o = new T.Group(), face = new T.MeshBasicMaterial({ map: tag(id) })
    b.position.y = .75; b.castShadow = true; o.add(b)
    for (let k = 0; k < 4; k++) { const p = new T.Mesh(new T.PlaneGeometry(.38, .38), face); p.position.set(Math.sin(k * Math.PI / 2) * .224, 1.2, Math.cos(k * Math.PI / 2) * .224); p.rotation.y = k * Math.PI / 2; o.add(p) }
    const beam = new T.Mesh(new T.CylinderGeometry(.16, .22, 5, 20, 1, true), new T.MeshBasicMaterial({ color: YELLOW, transparent: true, opacity: .25, side: T.DoubleSide, depthWrite: false, toneMapped: false })); beam.position.y = 4; beam.visible = false; o.add(beam)
    o.position.set(x, 0, -y); o.rotation.y = yaw; root.add(o)
    return { id, x, y, got(on: boolean) { beam.visible = on; coat.emissiveIntensity = on ? .7 : .1 } }
  })
  return { root, boxes, repaint, wide: [new T.Vector3(cx - 4, 17, 17.2), new T.Vector3(cx, 0, 1.3)] as [T.Vector3, T.Vector3], tall: [new T.Vector3(cx - 23, 26, 0), new T.Vector3(cx - 1.6, 0, 0)] as [T.Vector3, T.Vector3] }
}

function replay(d: Run, small: boolean): Loaded {
  const maps = d.drones.map(x => new MapTape(x.map, d.grid)), b = building(d, maps, d.drones.length, small), two = d.drones.length > 1, r = d.result, names = ['Drone A', 'Drone B']
  const flock = d.drones.map((x, i) => {
    const model = makeDrone(PAINT[i], !!x.laser), trail = new Trail(PAINT[i]), mark = pin(PAINT[i]), n = d.laser_bins, geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3))
    const dots = new T.Points(geo, new T.PointsMaterial({ color: PAINT[i], size: .11, toneMapped: false })); dots.frustumCulled = false
    b.root.add(model.body, trail.mesh, mark, dots)
    return { x, track: new Track(x.pos, x.quat, d.step, 1000), est: shorts(x.est), laser: x.laser ? bytes(x.laser) : null, model, trail, mark, dots }
  })
  const line = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]), new T.LineBasicMaterial({ color: GREEN, transparent: true, opacity: .6 })); line.frustumCulled = false; line.visible = false; b.root.add(line)
  const end = Math.min(...flock.map(f => f.track.end)); let now = 0
  const state = (f: typeof flock[0]) => { let s = 'INIT'; for (const [at, name] of f.x.events) if (at <= now) s = name; return s }
  const error = (f: typeof flock[0]) => { const k = 3 * clamp(Math.round(now / d.step), 0, f.track.n - 1); return Math.hypot(f.est[k] - f.track.p[k], f.est[k + 1] - f.track.p[k + 1]) / 1000 }
  const foundAt = b.boxes.map(q => Math.min(...d.drones.map(x => x.found[q.id]?.[0] ?? Infinity))), nose = new T.Vector3()
  const worst = () => Math.max(...flock.map(f => ['INIT', 'DONE'].includes(state(f)) ? 0 : error(f)))
  const show: Show = {
    end, wide: b.wide, tall: b.tall, follow: { at: flock[0].model.body.position, offset: new T.Vector3(-3.4, 4.4, 3.4) }, step() {},
    go(t, dt) {
      now = t
      if (maps.map(m => m.seek(Math.floor(t / d.map_step))).some(Boolean)) b.repaint()
      for (const f of flock) {
        const at = f.track.position(t, f.model.body.position), on = !['INIT', 'DONE'].includes(state(f)) && !(r.crash && t >= end)
        f.track.turn(t, f.model.body.quaternion); if (on) f.model.spin(dt)
        f.mark.position.copy(at).y += .75
        f.trail.draw((k, out) => f.track.position(Math.max(0, t - 12 * (1 - k)), out))
        f.dots.visible = on && !!f.laser
        if (f.laser) {
          nose.set(1, 0, 0).applyQuaternion(f.model.body.quaternion)
          const yaw = Math.atan2(-nose.z, nose.x), a = f.dots.geometry.attributes.position, n = d.laser_bins, row = Math.floor(t / d.laser_step) * n
          for (let k = 0; k < n; k++) { const v = f.laser[row + k]; if (v === undefined || v === 255) { a.setXYZ(k, 0, -50, 0); continue } const g = yaw + (k + .5) * 2 * Math.PI / n; a.setXYZ(k, at.x + v / 20 * Math.cos(g), at.y + .1, at.z - v / 20 * Math.sin(g)) }
          a.needsUpdate = true
        }
      }
      if (two) { const a = line.geometry.attributes.position, [p, q] = flock.map(f => f.model.body.position); a.setXYZ(0, p.x, p.y, p.z); a.setXYZ(1, q.x, q.y, q.z); a.needsUpdate = true; line.visible = !!d.link[clamp(Math.floor(t / d.path_step), 0, d.link.length - 1)] }
      b.boxes.forEach((q, i) => q.got(t >= foundAt[i]))
    },
    stats: () => {
      let k = 0; while (k + 1 < d.cover.t.length && d.cover.t[k + 1] <= now) k++
      return [{ label: 'Floor searched', value: `${Math.floor(100 * d.cover.share[k])}%` }, { label: 'Boxes found', value: `${foundAt.filter(t => t <= now).length} of ${foundAt.length}` }, { label: 'Wrong about its place', value: `${Math.round(100 * worst())} cm`, tone: worst() > .5 ? 'bad' : undefined }]
    },
    message: () => {
      if (now < end) return { text: flock.map((f, i) => `${two ? names[i] : 'Drone'}: ${WORDS[state(f)] ?? state(f)}`).join('. ') }
      if (r.crash) return { text: `Crash. A drone hit a wall after ${Math.round(end)} s, ${worst().toFixed(1)} m wrong about its place.`, tone: 'bad' }
      return { text: `${Math.floor(100 * r.covered)}% of the floor and ${r.found} of ${foundAt.length} boxes. 95% seen after ${Math.round(r.t_full_s!)} s, landed after ${Math.round(r.t_total_s)} s.`, tone: 'good' }
    },
  }
  return { root: b.root, show }
}

function game(d: Run, small: boolean): Loaded {
  const { nx, ny, res, x0, y0 } = d.grid, map = { now: new Uint8Array(nx * ny) }, b = building(d, [map], 1, small), w = d.world, r = d.result
  const solids: Solid[] = [...w.walls.map(([x, y, a, c]) => ({ x, y, a, b: c, yaw: 0, round: false })), ...w.furniture.filter(f => f[6] > 1.2).map(([kind, x, y, a, c, yaw]) => ({ x, y, a, b: c, yaw, round: kind === 'pillar' })), ...w.targets.map(([, x, y, yaw]) => ({ x, y, a: .22, b: .22, yaw, round: false }))]
  // Cells that block the view, for lighting up only what the drone can really see.
  const blocked = new Uint8Array(nx * ny)
  for (const s of solids.slice(0, w.walls.length)) for (let i = Math.floor((s.x - s.a - x0) / res); i <= (s.x + s.a - x0) / res; i++) for (let j = Math.floor((s.y - s.b - y0) / res); j <= (s.y + s.b - y0) / res; j++) if (i >= 0 && i < nx && j >= 0 && j < ny) blocked[i * ny + j] = 1
  const inside = Math.round((w.building[1] - w.building[0]) * (w.building[3] - w.building[2]) / res ** 2) - blocked.reduce((a, v) => a + v, 0)
  const drone = makeDrone(GREEN, true), trail = new Trail(GREEN), past = new Past(), mark = pin(GREEN), at = drone.body.position; b.root.add(drone.body, trail.mesh, mark)
  const me = new Pilot(w.pads[0][0], w.pads[0][1], solids, 3.4), got = new Set<number>()
  let seen = 0, since = 1, home = false, flash = 0, news = '', fresh = 0
  const sees = (x: number, y: number) => { const l = Math.hypot(x - me.x, y - me.y); for (let s = 0; s < l - .3; s += res * .7) { const i = Math.floor((me.x + (x - me.x) * s / l - x0) / res), j = Math.floor((me.y + (y - me.y) * s / l - y0) / res); if (blocked[i * ny + j]) return false } return true }
  const scan = () => {
    for (let k = -20; k <= 20; k++) {
      const a = me.heading + k * Math.PI / 90
      for (let s = 0; s < 4; s += res * .7) {
        const i = Math.floor((me.x + s * Math.cos(a) - x0) / res), j = Math.floor((me.y + s * Math.sin(a) - y0) / res), c = i * ny + j
        if (i < 0 || j < 0 || i >= nx || j >= ny) break
        if (blocked[c]) { if (!map.now[c]) map.now[c] = 4; break }
        if (map.now[c] !== 2) { map.now[c] = 2; seen++ }
      }
    }
    b.boxes.forEach((q, i) => {
      if (got.has(i) || Math.hypot(q.x - me.x, q.y - me.y) > 3.2 || !sees(q.x, q.y)) return
      const turn = Math.atan2(q.y - me.y, q.x - me.x) - me.heading
      if (Math.hypot(q.x - me.x, q.y - me.y) < 1.6 || Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) < .7) { got.add(i); q.got(true); news = `Box found. ${got.size} of ${b.boxes.length}`; fresh = 2.2 }
    })
    b.repaint()
  }
  const show: HandFlown = {
    wide: b.wide, tall: b.tall, follow: { at, offset: new T.Vector3(0, 8.6, 5.2) }, step() {},
    fly(dt, right, up) {
      if (!home && me.step(dt, right, up)) flash = 1
      flash -= dt; fresh -= dt; since += dt
      if (since > .15) { since = 0; if (!home) scan() }
      at.set(me.x, home || !me.started ? .12 : .9, -me.y); drone.body.rotation.y = me.heading
      if (me.started && !home) { drone.spin(dt); past.add(at) }
      mark.position.copy(at).y += .75; trail.draw(past.at)
      if (got.size === b.boxes.length && Math.hypot(me.x - w.pads[0][0], me.y - w.pads[0][1]) < .7) home = true
    },
    stats: (): Stat[] => [{ label: 'Floor seen', value: `${Math.min(100, Math.floor(100 * seen / inside))}%` }, { label: 'Boxes found', value: `${got.size} of ${b.boxes.length}` }, { label: 'Your time', value: `${Math.round(me.time)} s` }, { label: 'Bumps', value: String(me.bumps), tone: me.bumps ? 'bad' : undefined }],
    message: (): Message => {
      if (home) return { text: `All five boxes and home in ${Math.round(me.time)} s. In this building the recorded single drone had seen all five after ${Math.round(r.t_all_found_s!)} s, and it kept going until the whole floor was searched.`, tone: 'good' }
      if (flash > 0) return { text: 'Bump', tone: 'bad' }
      if (fresh > 0) return { text: news, tone: 'good' }
      return { text: got.size === b.boxes.length ? 'All found. Fly back to your pad' : me.started ? 'The dark rooms are the ones you have not seen' : 'Find the five yellow boxes, then fly back to the pad' }
    },
  }
  return { root: b.root, show }
}

export const start = (canvas: HTMLCanvasElement, tell: (s: Snapshot) => void) => new Flights(canvas, async (run, small) => {
  const d = (await files[run === 'fly' ? 'one' : run]() as { default: unknown }).default as Run
  return run === 'fly' ? game(d, small) : replay(d, small)
}, tell)
