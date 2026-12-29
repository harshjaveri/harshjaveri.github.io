import { useState } from 'react'
import { projects, skills } from '../content'
import './Skills.css'

const first = skills[0].items[0].name

export function Skills() {
  const [name, pick] = useState(first)
  const used = skills.flatMap(g => g.items).find(s => s.name === name)!.in.map(s => projects.find(p => p.slug === s)!)
  return (
    <section id="skills" className="skills wrap" aria-labelledby="skills-title">
      <h2 id="skills-title" data-reveal>What I use, and where I used it</h2>
      <div className="skills-list">
        {skills.map(g => (
          <div className="skills-row" key={g.group} data-reveal>
            <h3>{g.group}</h3>
            <div>
              {g.items.map(s => (
                <button key={s.name} aria-pressed={s.name === name} onPointerEnter={e => e.pointerType === 'mouse' && pick(s.name)} onFocus={() => pick(s.name)} onClick={() => pick(s.name)}>{s.name}</button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <aside className="skills-proof" aria-live="polite">
        <p><strong>{name}</strong> used in</p>
        <ul key={name}>
          {used.map(p => (
            <li key={p.slug}><a href={`#project-${p.slug}`}><img src={`./work/${p.image}-800.webp`} alt="" width={800} height={600} loading="lazy" /><span>{p.title}</span></a></li>
          ))}
        </ul>
      </aside>
    </section>
  )
}
