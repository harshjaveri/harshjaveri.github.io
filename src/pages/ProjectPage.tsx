import { projects, type Project } from '../content'
import { ExplodeViewer } from '../components/ExplodeViewer'
import { NavDemo } from '../components/NavDemo'
import { Picture } from '../components/Picture'
import { Corners } from '../components/ProjectCard'
import { useActiveSection } from '../lib/hooks'
import './ProjectPage.css'

export function ProjectPage({ project: p }: { project: Project }) {
  const next = projects[(projects.indexOf(p) + 1) % projects.length]
  const parts = [['p-overview', 'Overview'], ['p-steps', 'How it works'], ...(p.demo ? [['p-demo', 'Demo']] : [])]
  const active = useActiveSection(parts.map(x => x[0]), p.slug)
  const go = (id: string) => {
    const n = document.getElementById(id)!
    n.scrollIntoView(); n.focus({ preventScroll: true })
  }
  return (
    <article className="project">
      <header className="wrap project-head">
        <a className="link" href="#work">All projects</a>
        <h1>{p.title}</h1>
        <p className="project-lead">{p.summary}</p>
        <dl>
          <div><dt>Type</dt><dd>{p.category}</dd></div>
          {p.year && <div><dt>Year</dt><dd>{p.year}</dd></div>}
          {p.repo && <div><dt>Code</dt><dd><a className="link" href={p.repo}>View on GitHub</a></dd></div>}
        </dl>
      </header>
      <nav className="project-bar wrap" aria-label="On this page">
        {parts.map(([id, label]) => <button key={id} onClick={() => go(id)} aria-current={active === id ? 'true' : undefined}>{label}</button>)}
        {p.repo && <a href={p.repo}>Code</a>}
      </nav>
      <figure className="project-image">
        <div style={{ viewTransitionName: `img-${p.slug}` }}><Picture name={p.image} alt={p.alt} sizes="100vw" eager /></div>
        <figcaption className="wrap">{p.imageNote}</figcaption>
      </figure>
      <section id="p-overview" tabIndex={-1} className="wrap project-body">
        <h2 data-reveal>What it does</h2>
        <div className="project-overview" data-reveal>{p.overview.map(t => <p key={t}>{t}</p>)}</div>
      </section>
      <section id="p-steps" tabIndex={-1} className="wrap project-body">
        <h2 data-reveal>How it works</h2>
        <ol className="project-steps">
          {p.steps.map((s, i) => <li key={s.title} data-reveal><span aria-hidden="true">{i + 1}</span><h3>{s.title}</h3><p>{s.text}</p></li>)}
        </ol>
        {p.testing && <><h2 data-reveal>Built to be tested</h2>
          <ol className="project-steps">
            {p.testing.map((s, i) => <li key={s.title} data-reveal><span aria-hidden="true">{i + 1}</span><h3>{s.title}</h3><p>{s.text}</p></li>)}
          </ol></>}
        {p.facts && <><h2 data-reveal>In numbers</h2><dl className="project-facts" data-reveal>{p.facts.map(f => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl></>}
      </section>
      {p.demo && <div id="p-demo" tabIndex={-1} className="wrap">{p.demo === 'nav' ? <NavDemo /> : <ExplodeViewer />}</div>}
      <div className="wrap project-body">
        <h2>Built with</h2>
        <div><ul className="project-stack">{p.stack.map(s => <li key={s}>{s}</li>)}</ul>{p.credit && <p className="project-credit">{p.credit}</p>}</div>
      </div>
      <a className="next" href={`#project-${next.slug}`}>
        <div className="wrap"><p>Next project</p><strong>{next.title}</strong>
          <div className="next-image"><Picture name={next.image} alt="" sizes="30vw" /><Corners /></div></div>
      </a>
    </article>
  )
}
