import { about, experience, projects } from '../content'
import './About.css'

export function About() {
  return (
    <section id="about" className="about wrap" aria-labelledby="about-title">
      <h2 id="about-title" className="side-title" data-reveal>About</h2>
      <p className="about-statement" data-reveal>
        {about.statement.split(' ').map((w, i) => <span key={i} style={{ '--i': i } as React.CSSProperties}>{w} </span>)}
      </p>
      <p className="about-body" data-reveal>{about.body}</p>
      {/* Roles are spelled out because the phone layout changes display, which would drop the table meaning. */}
      <table className="loop" role="table" aria-label="How each project senses, decides and acts" data-reveal>
        <thead role="rowgroup"><tr role="row">{['Project', 'Sense', 'Decide', 'Act'].map(h => <th key={h} role="columnheader" scope="col">{h}</th>)}</tr></thead>
        <tbody role="rowgroup">
          {about.loop.map(r => (
            <tr key={r.slug} role="row">
              <th role="rowheader" scope="row"><a href={`#project-${r.slug}`}>{projects.find(p => p.slug === r.slug)!.title}</a></th>
              {([['Sense', r.sense], ['Decide', r.decide], ['Act', r.act]]).map(([k, v]) => <td key={k} role="cell"><span className="loop-label" aria-hidden="true">{k}</span>{v}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="experience" aria-label="Education and experience">
        {experience.map(e => <li key={e.period + e.role} data-reveal><span>{e.period}</span><strong>{e.role}</strong><span>{e.place}</span></li>)}
      </ul>
    </section>
  )
}
