/* The delivery drone: recorded flights from the GPS-Denied-NAV-drone repository, and a hand-flown game on one of its sites. */
import * as T from 'three'
import { GREEN, INK, Past, Track, Trail, floor, label, lights, makeDrone, pin, tag, type Message, type Snapshot, type Stat } from './stage'
import { Flights, type HandFlown, type Loaded, type Show } from './replay'
import { Pilot, type Solid } from './flying'

type Shape = [kind: string, x: number, y: number, a: number, b: number, yaw: number, h: number]
type Run = {
  step: number; unit: number; plain: boolean; pos: string; quat: string; est: string; box: string
  world: { obstacles: Shape[]; crates: Shape[]; drop: [number, number]; home: [number, number, number] }
  events: [number, string, string][]
  result: { success: boolean; delivered: boolean; delivery_error_m: number; home_error_m: number; flight_time_s: number; max_drift_m: number; wind_ms: number }
}
const files: Record<string, () => Promise<unknown>> = {
  normal: () => import('./runs/delivery-normal.json'), wind: () => import('./runs/delivery-wind.json'), blank_fail: () => import('./runs/delivery-blank_fail.json'),
}
const WORDS: Record<string, string> = { INIT: 'Starting', TAKEOFF: 'Taking off', CRUISE: 'Flying to the address', SEARCH: 'Looking for the pad', APPROACH: 'Lining up with the pad', DESCEND: 'Landing', ON_PAD: 'On the pad', RELEASE: 'Dropping the package', RETURN: 'Flying home', FAILSAFE: 'Nothing to see its own motion by. It stops and lands', DONE: 'Landed' }
const COAT: Record<string, number> = { pillar: 0x6d766e, block: 0x4c554e, wall: 0x838c84, crate: 0x59554a }

function site(d: Run, small: boolean) {
  const root = new T.Group()
  lights(root, [14, 0], 21, small)
  root.add(floor(170, 170, d.plain ? 0x191d1a : 0x1d231f, d.plain ? 0x191d1a : 0x3c463e))
  const cap = new T.MeshStandardMaterial({ color: 0xe6ece6, emissive: 0xe6ece6, emissiveIntensity: .2 })
  for (const [kind, x, y, a, b, yaw, h] of [...d.world.obstacles, ...d.world.crates]) {
    const round = kind === 'pillar', shape = (grow: number, tall: number) => round ? new T.CylinderGeometry(a + grow, a + grow, tall, 28) : new T.BoxGeometry(2 * (a + grow), tall, 2 * (b + grow))
    const m = new T.Mesh(shape(0, h), new T.MeshStandardMaterial({ color: COAT[kind], roughness: .8 }))
    m.position.set(x, h / 2, -y); m.rotation.y = yaw; m.castShadow = m.receiveShadow = true
    root.add(m)
    if (kind !== 'crate') { const c = new T.Mesh(shape(.015, .05), cap); c.position.set(x, h, -y); c.rotation.y = yaw; root.add(c) }
  }
  const pad = (x: number, y: number, yaw: number, id: number, color: number, name: string) => {
    const p = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshStandardMaterial({ map: tag(id), roughness: .8 }))
    p.rotation.set(-Math.PI / 2, 0, yaw); p.position.set(x, .015, -y)
    const ring = new T.Mesh(new T.RingGeometry(.8, .9, 56), new T.MeshBasicMaterial({ color, side: T.DoubleSide, toneMapped: false }))
    ring.rotation.x = -Math.PI / 2; ring.position.set(x, .02, -y)
    const beam = new T.Mesh(new T.CylinderGeometry(.85, .85, 7, 40, 1, true), new T.MeshBasicMaterial({ color, transparent: true, opacity: .09, side: T.DoubleSide, depthWrite: false, toneMapped: false }))
    beam.position.set(x, 3.5, -y)
    const sign = label(name, small ? 1.1 : .8); sign.position.set(x, 7.6, -y)
    root.add(p, ring, beam, sign)
    return new T.Vector3(x, 0, -y)
  }
  const home = pad(...d.world.home, 7, GREEN, 'Home'), drop = pad(...d.world.drop, 0, 23, INK, 'Drop-off')
  const parcel = new T.Mesh(new T.BoxGeometry(.13, .09, .13), new T.MeshStandardMaterial({ color: 0xd9a25c, roughness: .8 })); parcel.castShadow = true
  const drone = makeDrone(GREEN, false), trail = new Trail(GREEN), mark = pin(GREEN)
  root.add(parcel, drone.body, trail.mesh, mark)
  return { root, home, drop, parcel, drone, trail, mark,
    wide: [new T.Vector3(3, 13.5, 18.5), new T.Vector3(14.2, 0, 1.6)] as [T.Vector3, T.Vector3], tall: [new T.Vector3(-15, 24, 0), new T.Vector3(13, 0, 0)] as [T.Vector3, T.Vector3],
    follow: { at: drone.body.position, offset: new T.Vector3(-4.6, 2.7, 1.5) } }
}

