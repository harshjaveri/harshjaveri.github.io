import { projects } from '../content'
import { ProjectCard } from './ProjectCard'
import './Work.css'

export function Work() {
  const main = projects.filter(p => !p.minor), minor = projects.filter(p => p.minor)
  return (
    <section id="work" className="work wrap" aria-labelledby="work-title">
      <h2 id="work-title" data-reveal>Selected projects</h2>
      <div className="work-grid">
        {main.map((p, i) => <ProjectCard key={p.slug} project={p} index={i + 1} sizes="(max-width: 760px) 92vw, 60vw" />)}
      </div>
      {minor.length > 0 && (
        <div className="also" data-reveal>
          <h3>Also built</h3>
          <ul>{minor.map(p => <li key={p.slug}><a href={`#project-${p.slug}`}><strong>{p.title}</strong><span>{p.summary}</span></a></li>)}</ul>
        </div>
      )}
    </section>
  )
}
