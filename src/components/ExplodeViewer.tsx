import { useEffect, useRef, useState } from 'react'
import './ExplodeViewer.css'

const COUNT = 28
const src = (i: number) => `./explode/${String(i).padStart(2, '0')}.webp`

/** Scrubs pre-rendered frames of the CAD assembly coming apart. Drag the image or use the slider. */
export function ExplodeViewer() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const frames = useRef<HTMLImageElement[]>([])
  const [f, setF] = useState(0)
  const [ready, setReady] = useState(0)
  const drag = useRef<{ x: number; f: number } | null>(null)

  useEffect(() => {
    let live = true
    frames.current = Array.from({ length: COUNT }, (_, i) => { const m = new Image(); m.onload = () => live && setReady(r => r + 1); m.src = src(i); return m })
    return () => { live = false }
  }, [])
  useEffect(() => {
    const m = frames.current[f]
    if (m?.complete && m.naturalWidth) canvas.current!.getContext('2d')!.drawImage(m, 0, 0)
  }, [f, ready])

  const move = (e: React.PointerEvent) => {
    if (!drag.current) return
    const w = canvas.current!.clientWidth
    setF(Math.max(0, Math.min(COUNT - 1, Math.round(drag.current.f + (e.clientX - drag.current.x) / w * COUNT * 1.4))))
  }
  return (
    <section className="explode" aria-labelledby="explode-title">
      <div className="explode-head"><h2 id="explode-title">Pull it apart</h2><p>Drag across the drone, or use the slider.</p></div>
      <canvas ref={canvas} width={900} height={675} role="img" aria-label="The quadcopter assembly separating into its parts"
        onPointerDown={e => { drag.current = { x: e.clientX, f }; e.currentTarget.setPointerCapture(e.pointerId) }} onPointerMove={move}
        onPointerUp={() => { drag.current = null }} onPointerCancel={() => { drag.current = null }} />
      <label><span>Assembled</span>
        <input id="explode-range" type="range" min={0} max={COUNT - 1} value={f} onChange={e => setF(+e.target.value)} aria-label="Separation" style={{ '--p': f / (COUNT - 1) } as React.CSSProperties} />
        <span>Apart</span></label>
      {ready < COUNT && <progress value={ready} max={COUNT} aria-label="Loading frames" />}
    </section>
  )
}
