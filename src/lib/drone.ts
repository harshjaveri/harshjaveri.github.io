/* The hero drone: the SolidWorks assembly, packed by tools/export_drone.py and drawn with three.js.
   It springs toward a target and leans into the acceleration, the way a real quadcopter has to. */
import { AmbientLight, BufferAttribute, BufferGeometry, CircleGeometry, Color, DirectionalLight, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PerspectiveCamera, PMREMGenerator, PointLight, Scene, SphereGeometry, Vector3, WebGLRenderer } from 'three'
import packed from './drone.bin?inline'

type Part = { name: string; n: number; i: number; s: number; c: number[]; p: number; nm: number; ix: number; at: { m: number[]; d: number[] }[] }
export type Drone = {
  /** Where to fly, in pixels from the top left of the canvas. */
  aim(x: number, y: number): void
  apart(on: boolean): void
  running(on: boolean): void
  resize(): void
  destroy(): void
}

function unpack() {
  const s = atob(packed.slice(packed.indexOf(',') + 1)), b = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i)
  const len = new DataView(b.buffer).getUint32(0, true), at = 4 + len
  const parts: Part[] = JSON.parse(new TextDecoder().decode(b.subarray(4, at)))
  return parts.map(p => {
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Int16Array(b.buffer.slice(at + p.p, at + p.p + p.n * 8)), 4, true))
    g.setAttribute('normal', new BufferAttribute(new Int8Array(b.buffer.slice(at + p.nm, at + p.nm + p.n * 4)), 4, true))
    g.setIndex(new BufferAttribute(new Uint16Array(b.buffer.slice(at + p.ix, at + p.ix + p.i * 2)), 1))
    // Stored corners run from -1 to 1. This puts them back at true size.
    const fit = new Matrix4().makeScale(p.s, p.s, p.s).setPosition(p.c[0], p.c[1], p.c[2])
    return { p, g, fit }
  })
}

// colour, roughness, metalness, glow
const LOOK: Record<string, [number, number, number, number?]> = {
  battery: [0x2bff55, .42, .05, .22], propeller: [0x1c211d, .3, .35], motor: [0xc9cfca, .26, 1], circuit: [0x14522a, .5, .1], 'electrical connector': [0x5d655f, .4, .3],
  'electrical connector2': [0x181b18, .5, .2], '8rods': [0x181b18, .5, .2], 'spider arm': [0x4a504b, .42, .45], 'spider top 2': [0x3a403b, .38, .5], Part2: [0x3a403b, .38, .5],
}
const STEEL: [number, number, number] = [0xd4dad5, .28, 1]

