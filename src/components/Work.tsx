import { projects } from '../content'
import { ProjectCard } from './ProjectCard'
import './Work.css'

const SIZES = { large: '(max-width: 760px) 92vw, 66vw', medium: '(max-width: 760px) 92vw, 48vw', small: '(max-width: 760px) 92vw, 24vw' }

export function Work() {
  const minor = projects.filter(p => p.minor), cards = projects.filter(p => !p.minor)
  const at = (size: keyof typeof SIZES) => cards.filter(p => (p.size ?? 'small') === size).map(p => <ProjectCard key={p.slug} project={p} index={cards.indexOf(p) + 1} size={size} sizes={SIZES[size]} />)
  return (
    <section id="work" className="work wrap" aria-labelledby="work-title">
      <h2 id="work-title" data-reveal>Selected projects</h2>
      <div className="work-large">{at('large')}</div>
      <div className="work-medium">{at('medium')}</div>
      <div className="work-small">{at('small')}</div>
      {minor.length > 0 && (
        <div className="also" data-reveal>
          <h3>Also built</h3>
          <ul>{minor.map(p => <li key={p.slug}><a href={`#project-${p.slug}`}><strong>{p.title}</strong><span>{p.summary}</span></a></li>)}</ul>
        </div>
      )}
    </section>
  )
}
