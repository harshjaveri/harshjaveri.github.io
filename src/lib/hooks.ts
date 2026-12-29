import { useEffect, useState, useSyncExternalStore } from 'react'

const media = (q: string) => (cb: () => void) => { const m = matchMedia(q); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb) }
const QUIET = '(prefers-reduced-motion: reduce)'
export const useReducedMotion = () => useSyncExternalStore(media(QUIET), () => matchMedia(QUIET).matches)

/** Current #hash without the leading #. */
export const useHash = () =>
  useSyncExternalStore(cb => { addEventListener('hashchange', cb); return () => removeEventListener('hashchange', cb) }, () => location.hash.slice(1))

/** Adds .in to [data-reveal] elements as they scroll into view. */
export function useReveals(key: string) {
  useEffect(() => {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { rootMargin: '0px 0px -8% 0px' })
    document.querySelectorAll('[data-reveal]').forEach(n => io.observe(n))
    return () => io.disconnect()
  }, [key])
}

/** Id of the section crossing the middle of the screen. */
export function useActiveSection(ids: string[], key: string) {
  const [active, setActive] = useState('')
  useEffect(() => {
    setActive('')
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) setActive(e.target.id)
      else setActive(a => (a === e.target.id ? '' : a))
    }), { rootMargin: '-45% 0px -54% 0px' })
    ids.forEach(id => { const n = document.getElementById(id); if (n) io.observe(n) })
    return () => io.disconnect()
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  return active
}
