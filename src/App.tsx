import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Header } from './components/Header'
import { Footer } from './components/Footer'
import { Home } from './pages/Home'
import { ProjectPage } from './pages/ProjectPage'
import { profile, projects } from './content'
import { useHash, useReveals } from './lib/hooks'

const slugOf = (hash: string) => (hash.startsWith('project-') ? hash.slice(8) : '')

export function App() {
  const hash = useHash()
  // `shown` trails `hash` so a page change can run inside a view transition.
  const [shown, setShown] = useState(hash)
  const page = projects.find(p => p.slug === slugOf(shown))
  const first = useRef(true)

  useEffect(() => {
    if (hash === shown) return
    const swap = () => flushSync(() => setShown(hash))
    if (slugOf(hash) !== slugOf(shown) && document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(swap).ready.catch(() => {}) // a quick second click skips the first transition
    else setShown(hash)
  }, [hash]) // eslint-disable-line react-hooks/exhaustive-deps

  const key = page?.slug ?? 'home'
  useLayoutEffect(() => {
    document.title = page ? `${page.title}, ${profile.name}` : profile.name
    if (first.current && !shown) { first.current = false; return }
    const target = page ? null : document.getElementById(shown)
    if (target) target.scrollIntoView({ behavior: 'instant' as ScrollBehavior })
    else scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
    if (!first.current) document.getElementById('main')?.focus({ preventScroll: true })
    first.current = false
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  useReveals(key)

  return (
    <>
      <a className="skip" href="#main" onClick={e => { e.preventDefault(); document.getElementById('main')?.focus() }}>Skip to content</a>
      <Header page={key} />
      <main id="main" tabIndex={-1}>{page ? <ProjectPage key={page.slug} project={page} /> : <Home />}</main>
      <Footer />
    </>
  )
}
