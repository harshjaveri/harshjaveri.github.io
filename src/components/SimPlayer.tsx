import { useEffect, useRef, useState } from 'react'
import type { Sim, Snapshot, View } from '../sim/stage'
import './SimPlayer.css'

type Starter = (canvas: HTMLCanvasElement, tell: (s: Snapshot) => void) => Sim
type Run = { id: string; name: string; note: string }
type Setup = { open: () => Promise<{ start: Starter }>; runs?: Run[]; asks?: string[]; about: string; canvas: string }

const SETUPS: Record<'house' | 'delivery' | 'search', Setup> = {
  house: {
    open: () => import('../sim/house'), asks: ['Red chair', 'Refrigerator', 'Blue suitcase', 'Blue chair', 'Purple chair'],
    canvas: '3D view of the house with the robot searching it',
    about: 'A simplified browser version. The house plan, object positions and search spots are the project’s own. The camera, detector and driving are simplified and sped up.',
  },
  delivery: {
    open: () => import('../sim/delivery'), canvas: '3D view of the delivery site with the drone',
    about: 'The first three are real recorded simulator flights, replayed as saved. The white ring shows where the drone believes it is. Flying it yourself is a simple game on the same site, not the project’s physics.',
    runs: [{ id: 'fly', name: 'Fly it yourself', note: 'Deliver the package' }, { id: 'normal', name: 'Normal site', note: 'Recorded flight' }, { id: 'wind', name: 'Strong wind', note: 'Recorded, 7.3 m/s' }, { id: 'blank_fail', name: 'Blank floor', note: 'Recorded, gives up' }],
  },
  search: {
    open: () => import('../sim/search'), canvas: '3D view of the building with the drones searching it',
    about: 'The last four are real recorded simulator flights, replayed as saved. Each drone paints the floor it has searched. Searching it yourself is a simple game in the same building, not the project’s physics.',
    runs: [{ id: 'fly', name: 'Search it yourself', note: 'Find five boxes' }, { id: 'two', name: 'Two drones', note: 'Recorded search' }, { id: 'one', name: 'One drone', note: 'Same building, recorded' }, { id: 'plain_two', name: 'Plain floor', note: 'Recorded, with scanner' }, { id: 'no_scanner', name: 'No scanner', note: 'Recorded, crashes' }],
  },
}
const KEYS: Record<string, [number, number]> = { ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] }
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`

export type SimKind = keyof typeof SETUPS
export function SimPlayer({ kind, image, first }: { kind: SimKind; image: string; first?: string }) {
  const s = SETUPS[kind]
  const canvas = useRef<HTMLCanvasElement>(null), frame = useRef<HTMLDivElement>(null), sim = useRef<Sim | null>(null), keys = useRef(new Set<string>()), alive = useRef(true)
  const [state, setState] = useState<'idle' | 'loading' | 'on' | 'failed'>('idle')
  const [snap, setSnap] = useState<Snapshot | null>(null)
  const [run, setRun] = useState(first ?? s.runs?.[1].id ?? ''), [view, setView] = useState<View>('overview'), [rate, setRate] = useState(2)
  const [text, setText] = useState(''), [knob, setKnob] = useState([0, 0]), [busy, setBusy] = useState(false)
  const fly = run === 'fly'

  useEffect(() => { alive.current = true; return () => { alive.current = false; sim.current?.dispose(); sim.current = null } }, [])

  const show = (v: View) => { setView(v); sim.current?.view(v) }
  const choose = async (id: string) => {
    setRun(id); setBusy(true); keys.current.clear(); setKnob([0, 0])
    try { await sim.current?.load(id) } catch { setState('failed') }
    if (!alive.current) return
    setBusy(false); show(id === 'fly' ? 'follow' : 'overview')
    if (id === 'fly') frame.current?.focus({ preventScroll: true })
  }
  const begin = async (ask?: string) => {
    if (sim.current) { if (ask) sim.current.command(ask); return }
    setState('loading')
    try {
      const { start } = await s.open()
      if (!alive.current || !canvas.current) return
      sim.current = start(canvas.current, setSnap)
      sim.current.speed(rate)
      if (s.runs) await sim.current.load(run)
      if (!alive.current) return
      setState('on'); show(fly ? 'follow' : 'overview'); frame.current?.focus({ preventScroll: true })
      if (kind === 'house') sim.current.command(ask ?? s.asks![0])
    } catch (e) { console.warn(e); sim.current?.dispose(); sim.current = null; setState('failed') }
  }
  const steer = () => { let x = 0, y = 0; for (const k of keys.current) { x += KEYS[k][0]; y += KEYS[k][1] } sim.current?.steer(x, y) }
  const key = (e: React.KeyboardEvent, down: boolean) => {
    if (!fly || state !== 'on' || !(e.code in KEYS) || e.ctrlKey || e.metaKey || e.altKey) return
    e.preventDefault(); if (down) keys.current.add(e.code); else keys.current.delete(e.code); steer()
  }
  const thumb = (e: React.PointerEvent<HTMLDivElement>) => {
    const b = e.currentTarget.getBoundingClientRect(); let x = (e.clientX - b.left) / b.width * 2 - 1, y = 1 - (e.clientY - b.top) / b.height * 2
    const l = Math.max(1, Math.hypot(x, y)); x /= l; y /= l; setKnob([x, y]); sim.current?.steer(x, y)
  }
  const drop = () => { setKnob([0, 0]); sim.current?.steer(0, 0) }

  return (
    <section className="sim" aria-label="Simulation">
      {s.runs && <div className="sim-runs" role="group" aria-label="Choose a flight">
        {s.runs.map(r => <button key={r.id} aria-pressed={run === r.id} onClick={() => state === 'on' ? choose(r.id) : setRun(r.id)}><strong>{r.name}</strong><span>{r.note}</span></button>)}
      </div>}
      <div className={`sim-frame is-${state}`} ref={frame} tabIndex={state === 'on' ? 0 : -1} role="group" aria-label={fly ? 'Flight. Steer with the arrow keys' : 'Simulation view'}
        onKeyDown={e => key(e, true)} onKeyUp={e => key(e, false)} onBlur={() => { keys.current.clear(); sim.current?.steer(0, 0) }}>
        <canvas ref={canvas} role="img" aria-label={s.canvas} />
        {state !== 'on' && <div className="sim-poster">
          <img src={`./work/${image}-1600.webp`} srcSet={`./work/${image}-800.webp 800w, ./work/${image}-1600.webp 1600w`} sizes="100vw" alt="" />
          {state === 'failed' ? <p className="sim-fail" role="alert">The simulation could not start here. The video below shows a real run.</p>
            : <button className="button is-solid" onClick={() => begin()} disabled={state === 'loading'}>{state === 'loading' ? 'Loading' : 'Start simulation'}</button>}
        </div>}
        <p className="sim-badge">Simulation only</p>
        {state === 'on' && snap && <>
          <dl className="sim-stats">{snap.stats.map(x => <div key={x.label}><dt>{x.label}</dt><dd className={x.tone && `is-${x.tone}`}>{x.value}</dd></div>)}</dl>
          <p className={`sim-message ${snap.message.tone ? `is-${snap.message.tone}` : ''}`} role="status">{busy ? 'Loading flight' : snap.message.text}</p>
        </>}
        {state === 'on' && fly && <div className="sim-stick" aria-hidden="true" onPointerDown={e => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); thumb(e) }} onPointerMove={e => e.currentTarget.hasPointerCapture(e.pointerId) && thumb(e)} onPointerUp={drop} onPointerCancel={drop}>
          <i style={{ translate: `${knob[0] * 38}px ${-knob[1] * 38}px` }} /></div>}
      </div>
      <div className="sim-controls">
        {s.asks && <>
          <form onSubmit={e => { e.preventDefault(); if (text.trim()) { begin(text); setText('') } }}>
            <label htmlFor="sim-ask">Tell the robot</label><input id="sim-ask" value={text} onChange={e => setText(e.target.value)} placeholder="go to the lamp" maxLength={60} autoComplete="off" /><button className="sim-button" type="submit">Go</button>
          </form>
          <div className="sim-asks">{s.asks.map(a => <button className="sim-button" key={a} onClick={() => begin(a.toLowerCase())}>{a}</button>)}</div>
        </>}
        {state === 'on' && <>
          {s.runs && !fly && snap && <>
            <button className="sim-button sim-play" onClick={() => sim.current?.play(!snap.playing)}>{snap.playing ? 'Pause' : snap.t >= snap.end ? 'Replay' : 'Play'}</button>
            <label className="sim-time"><span className="sr">Time in the flight</span><input type="range" min={0} max={1000} value={snap.end ? Math.round(snap.t / snap.end * 1000) : 0} onChange={e => sim.current?.seek(+e.target.value / 1000)} aria-valuetext={`${Math.round(snap.t)} of ${Math.round(snap.end)} seconds`} /><span>{clock(snap.t)} / {clock(snap.end)}</span></label>
            <button className="sim-button" onClick={() => { const r = rate === 2 ? 4 : rate === 4 ? 1 : 2; setRate(r); sim.current?.speed(r) }} aria-label={`Speed ${rate} times. Change speed`}>{rate}x</button>
          </>}
          {fly && <><button className="sim-button" onClick={() => choose('fly')}>Start again</button><p className="sim-hint">Arrow keys or WASD. On a phone, use the stick.</p></>}
          {kind === 'house' && <button className="sim-button" onClick={() => sim.current?.forget()}>Clear memory</button>}
          <div className="sim-views" role="group" aria-label="Camera">{(['overview', 'follow'] as const).map(v => <button className="sim-button" key={v} aria-pressed={view === v} onClick={() => show(v)}>{v === 'overview' ? 'Overview' : 'Follow'}</button>)}</div>
        </>}
      </div>
      <p className="sim-about">{s.about}</p>
    </section>
  )
}
