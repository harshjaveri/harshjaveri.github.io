import { useEffect, useRef, useState } from 'react'
import { hero, profile } from '../content'
import type { Drone } from '../lib/drone'
import { useReducedMotion } from '../lib/hooks'
import { NAME } from '../lib/nameGlyphs'
import './Hero.css'

export function Hero() {
  const area = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null), drone = useRef<Drone | null>(null)
  const still = useReducedMotion()
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [apart, setApart] = useState(false)
  const [paused, setPaused] = useState(false)
  const seen = useRef(true), hold = useRef(false)
  const sync = () => drone.current?.running(seen.current && !hold.current && !document.hidden)

  useEffect(() => {
    let gone = false
    const root = area.current!, cv = canvas.current!
    const lamps = [...root.querySelectorAll('radialGradient')], words = [...root.querySelectorAll<SVGElement>('svg[data-word]')]
    // The battery lights the letters underneath, so the gradient in each word follows the drone.
    let boxes: { x: number; y: number; k: number }[] = []
    const measure = () => {
      const o = root.getBoundingClientRect()
      boxes = words.map((n, i) => { const b = n.getBoundingClientRect(), [x, y, w] = NAME[i].box, k = w / b.width; return { x: x - (b.left - o.left) * k, y: y - (b.top - o.top) * k, k } })
    }
    const light = (x: number, y: number) => lamps.forEach((l, i) => {
      l.setAttribute('cx', (boxes[i].x + x * boxes[i].k).toFixed(0)); l.setAttribute('cy', (boxes[i].y + y * boxes[i].k).toFixed(0))
      l.setAttribute('r', (Math.min(root.clientWidth * .3, 330) * boxes[i].k).toFixed(0))
    })
    measure()
    // three.js arrives after the text is on screen.
    import('../lib/drone').then(({ createDrone }) => {
      if (gone) return
      drone.current = createDrone(cv, { still, onMove: light, onReady: () => setState('ready') }); sync()
    }).catch(() => !gone && setState('failed'))
    const ro = new ResizeObserver(() => { measure(); drone.current?.resize() }); ro.observe(root)
    const io = new IntersectionObserver(([e]) => { seen.current = e.isIntersecting; sync() }); io.observe(root)
    const lost = (e: Event) => { e.preventDefault(); drone.current?.running(false); setState('failed') }
    document.addEventListener('visibilitychange', sync); cv.addEventListener('webglcontextlost', lost)
    return () => { gone = true; ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', sync); cv.removeEventListener('webglcontextlost', lost); drone.current?.destroy(); drone.current = null }
  }, [still])

  const aim = (e: React.PointerEvent) => {
    if ((e.target as Element).closest('a, button')) return
    const o = area.current!.getBoundingClientRect(); drone.current?.aim(e.clientX - o.left, e.clientY - o.top)
  }
  return (
    <section className={`hero is-${state}`} ref={area} aria-label="Introduction" onPointerMove={aim} onPointerDown={aim}>
      <h1 className="hero-name">
        <span className="sr">{profile.name}</span>
        {NAME.map((n, i) => (
          <svg key={n.word} data-word viewBox={n.box.join(' ')} aria-hidden="true" className={`word word-${i}`}>
            <defs><radialGradient id={`lamp-${i}`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1"><stop offset="0" stopColor="#3dff5c" /><stop offset=".2" stopColor="#3dff5c" /><stop offset="1" stopColor="#f4f6f1" /></radialGradient></defs>
            {n.paths.map((d, k) => <path key={k} d={d} fill={state === 'ready' ? `url(#lamp-${i})` : undefined} style={{ '--i': i * 4 + k } as React.CSSProperties} />)}
          </svg>
        ))}
      </h1>
      <canvas className="hero-drone" ref={canvas} role="img" aria-label={hero.droneAlt} />
      {state === 'failed' && <img className="hero-fallback" src="./explode/00.webp" alt={hero.droneAlt} />}
      <div className="hero-intro">
        <p>{profile.intro}</p>
        <div className="hero-actions">
          <a className="button is-solid" href="#work">See the work</a>
          <a className="button" href="#contact">Contact</a>
        </div>
      </div>
      {state !== 'failed' && (
        <div className="hero-drone-controls">
          <p>{hero.droneNote} {!still && <><span className="for-mouse">{hero.mouse}</span><span className="for-touch">{hero.touch}</span></>}</p>
          <button aria-pressed={apart} onClick={() => { setApart(!apart); drone.current?.apart(!apart) }}>{apart ? 'Put it together' : 'Take it apart'}</button>
          {!still && <button onClick={() => { hold.current = !paused; setPaused(!paused); sync() }}>{paused ? 'Resume' : 'Pause'}</button>}
        </div>
      )}
    </section>
  )
}
