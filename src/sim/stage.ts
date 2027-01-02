/* Shared by the three simulations: scene, cameras, recorded tracks, the drone model and a few textures.
   Simulator axes have z up. Screen axes have y up, so (x, y, z) becomes (x, z, -y). */
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

export const GREEN = 0x3dff5a, INK = 0xf1f4ef, YELLOW = 0xffcf3f, RED = 0xff5148
export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
export type View = 'overview' | 'follow'
export type Stat = { label: string; value: string; tone?: 'good' | 'bad' }
export type Message = { text: string; tone?: 'good' | 'bad' }

/** What a simulation tells the page, a few times a second. */
export type Snapshot = { stats: Stat[]; message: Message; t: number; end: number; playing: boolean }
/** What the page can ask of a simulation. Each one handles the calls that make sense for it. */
export interface Sim {
  load(run: string): Promise<void>
  play(on: boolean): void
  seek(part: number): void
  speed(x: number): void
  view(v: View): void
  steer(right: number, up: number): void
  command(text: string): void
  forget(): void
  dispose(): void
}
export type Scene = {
  step(dt: number): void
  stats(): Stat[]
  message(): Message
  /** Overview camera: where it stands and what it looks at, for wide and for tall screens. */
  wide: [T.Vector3, T.Vector3]
  tall: [T.Vector3, T.Vector3]
  follow: { at: T.Vector3; offset: T.Vector3 }
}

export class Stage {
  renderer: T.WebGLRenderer
  scene = new T.Scene()
  camera = new T.PerspectiveCamera(42, 1, .1, 220)
  orbit: OrbitControls
  current: Scene | null = null
  mode: View = 'overview'
  still: boolean
  small: boolean
  private frame = 0
  private last = 0
  private told = 0
  private visible = true
  private touched = false
  private seen: IntersectionObserver
  private sized: ResizeObserver
  onTick: (dt: number) => void = () => {}
  onTell: () => void = () => {}

  constructor(public canvas: HTMLCanvasElement) {
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches
    this.small = canvas.clientWidth < 760
    this.renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.small ? 1.5 : 2))
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = T.PCFShadowMap
    this.renderer.toneMapping = T.ACESFilmicToneMapping
    this.scene.background = new T.Color(0x090a09)
    this.scene.fog = new T.Fog(0x090a09, 34, 90)
    this.orbit = new OrbitControls(this.camera, canvas)
    Object.assign(this.orbit, { enableZoom: false, enablePan: false, enableDamping: !this.still, dampingFactor: .08, maxPolarAngle: 1.45 })
    canvas.style.touchAction = 'pan-y'
    this.orbit.addEventListener('start', () => { this.touched = true })
    const size = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight
      if (!w || !h) return
      this.renderer.setSize(w, h, false)
      this.camera.aspect = w / h
      this.camera.updateProjectionMatrix()
      if (!this.touched) this.home()
    }
    this.sized = new ResizeObserver(size); this.sized.observe(canvas)
    this.seen = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting }); this.seen.observe(canvas)
    size()
    const loop = (now: number) => {
      this.frame = requestAnimationFrame(loop)
      const dt = Math.min(.1, (now - (this.last || now)) / 1000)
      this.last = now
      if (!this.visible || document.hidden || !this.current) return
      this.onTick(dt)
      this.look(dt)
      this.renderer.render(this.scene, this.camera)
      if (now - this.told > 120) { this.told = now; this.onTell() }
    }
    this.frame = requestAnimationFrame(loop)
  }

  show(root: T.Object3D, scene: Scene) {
    this.clear()
    this.scene.add(root)
    this.current = scene
    this.touched = false
    this.home()
  }
  home() {
    if (!this.current) return
    const tall = this.camera.aspect < .95, [at, to] = tall ? this.current.tall : this.current.wide
    // Each view is set up for one frame shape. A narrower frame steps back so that nothing is cut off at the sides.
    const back = Math.max(1, (tall ? .62 : 1.75) / this.camera.aspect)
    if (this.mode === 'overview') { this.orbit.target.copy(to); this.camera.position.copy(at).sub(to).multiplyScalar(back).add(to) }
    else { this.orbit.target.copy(this.current.follow.at); this.camera.position.copy(this.current.follow.at).add(this.current.follow.offset) }
    this.orbit.update()
  }
  setView(v: View) { this.mode = v; this.touched = false; this.home(); this.scene.traverse(o => { if (o.name === 'pin') o.visible = v === 'overview' }) }
  private look(dt: number) {
    if (this.mode === 'follow' && this.current) {
      // Carry the camera along with the vehicle and keep whatever angle the visitor has turned to.
      const shift = this.current.follow.at.clone().sub(this.orbit.target).multiplyScalar(this.still ? 1 : 1 - Math.exp(-dt * 6))
      this.orbit.target.add(shift); this.camera.position.add(shift)
    }
    this.orbit.update()
  }
  clear() {
    for (const o of [...this.scene.children]) { this.scene.remove(o); free(o) }
    this.current = null
  }
  dispose() {
    cancelAnimationFrame(this.frame)
    this.seen.disconnect(); this.sized.disconnect(); this.orbit.dispose(); this.clear(); this.renderer.dispose()
  }
}