function replay(d: Run, small: boolean): Loaded {
  const s = site(d, small), track = new Track(d.pos, d.quat, d.step, d.unit), est = new Track(d.est, null, d.step, d.unit), box = new Track(d.box, null, d.step, d.unit)
  // A white ring where the drone believes it is, once that is clearly off.
  const ghost = new T.Mesh(new T.TorusGeometry(.42, .02, 8, 40), new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); ghost.rotation.x = Math.PI / 2
  s.root.add(ghost)
  const p = new T.Vector3(), q = new T.Vector3(), r = d.result
  let now = 0
  const off = () => { track.position(now, p); est.position(now, q); return Math.hypot(p.x - q.x, p.z - q.z) }
  const state = () => { let x = 'INIT'; for (const [at, name] of d.events) if (at <= now) x = name; return x }
  const released = d.events.find(e => e[1] === 'RELEASE')?.[0] ?? Infinity
  const show: Show = {
    end: track.end, wide: s.wide, tall: s.tall, follow: s.follow,
    step() {},
    go(t, dt) {
      now = t
      track.position(t, s.drone.body.position); track.turn(t, s.drone.body.quaternion)
      if (!['INIT', 'ON_PAD', 'RELEASE', 'DONE'].includes(state())) s.drone.spin(dt)
      box.position(t, s.parcel.position)
      est.position(t, ghost.position); ghost.visible = off() > .3
      s.mark.position.copy(s.drone.body.position).y += .8
      s.trail.draw((f, out) => track.position(Math.max(0, t - 16 * (1 - f)), out))
    },
    stats: () => [
      { label: 'Package', value: now >= released ? 'Delivered' : 'On board', tone: now >= released ? 'good' : undefined },
      { label: 'Average wind', value: `${r.wind_ms.toFixed(1)} m/s` },
      { label: 'Wrong about its place', value: `${Math.round(off() * 100)} cm`, tone: off() > 1 ? 'bad' : undefined },
    ],
    message: () => {
      if (now < track.end) return { text: WORDS[state()], tone: state() === 'FAILSAFE' ? 'bad' : undefined }
      return r.success ? { text: `Package ${Math.round(r.delivery_error_m * 100)} cm from the middle of its pad. Home in ${Math.round(r.flight_time_s)} s.`, tone: 'good' }
        : { text: `Not a success. The package arrived, but the drone landed ${r.home_error_m.toFixed(1)} m from home.`, tone: 'bad' }
    },
  }
  return { root: s.root, show }
}

function game(d: Run, small: boolean): Loaded {
  const s = site(d, small), body = s.drone.body, past = new Past()
  const solids: Solid[] = d.world.obstacles.map(([kind, x, y, a, b, yaw]) => ({ x, y, a, b, yaw, round: kind === 'pillar' }))
  const me = new Pilot(d.world.home[0], d.world.home[1], solids, 5.5), T0 = Math.round(d.result.flight_time_s)
  let delivered = false, home = false, away = 0, wait = 0, flash = 0, lean = [0, 0], height = .15
  // The offset keeps the camera behind the drone, so up on the stick is always away from home.
  const follow = { at: body.position, offset: new T.Vector3(-6.6, 5.2, 0) }
  const show: HandFlown = {
    wide: s.wide, tall: s.tall, follow, step() {},
    fly(dt, right, up) {
      if (!home && me.step(dt, up, -right)) flash = 1.2
      flash -= dt
      const goal = delivered ? s.home : s.drop, near = Math.hypot(me.x - goal.x, -me.y - goal.z) < .75
      away = Math.hypot(me.x - goal.x, -me.y - goal.z)
      if (me.started && !home && near && me.speed < 1.4) wait += dt; else wait = 0
      if (wait > .7) { wait = 0; if (delivered) home = true; else { delivered = true; s.parcel.position.set(s.drop.x, .05, s.drop.z) } }
      const want = !me.started || home ? .15 : near ? .9 : 2
      height += (want - height) * Math.min(1, dt * 3)
      lean = [lean[0] + (up * .28 - lean[0]) * Math.min(1, dt * 7), lean[1] + (right * .28 - lean[1]) * Math.min(1, dt * 7)]
      body.position.set(me.x, height, -me.y)
      body.rotation.set(lean[1], 0, -lean[0])
      if (me.started && !home) { s.drone.spin(dt); past.add(body.position) }
      if (!delivered) s.parcel.position.set(me.x, height - .09, -me.y)
      s.mark.position.copy(body.position).y += .8
      s.trail.draw(past.at)
    },
    stats: (): Stat[] => [
      { label: 'Package', value: delivered ? 'Delivered' : 'On board', tone: delivered ? 'good' : undefined },
      { label: delivered ? 'To home' : 'To the drop-off', value: `${Math.round(away)} m` },
      { label: 'Your time', value: `${Math.round(me.time)} s` },
      { label: 'Bumps', value: String(me.bumps), tone: me.bumps ? 'bad' : undefined },
    ],
    message: (): Message => {
      if (home) return { text: `Delivered and home in ${Math.round(me.time)} s with ${me.bumps} ${me.bumps === 1 ? 'bump' : 'bumps'}. The recorded flight on this site took ${T0} s and touched nothing.`, tone: 'good' }
      if (flash > 0) return { text: 'Bump', tone: 'bad' }
      if (!me.started) return { text: 'Carry the package to the white ring, then fly home' }
      return { text: wait > 0 ? 'Hold still' : delivered ? 'Now fly home to the green ring' : 'Straight ahead, then slow down over the white ring' }
    },
  }
  return { root: s.root, show }
}

export const start = (canvas: HTMLCanvasElement, tell: (s: Snapshot) => void) => new Flights(canvas, async (run, small) => {
  const d = (await files[run === 'fly' ? 'normal' : run]() as { default: unknown }).default as Run
  return run === 'fly' ? game(d, small) : replay(d, small)
}, tell)