export function createDrone(canvas: HTMLCanvasElement, opts: { still: boolean; onMove: (x: number, y: number) => void; onReady: () => void }): Drone {
  const gl = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' })
  const scene = new Scene(), camera = new PerspectiveCamera(24, 1, .1, 50)
  camera.position.z = 10

  // Studio reflections, made here instead of loading an image.
  const studio = new Scene(); studio.background = new Color(0x050605)
  const lamp = (x: number, y: number, z: number, r: number, c: number, k: number) => {
    const m = new Mesh(new SphereGeometry(r, 20, 14), new MeshBasicMaterial({ color: new Color(c).multiplyScalar(k) })); m.position.set(x, y, z); studio.add(m)
  }
  lamp(-5, 6, 4, 2.4, 0xffffff, 9); lamp(6, 3, -3, 2.2, 0x9dffb0, 4); lamp(3, 7, 5, 1.2, 0xffffff, 7); lamp(0, -7, 2, 3, 0x6bff88, .5)
  const pm = new PMREMGenerator(gl), env = pm.fromScene(studio, .03)
  scene.environment = env.texture; pm.dispose()
  const key = new DirectionalLight(0xffffff, 2.6); key.position.set(-3, 6, 5)
  const rim = new DirectionalLight(0x8dffa4, 1.7); rim.position.set(5, 1, -4)
  scene.add(key, rim, new AmbientLight(0xdfe8df, .35))

  const place = new Group(), tilt = new Group(), model = new Group()
  model.rotation.x = -Math.PI / 2; tilt.add(model); place.add(tilt); scene.add(place)
  const glow = new PointLight(0x3cff5a, .2, 3); glow.position.set(0, -.6, .4); tilt.add(glow)

  const spin = new Matrix4(), base = new Matrix4(), tmp = new Matrix4()
  const discs: Mesh[] = [], discMat = new MeshBasicMaterial({ color: 0x9dffb0, transparent: true, opacity: 0, side: DoubleSide, depthWrite: false })
  const parts = unpack().map(({ p, g, fit }) => {
    const [color, roughness, metalness, e] = LOOK[p.name] ?? STEEL
    const mesh = new InstancedMesh(g, new MeshStandardMaterial({ color, roughness, metalness, emissive: e ? color : 0, emissiveIntensity: e ?? 0, side: DoubleSide }), p.at.length)
    mesh.frustumCulled = false; model.add(mesh)
    const prop = p.name === 'propeller'
    const at = p.at.map(({ m, d }, i) => {
      if (prop) { const disc = new Mesh(new CircleGeometry(p.s, 48), discMat); disc.userData = { m, d }; discs.push(disc); model.add(disc) }
      return { rest: new Matrix4().set(m[0], m[3], m[6], 0, m[1], m[4], m[7], 0, m[2], m[5], m[8], 0, 0, 0, 0, 1).multiply(fit), m, d, dir: (m[9] * m[10] > 0) ? 1 : -1, i }
    })
    return { mesh, at, prop }
  })
  let angle = .4, open = 0, openTo = 0
  const pose = (all: boolean) => {
    for (const { mesh, at, prop } of parts) {
      if (!all && !prop) continue
      for (const a of at) {
        base.copy(a.rest)
        if (prop) base.premultiply(spin.makeRotationZ(angle * a.dir))
        tmp.makeTranslation(a.m[9] + a.d[0] * open, a.m[10] + a.d[1] * open, a.m[11] + a.d[2] * open)
        mesh.setMatrixAt(a.i, tmp.multiply(base))
      }
      mesh.instanceMatrix.needsUpdate = true
    }
    for (const c of discs) { const { m, d } = c.userData; c.position.set(m[9] + d[0] * open, m[10] + d[1] * open, m[11] + d[2] * open) }
  }

  let w = 1, h = 1, halfH = 1, size = 1
  const at = new Vector3(), v = new Vector3(), goal = new Vector3(), look = { x: 0, y: 0 }
  const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n))
  /** Resting place: beside the name on wide screens, above it on narrow ones, so the name stays readable. */
  const home = () => w > 760 ? { x: w * .79, y: h * .27 } : { x: w * .56, y: h * .2 }
  let lastAim = -1e9, clock = 0
  const toWorld = (x: number, y: number, out: Vector3) => out.set((x / w * 2 - 1) * halfH * w / h, (1 - y / h * 2) * halfH, 0)
  const setGoal = (x: number, y: number) => {
    const r = size * .1
    toWorld(clamp(x, r + w * .08, w * .92 - r), clamp(y, h * (w > 760 ? .24 : .17), h * (w > 760 ? .62 : .5)), goal)
  }
  const resize = () => {
    w = canvas.clientWidth || 1; h = canvas.clientHeight || 1
    gl.setPixelRatio(Math.min(devicePixelRatio, w > 760 ? 2 : 1.75)); gl.setSize(w, h, false)
    camera.aspect = w / h; camera.updateProjectionMatrix(); halfH = Math.tan(camera.fov * Math.PI / 360) * camera.position.z
    size = w > 760 ? Math.min(w * .36, h * .62) : Math.min(w * .66, h * .3)
    model.scale.setScalar(size / h * 2 * halfH / .3) // .3 m is the airframe with its propellers, tip to tip
    const p = home(); setGoal(p.x, p.y)
    if (opts.still) at.copy(goal)
    if (!raf) draw(0)
  }

  let raf = 0, then = 0, live = false, dead = false
  const step = new Vector3()
  function draw(dt: number) {
    clock += dt
    if (!opts.still) {
      if (openTo) { setGoal(w > 760 ? w * .7 : w * .5, w > 760 ? h * .44 : h * .36) }
      else if (clock - lastAim > 4) { const p = home(); setGoal(p.x + Math.sin(clock * .5) * w * .035, p.y + Math.sin(clock * .83) * h * .05) }
    }
    step.copy(goal).sub(at).multiplyScalar(9).addScaledVector(v, -4.6)
    v.addScaledVector(step, dt); at.addScaledVector(v, dt)
    const lift = openTo ? 0 : 1
    place.position.set(at.x, at.y + Math.sin(clock * 1.7) * .03 * lift, 0)
    const k = 1 - Math.exp(-dt * 6), roll = clamp(-step.x * .075, -.6, .6) * lift, pitch = clamp(-step.y * .05, -.35, .35) * lift
    tilt.rotation.z += (roll - tilt.rotation.z) * k
    tilt.rotation.x += (.5 + pitch + look.y * (openTo ? .5 : .16) - tilt.rotation.x) * k
    model.rotation.z += (.42 + look.x * (openTo ? 1.5 : .45) - model.rotation.z) * k
    const was = open; open += (openTo - open) * (1 - Math.exp(-dt * 4)); if (Math.abs(openTo - open) < .001) open = openTo
    angle += dt * 34 * (1 - open); discMat.opacity = opts.still ? 0 : .075 * (1 - open)
    place.scale.setScalar(1 - open * .12)
    pose(was !== open || dt === 0)
    gl.render(scene, camera)
    opts.onMove((at.x / (halfH * w / h) + 1) / 2 * w, (1 - at.y / halfH) / 2 * h)
  }
  const loop = (t: number) => { raf = requestAnimationFrame(loop); const dt = Math.min((t - then) / 1000, .04); then = t; if (dt > 0) draw(dt) }
  const start = () => { if (!raf && live && !dead && !opts.still) { then = performance.now(); raf = requestAnimationFrame(loop) } }
  const stop = () => { cancelAnimationFrame(raf); raf = 0 }

  resize(); toWorld(w * .8, -h * .4, at)
  if (opts.still) { at.copy(goal); tilt.rotation.x = .5; model.rotation.z = .42 }
  draw(0); opts.onReady()
  return {
    aim(x, y) { if (opts.still) return; lastAim = clock; look.x = x / w * 2 - 1; look.y = y / h * 2 - 1; setGoal(x, y) },
    apart(on) { openTo = on ? 1 : 0; if (!on) lastAim = -1e9; if (opts.still) { open = openTo; const p = home(); on ? setGoal(w > 760 ? w * .7 : w * .5, h * .46) : setGoal(p.x, p.y); at.copy(goal); draw(0) } },
    running(on) { live = on; on ? start() : stop() },
    resize,
    destroy() {
      dead = true; stop(); env.dispose()
      scene.traverse(o => { if (o instanceof Mesh) { o.geometry.dispose(); o.material.dispose() } }); gl.dispose()
    },
  }
}
