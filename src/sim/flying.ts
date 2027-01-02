/* Flying by hand: a deliberately simple browser game. It is not the physics of the recorded flights. */
export type Solid = { x: number; y: number; a: number; b: number; yaw: number; round: boolean }
const SIZE = .32

/** Pushes the drone out of anything solid. Returns true if it touched something. */
export function collide(p: { x: number; y: number }, solids: Solid[]) {
  let hit = false
  for (const s of solids) {
    const dx = p.x - s.x, dy = p.y - s.y
    if (Math.abs(dx) > 9 && Math.abs(dy) > 9) continue
    if (s.round) {
      const d = Math.hypot(dx, dy) || 1e-6, r = s.a + SIZE
      if (d < r) { p.x = s.x + dx / d * r; p.y = s.y + dy / d * r; hit = true }
      continue
    }
    const c = Math.cos(s.yaw), n = Math.sin(s.yaw), u = dx * c + dy * n, v = -dx * n + dy * c
    const qu = Math.max(-s.a, Math.min(s.a, u)), qv = Math.max(-s.b, Math.min(s.b, v)), d = Math.hypot(u - qu, v - qv)
    if (d >= SIZE) continue
    let nu: number, nv: number
    if (d > 1e-6) { nu = qu + (u - qu) / d * SIZE; nv = qv + (v - qv) / d * SIZE }
    else if (s.a - Math.abs(u) < s.b - Math.abs(v)) { nu = Math.sign(u || 1) * (s.a + SIZE); nv = v }
    else { nu = u; nv = Math.sign(v || 1) * (s.b + SIZE) }
    p.x = s.x + nu * c - nv * n; p.y = s.y + nu * n + nv * c; hit = true
  }
  return hit
}

export class Pilot {
  vx = 0; vy = 0; heading = 0; bumps = 0; time = 0; started = false
  private touching = false
  constructor(public x: number, public y: number, private solids: Solid[], private top: number) {}
  step(dt: number, sx: number, sy: number) {
    if (sx || sy) this.started = true
    if (!this.started) return false
    this.time += dt
    let bumped = false
    for (let left = dt; left > 0; left -= .02) {
      const h = Math.min(left, .02), k = 1 - Math.exp(-h * 3.2)
      this.vx += (sx * this.top - this.vx) * k; this.vy += (sy * this.top - this.vy) * k
      const was = { x: this.x, y: this.y }, p = { x: this.x + this.vx * h, y: this.y + this.vy * h }
      const hit = collide(p, this.solids)
      this.x = p.x; this.y = p.y
      if (hit) { this.vx = (p.x - was.x) / h; this.vy = (p.y - was.y) / h; if (!this.touching) { this.bumps++; bumped = true } }
      this.touching = hit
    }
    if (this.speed > .3) { const want = Math.atan2(this.vy, this.vx); this.heading += Math.atan2(Math.sin(want - this.heading), Math.cos(want - this.heading)) * Math.min(1, dt * 6) }
    return bumped
  }
  get speed() { return Math.hypot(this.vx, this.vy) }
}
