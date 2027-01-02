import { projects, type Project } from '../content'
import { ExplodeViewer } from '../components/ExplodeViewer'
import { NavDemo } from '../components/NavDemo'
import { Picture } from '../components/Picture'
import { Corners } from '../components/ProjectCard'
import { SimPlayer } from '../components/SimPlayer'
import { useActiveSection } from '../lib/hooks'
import './ProjectPage.css'

export function ProjectPage({ project: p }: { project: Project }) {
  const next = projects[(projects.indexOf(p) + 1) % projects.length]
  const parts = [...(p.sim ? [['p-sim', 'Simulation']] : []), ['p-overview', 'Overview'], ['p-steps', 'How it works'], ...(p.demo ? [['p-demo', 'Demo']] : []), ...(p.results ? [['p-results', 'Results']] : []), ...(p.video ? [['p-video', 'Video']] : [])]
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
          {p.simOnly && <div><dt>Status</dt><dd><strong className="sim-only">Simulation only</strong></dd></div>}
          {p.year && <div><dt>Year</dt><dd>{p.year}</dd></div>}
          {p.repo && <div><dt>Code</dt><dd><a className="link" href={p.repo}>View on GitHub</a></dd></div>}
        </dl>
      </header>
      <nav className="project-bar wrap" aria-label="On this page">
        {parts.map(([id, label]) => <button key={id} onClick={() => go(id)} aria-current={active === id ? 'true' : undefined}>{label}</button>)}
        {p.repo && <a href={p.repo}>Code</a>}
      </nav>
      {p.sim ? <div id="p-sim" tabIndex={-1} className="wrap project-sim"><SimPlayer kind={p.sim.kind} first={p.sim.first} image={p.image} /></div> : <figure className="project-image">
        <div style={{ viewTransitionName: `img-${p.slug}` }}><Picture name={p.image} alt={p.alt} sizes="100vw" eager /></div>
        <figcaption className="wrap">{p.imageNote}</figcaption>
      </figure>}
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
      {p.results && <section id="p-results" tabIndex={-1} className="wrap project-body">
        <h2 data-reveal>Results in simulation</h2>
        <div data-reveal>
          <table className="results" role="table" aria-label="Test results">
            <thead role="rowgroup"><tr role="row">{p.results.columns.map(c => <th key={c} role="columnheader" scope="col">{c}</th>)}</tr></thead>
            <tbody role="rowgroup">{p.results.rows.map(r => <tr key={r[0]} role="row"><th role="rowheader" scope="row">{r[0]}</th>
              {r.slice(1).map((v, i) => <td key={i} role="cell"><span aria-hidden="true">{p.results!.columns[i + 1]}</span>{v}</td>)}</tr>)}</tbody>
          </table>
          {p.results.notes.map(n => <p className="results-note" key={n}>{n}</p>)}
        </div>
        {p.limits && <><h2 data-reveal>Limits</h2><ul className="project-limits" data-reveal>{p.limits.map(l => <li key={l}>{l}</li>)}</ul></>}
      </section>}
      {p.video && <section id="p-video" tabIndex={-1} className="wrap project-body">
        <h2 data-reveal>Video</h2>
        <figure className="project-video"><video controls playsInline muted preload="none" poster={`./video/${p.video.file}.webp`} width={1280} height={720} src={`./video/${p.video.file}.mp4`} aria-label={`${p.title}, video`} /><figcaption>{p.video.note}</figcaption></figure>
      </section>}
      <div className="wrap project-body">
        <h2>Built with</h2>
        <div><ul className="project-stack">{p.stack.map(s => <li key={s}>{s}</li>)}</ul>{p.credit && <p className="project-credit">{p.credit}</p>}</div>
        {p.credits && <><h2>Credits</h2><ul className="project-credits">{p.credits.map(c => <li key={c.what}><strong>{c.what}</strong><span>{c.who}</span>{c.url ? <a className="link" href={c.url}>{c.licence}</a> : <span>{c.licence}</span>}</li>)}</ul></>}
      </div>
      <a className="next" href={`#project-${next.slug}`}>
        <div className="wrap"><p>Next project</p><strong>{next.title}</strong>
          <div className="next-image"><Picture name={next.image} alt="" sizes="30vw" /><Corners /></div></div>
      </a>
    </article>
  )
}
