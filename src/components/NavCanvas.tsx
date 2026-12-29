import { useEffect, useRef, useState, type RefObject } from 'react'
import { NavSim, type NavOptions } from '../lib/nav'
import { useReducedMotion } from '../lib/hooks'
import './NavCanvas.css'

type Props = { area: RefObject<HTMLElement | null>; paint: NavOptions['paintObstacles']; drawObstacles?: boolean; hint: string }

/** The live planner. `area` is the element that receives clicks. */
export function NavCanvas({ area, paint, drawObstacles, hint }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const sim = useRef<NavSim | null>(null)
  const quiet = useReducedMotion()
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    const el = area.current!, cv = canvas.current!
    const s = sim.current = new NavSim(cv, { paintObstacles: paint, drawObstacles, reducedMotion: quiet, onStatus: st => setPaused(st === 'paused') })
    let timer = 0
    const ro = new ResizeObserver(() => { clearTimeout(timer); timer = window.setTimeout(() => { s.layout(); s.start() }, 80) })
    ro.observe(cv)
    const io = new IntersectionObserver(([e]) => s.setVisible(e.isIntersecting)); io.observe(cv)
    const solid = (e: Event) => (e.target as Element).closest('a,button')
    const at = (e: PointerEvent | MouseEvent) => { const b = cv.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top } }
    const click = (e: MouseEvent) => { if (!solid(e)) s.setGoal(at(e)) }
    const move = (e: PointerEvent) => s.setPointer(e.pointerType === 'mouse' && !solid(e) ? at(e) : null)
    const leave = () => s.setPointer(null)
    el.addEventListener('click', click); el.addEventListener('pointermove', move); el.addEventListener('pointerleave', leave)
    return () => {
      clearTimeout(timer); ro.disconnect(); io.disconnect(); s.destroy()
      el.removeEventListener('click', click); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave)
    }
  }, [quiet]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <canvas ref={canvas} className="nav-canvas" aria-hidden="true" />
      <div className="nav-controls" data-solid>
        <p>{hint}</p>
        <div>
          <button className="chip" onClick={() => sim.current?.sendAnywhere()}>Pick a goal for it</button>
          {!quiet && <button className="chip" onClick={() => sim.current?.setPaused(!paused)}>{paused ? 'Resume' : 'Pause'}</button>}
        </div>
      </div>
    </>
  )
}
