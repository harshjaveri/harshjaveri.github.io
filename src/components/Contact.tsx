import { useRef, useState } from 'react'
import { profile } from '../content'
import './Contact.css'

export function Contact() {
  const [state, set] = useState<'idle' | 'copied' | 'failed'>('idle')
  const button = useRef<HTMLButtonElement>(null)
  const copy = async () => {
    try { await navigator.clipboard.writeText(profile.email); set('copied') } catch { set('failed') }
    setTimeout(() => set('idle'), 2200)
  }
  const pull = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const n = button.current!, b = n.parentElement!.getBoundingClientRect()
    n.style.translate = `${(e.clientX - b.left - b.width / 2) * 0.22}px ${(e.clientY - b.top - b.height / 2) * 0.22}px`
  }
  const more = [['GitHub', profile.email && profile.github], ['LinkedIn', profile.linkedin], ['Résumé', profile.resume]].filter(l => l[1])
  return (
    <section id="contact" className="contact" aria-labelledby="contact-title">
      <div className="wrap">
        <h2 id="contact-title" data-reveal>Building something that has to work in the real world?</h2>
        <div className="contact-row">
          {profile.email ? <>
          <a className="contact-mail" href={`mailto:${profile.email}`}>{profile.email}</a>
          <div className="magnet" onPointerMove={pull} onPointerLeave={() => { button.current!.style.translate = '' }}>
            <button ref={button} className={`copy is-${state}`} onClick={copy}>
              <span aria-live="polite">{state === 'copied' ? 'Copied' : state === 'failed' ? 'Select it by hand' : 'Copy email'}</span>
            </button>
          </div>
          </> : <a className="contact-mail" href={profile.github}>Find me on GitHub</a>}
        </div>
        {more.length > 0 && <ul className="contact-links">{more.map(([t, u]) => <li key={t}><a className="link" href={u}>{t}</a></li>)}</ul>}
      </div>
    </section>
  )
}