function free(o: T.Object3D) {
  o.traverse(n => {
    const m = n as T.Mesh
    m.geometry?.dispose()
    for (const x of ([] as T.Material[]).concat(m.material ?? [])) { (x as T.MeshStandardMaterial).map?.dispose(); x.dispose() }
  })
}

export function lights(root: T.Object3D, middle: [number, number], half: number, small: boolean) {
  const sun = new T.DirectionalLight(0xffffff, 2.3)
  sun.position.set(middle[0] - 5, 20, -middle[1] + 10)
  sun.target.position.set(middle[0], 0, -middle[1])
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048)
  Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: 60 })
  sun.shadow.normalBias = .03
  root.add(new T.HemisphereLight(0xe6efe8, 0x141814, 1.25), sun, sun.target)
}

const picture = (n: number, paint: (x: number, y: number) => [number, number, number, number], nearest = false) => {
  const d = new Uint8Array(n * n * 4)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) d.set(paint(x, y), 4 * (y * n + x))
  const t = new T.DataTexture(d, n, n)
  t.magFilter = nearest ? T.NearestFilter : T.LinearFilter
  t.minFilter = T.LinearFilter
  t.colorSpace = T.SRGBColorSpace
  t.needsUpdate = true
  return t
}
export function floor(w: number, h: number, base: number, line: number) {
  const rgb = (c: number): [number, number, number, number] => [c >> 16 & 255, c >> 8 & 255, c & 255, 255]
  const t = picture(64, (x, y) => rgb(x < 1 || y < 1 ? line : base))
  t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(w, h); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, roughness: .95 }))
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true
  return m
}
/** The printed square tags the drones read (ArUco, 4 x 4 cells). */
const TAGS: Record<number, string> = { 7: '1100010011110010', 8: '1111111011011010', 20: '1000011010001011', 21: '1011000000101011', 22: '1100110011010101', 23: '1101110110000010', 24: '1111111001000111' }
export const tag = (id: number) => picture(8, (x, y) => {
  const r = 7 - y, edge = r === 0 || x === 0 || r === 7 || x === 7, frame = r === 1 || x === 1 || r === 6 || x === 6
  const v = edge ? 235 : frame ? 12 : TAGS[id][(r - 2) * 4 + x - 2] === '1' ? 235 : 12
  return [v, v, v, 255]
}, true)

/** Text drawn on a card that always faces the camera. */
export function label(text: string, size = .5) {
  const c = document.createElement('canvas'), g = c.getContext('2d')!, font = '600 44px "Archivo Variable", system-ui, sans-serif'
  g.font = font
  c.width = Math.ceil(g.measureText(text).width) + 36; c.height = 68
  g.font = font; g.fillStyle = '#090a09'; g.globalAlpha = .82; g.fillRect(0, 0, c.width, c.height)
  g.globalAlpha = 1; g.fillStyle = '#f1f4ef'; g.textBaseline = 'middle'; g.fillText(text, 18, 36)
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace
  const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, toneMapped: false, fog: false }))
  s.scale.set(size * c.width / c.height, size, 1); s.renderOrder = 9
  return s
}

const bytes = (text: string) => Uint8Array.from(atob(text), c => c.charCodeAt(0))
export const shorts = (text: string) => new Int16Array(bytes(text).buffer)
export const words = (text: string) => new Uint16Array(bytes(text).buffer)
export { bytes }

/** A recorded movement. It is read back as saved, with a straight line between two samples. */
export class Track {
  p: Int16Array; q: Int16Array | null; n: number; end: number
  constructor(pos: string, quat: string | null, public step: number, public unit: number) {
    this.p = shorts(pos); this.q = quat ? shorts(quat) : null
    this.n = this.p.length / 3; this.end = (this.n - 1) * step
  }
  private at(t: number): [number, number] { const f = clamp(t / this.step, 0, this.n - 1), i = Math.min(Math.floor(f), this.n - 2); return [i, f - i] }
  position(t: number, out: T.Vector3) {
    const [i, f] = this.at(t), p = this.p, a = 3 * i, g = (k: number) => (p[a + k] * (1 - f) + p[a + 3 + k] * f) / this.unit
    return out.set(g(0), g(2), -g(1))
  }
  turn(t: number, out: T.Quaternion) {
    if (!this.q) return out
    const [i, f] = this.at(t), q = this.q, at = (j: number) => new T.Quaternion(q[j + 1], q[j + 3], -q[j + 2], q[j]).normalize()
    return out.copy(at(4 * i)).slerp(at(4 * i + 4), f)
  }
}

