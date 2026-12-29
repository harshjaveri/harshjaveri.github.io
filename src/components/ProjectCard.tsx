import type { Project } from '../content'
import { Picture } from './Picture'
import './ProjectCard.css'

export const Corners = () => <span className="corners" aria-hidden="true"><i /><i /><i /><i /></span>

export function ProjectCard({ project: p, index, sizes }: { project: Project; index: number; sizes: string }) {
  return (
    <article className={`card card-${p.slug}`} data-reveal>
      <a className="card-main" href={`#project-${p.slug}`}>
        <div className="card-frame">
          <div className="card-image" style={{ viewTransitionName: `img-${p.slug}` }}><Picture name={p.image} alt={p.alt} sizes={sizes} /></div>
          <Corners />
          <span className="card-open">Open project</span>
        </div>
        <div className="card-text">
          <span className="card-no" aria-hidden="true">{index}</span>
          <h3>{p.title}</h3>
          <p className="card-summary">{p.summary}</p>
          <ul className="card-tags" aria-label="Built with">{p.stack.slice(0, 4).map(t => <li key={t}>{t}</li>)}</ul>
        </div>
      </a>
      <div className="card-foot">
        <p>{p.category}{p.year && `, ${p.year}`}</p>
        {p.repo && <a className="link" href={p.repo} aria-label={`Code for ${p.title} on GitHub`}>Code</a>}
      </div>
    </article>
  )
}
