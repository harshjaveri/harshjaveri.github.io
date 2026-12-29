import { useEffect, useRef, useState } from 'react'
import { profile } from '../content'
import { useActiveSection } from '../lib/hooks'
import { Logo } from './Logo'
import './Header.css'

export const links = [['work', 'Work'], ['about', 'About'], ['skills', 'Skills'], ['contact', 'Contact']]
const ids = links.map(l => l[0])

function Clock() {
  const [now, set] = useState(() => new Date())
  useEffect(() => { const t = setInterval(() => set(new Date()), 1000); return () => clearInterval(t) }, [])
  const text = now.toLocaleTimeString('en-GB', { timeZone: profile.timeZone })
  return <p className="clock">{profile.timeLabel} <time>{text}</time></p>
}

const Plus = () => <span className="plus" aria-hidden="true" />

export function Header({ page }: { page: string }) {
  const active = useActiveSection(ids, page)
  const current = page === 'home' ? active : 'work'
  const menu = useRef<HTMLDialogElement>(null)
  const close = () => menu.current?.close()
  return (
    <header className="header">
      <a className="brand" href="#top" aria-label={`${profile.name}, home`} onClick={e => { if (page === 'home') { e.preventDefault(); scrollTo({ top: 0 }); history.replaceState(null, '', location.pathname + location.search) } }}><Logo /></a>
      <Clock />
      <nav className="nav" aria-label="Main">
        {links.map(([id, label]) => <a key={id} href={`#${id}`} aria-current={current === id ? 'true' : undefined}><Plus />{label}</a>)}
      </nav>
      <button className="menu-button" onClick={() => menu.current?.showModal()} aria-haspopup="dialog"><Plus />Menu</button>
      <dialog ref={menu} className="menu" aria-label="Menu">
        <button className="menu-button is-close" onClick={close}><Plus />Close</button>
        <nav aria-label="Main, mobile">
          {links.map(([id, label], i) => <a key={id} href={`#${id}`} onClick={close} style={{ '--i': i } as React.CSSProperties}>{label}</a>)}
        </nav>
        <a className="link" href={profile.github}>GitHub</a>
      </dialog>
    </header>
  )
}