/** The simple quadcopter body the flights were simulated with: 450 mm frame, 10 inch propellers. */
export function makeDrone(color: number, scanner: boolean) {
  const g = new T.Group(), arm = .225 / Math.SQRT2, prop = .127
  const dark = new T.MeshStandardMaterial({ color: 0x3b423c, roughness: .5, metalness: .3 }), metal = new T.MeshStandardMaterial({ color: 0xbcc4bd, roughness: .35, metalness: .5 })
  const paint = new T.MeshStandardMaterial({ color, roughness: .4, emissive: color, emissiveIntensity: .5 })
  const add = (geo: T.BufferGeometry, mat: T.Material, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m }
  add(new T.BoxGeometry(.15, .036, .13), dark); add(new T.BoxGeometry(.125, .044, .09), paint, -.005, .04); add(new T.BoxGeometry(.03, .022, .066), metal, .085, .03)
  if (scanner) { add(new T.CylinderGeometry(.006, .006, .04, 8), dark, 0, .07); add(new T.CylinderGeometry(.021, .024, .034, 20), dark, 0, .1) }
  const spins: [T.Object3D, number][] = []
  ;[[1, 1], [1, -1], [-1, -1], [-1, 1]].forEach(([sx, sy], k) => {
    const x = sx * arm, z = -sy * arm
    add(new T.CylinderGeometry(.0095, .0095, .225, 10), dark, x / 2, 0, z / 2).quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(x, 0, z).normalize())
    add(new T.CylinderGeometry(.016, .018, .034, 16), metal, x, .018, z)
    add(new T.CylinderGeometry(.005, .005, .125, 8), dark, sx * .09, -.077, -sy * .1).rotation.set(sy * .22, 0, sx * .22)
    const rotor = new T.Group(); rotor.position.set(x, .037, z); rotor.add(new T.Mesh(new T.BoxGeometry(prop * 2, .003, .018), dark))
    const disc = new T.Mesh(new T.CircleGeometry(prop, 28), new T.MeshBasicMaterial({ color: sx > 0 ? color : 0xc5cec9, transparent: true, opacity: .25, side: T.DoubleSide, depthWrite: false }))
    disc.rotation.x = -Math.PI / 2; rotor.add(disc); g.add(rotor); spins.push([rotor, k % 2 ? 1 : -1])
  })
  const light = new T.PointLight(color, 1.4, 5, 1.8); light.position.y = .35; g.add(light)
  return { body: g, spin(dt: number) { for (const [r, way] of spins) r.rotation.y += way * dt * 38 } }
}
/** Keeps a small vehicle findable from the overview. */
export function pin(color: number) {
  const m = new T.Mesh(new T.ConeGeometry(.2, .36, 4), new T.MeshBasicMaterial({ color, toneMapped: false, fog: false }))
  m.rotation.x = Math.PI; m.name = 'pin'
  return m
}

/** The ribbon behind a vehicle. */
export class Trail {
  mesh: T.Mesh
  private at: Float32Array
  constructor(color: number, private n = 170, private width = .04) {
    this.at = new Float32Array(n * 6)
    const fade = new Float32Array(n * 8), c = new T.Color(color), index: number[] = []
    for (let i = 0; i < n; i++) {
      const a = (i / (n - 1)) ** 1.6 * .85
      fade.set([c.r, c.g, c.b, a, c.r, c.g, c.b, a], 8 * i)
      if (i) index.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(this.at, 3)); g.setAttribute('color', new T.BufferAttribute(fade, 4)); g.setIndex(index)
    this.mesh = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, side: T.DoubleSide, depthWrite: false, toneMapped: false }))
    this.mesh.frustumCulled = false
  }
  /** where(i) gives the point i of n, oldest first. */
  draw(where: (part: number, out: T.Vector3) => void) {
    const p = new T.Vector3(), q = new T.Vector3()
    for (let i = 0; i < this.n; i++) {
      where(i / (this.n - 1), p); where(Math.min(1, (i + 1) / (this.n - 1)), q)
      let x = -(q.z - p.z), z = q.x - p.x; const l = Math.hypot(x, z)
      if (l > 1e-5) { x *= this.width / l; z *= this.width / l } else x = z = 0
      this.at.set([p.x + x, p.y - .06, p.z + z, p.x - x, p.y - .06, p.z - z], 6 * i)
    }
    this.mesh.geometry.attributes.position.needsUpdate = true
  }
}
/** Remembers where a hand-flown or driven vehicle has been, so Trail can draw it. */
export class Past {
  points: T.Vector3[] = []
  add(p: T.Vector3) { const l = this.points[this.points.length - 1]; if (!l || l.distanceTo(p) > .06) { this.points.push(p.clone()); if (this.points.length > 260) this.points.shift() } }
  at = (f: number, out: T.Vector3) => { const n = this.points.length, at = f * (n - 1), i = Math.floor(at); if (n) out.copy(this.points[i]).lerp(this.points[Math.min(n - 1, i + 1)], at - i) }
}
