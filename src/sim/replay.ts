/* The clock behind every simulation: loading a run, playing, scrubbing, and passing news to the page. */
import * as T from 'three'
import { Stage, clamp, type Scene, type Sim, type Snapshot, type View } from './stage'

export type Show = Scene & { end: number; go(t: number, dt: number): void }
export type HandFlown = Scene & { fly(dt: number, right: number, up: number): void }
export type Loaded = { root: T.Object3D; show: Show | HandFlown }

export class Flights implements Sim {
  private stage: Stage
  private show: Show | HandFlown | null = null
  private t = 0
  private rate = 2
  private playing: boolean
  private stick = [0, 0]
  private turn = 0
  private dead = false

  constructor(canvas: HTMLCanvasElement, private open: (run: string, small: boolean) => Promise<Loaded>, tell: (s: Snapshot) => void) {
    this.stage = new Stage(canvas)
    this.playing = !this.stage.still
    this.stage.onTick = dt => {
      const s = this.show
      if (!s) return
      if ('fly' in s) { s.fly(dt, this.stick[0], this.stick[1]); return }
      const before = this.t
      if (this.playing) this.t = Math.min(s.end, this.t + dt * this.rate)
      if (this.t >= s.end) this.playing = false
      s.go(this.t, this.t - before)
    }
    this.stage.onTell = () => { if (this.show) tell(this.snapshot()) }
  }
  private snapshot(): Snapshot {
    const s = this.show!, replay = 'go' in s
    return { stats: s.stats(), message: s.message(), t: replay ? this.t : 0, end: replay ? s.end : 0, playing: this.playing }
  }
  async load(run: string) {
    const turn = ++this.turn, { root, show } = await this.open(run, this.stage.small)
    if (this.dead || turn !== this.turn) return
    this.t = 0; this.stick = [0, 0]; this.show = show; this.playing = !this.stage.still
    if ('go' in show) show.go(0, 0); else show.fly(0, 0, 0)
    this.stage.show(root, show)
  }
  play(on: boolean) { const s = this.show; if (on && s && 'go' in s && this.t >= s.end) this.t = 0; this.playing = on }
  seek(part: number) { const s = this.show; if (s && 'go' in s) this.t = clamp(part, 0, 1) * s.end }
  speed(x: number) { this.rate = x }
  view(v: View) { this.stage.setView(v) }
  steer(right: number, up: number) { const l = Math.max(1, Math.hypot(right, up)); this.stick = [right / l, up / l] }
  command() {}
  forget() {}
  dispose() { this.dead = true; this.stage.dispose() }
}
