import { useCallback, useRef } from 'react'
import { NavCanvas } from './NavCanvas'
import './NavDemo.css'

// Walls as fractions of the arena: x, y, width, height.
const WALLS = [[.14, 0, .016, .42], [.14, .62, .016, .38], [.14, .62, .17, .03], [.32, .2, .2, .03], [.32, .2, .016, .32], [.5, .5, .016, .5], [.38, .74, .05, .09], [.6, 0, .016, .34], [.6, .5, .2, .03],
  [.72, .16, .055, .1], [.8, .5, .016, .24], [.9, .2, .1, .03], [.66, .76, .05, .09], [.22, .36, .04, .07], [.9, .82, .045, .08], [.42, .36, .04, .07]]

export function NavDemo() {
  const area = useRef<HTMLElement>(null)
  const paint = useCallback((g: CanvasRenderingContext2D, w: number, h: number) => {
    WALLS.forEach(([x, y, a, b]) => g.fillRect(x * w, y * h, Math.max(a * w, 8), Math.max(b * h, 8)))
  }, [])
  return (
    <section className="nav-demo" ref={area} aria-label="Path planning demo">
      <NavCanvas area={area} paint={paint} drawObstacles hint="Click a spot to set the goal. This sketch runs in your browser and shows the principle. It is not the ROS 2 code." />
    </section>
  )
}
