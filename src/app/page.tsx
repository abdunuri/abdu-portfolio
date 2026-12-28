import AddisTime from '@/components/AddisTime'
import PlayButton from '@/components/PlayButton'
import Scene from '@/components/Scene'
import Skills from '@/components/Skills'
import { certificates, experience, projects, site } from '@/data'

const person = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: site.name,
  url: site.url,
  email: `mailto:${site.email}`,
  jobTitle: 'Full-stack and automation developer',
  address: { '@type': 'PostalAddress', addressLocality: 'Addis Ababa', addressCountry: 'ET' },
  affiliation: { '@type': 'CollegeOrUniversity', name: 'HiLCoE School of Computer Science and Technology' },
  sameAs: Object.values(site.links),
}

export default function Home() {
  return (
    <>
      <a className="skip" href="#gagari">Skip to projects</a>
      <Scene />

      <header className="bar">
        <a href="#top" className="mark">Abdulaziz Nuri</a>
        <nav aria-label="Main">
          <a href="#gagari">Projects</a>
          <a href="#skills">Skills</a>
          <a href="#contact">Contact</a>
        </nav>
      </header>

      <main>
        <section id="top" data-station="top" className="hero">
          <div className="panel">
            <h1><span>Abdulaziz</span> <span>Nuri</span></h1>
            <div className="intro">
              <p className="lead">I build practical software for real-world workflows.</p>
              <p>My name comes from nur, the word for light. Scroll and follow it from dawn to night.</p>
            </div>
          </div>
        </section>

        <section id="about" data-station="about">
          <div className="panel">
            <div className="copy">
              <h2>Third year, 4.0 so far</h2>
              <p>I study software engineering at HiLCoE in Addis Ababa. I transferred in as a second-year student in 2025, hold a 4.0 cumulative GPA, and expect to graduate in 2028.</p>
              <p>I like working close to the problem. Most of what I build starts with a real business that needs it, and I am active in the student council too.</p>
              <div className="actions"><PlayButton id="about">Peek at year four</PlayButton></div>
            </div>
          </div>
        </section>

        {projects.map((p, i) => (
          <section key={p.id} id={p.id} data-station={p.id} className={i % 2 ? undefined : 'right'}>
            <div className="panel">
              <article className="copy">
                <h2>{p.title}</h2>
                <p className="status">{p.award ? `${p.status}. ${p.award}` : p.status}</p>
                <p>{p.summary}</p>
                <p className="small">Built with {new Intl.ListFormat('en').format(p.tech)}.</p>
                <div className="actions">
                  {p.link && <a className="go" href={p.link.href} target="_blank" rel="noopener noreferrer">{p.link.label}</a>}
                  <PlayButton id={p.id}>{p.action}</PlayButton>
                </div>
              </article>
            </div>
          </section>
        ))}

        <section id="skills" data-station="skills">
          <div className="panel">
            <div className="copy">
              <h2>What it is all made of</h2>
              <Skills />
            </div>
          </div>
        </section>

        <section id="work" data-station="work" className="right late">
          <div className="panel">
            <div className="copy">
              <h2>Work and certificates</h2>
              {experience.map((e) => (
                <div key={e.role} className="job">
                  <h3>{e.role}</h3>
                  <p className="small">{e.period}</p>
                  <p>{e.body}</p>
                </div>
              ))}
              <ul className="certs">
                {certificates.map((c) => <li key={c.name}>{c.name}, <span>{c.issuer}</span></li>)}
              </ul>
            </div>
          </div>
        </section>

        <section id="contact" data-station="contact" className="late end">
          <div className="panel">
            <div className="copy">
              <h2>Have something real to build?</h2>
              <p>I am open to internships, freelance work and junior roles, remote or in Addis Ababa.</p>
              <div className="actions">
                <a className="go" href={`mailto:${site.email}`}>Email me</a>
                <a className="go plain" href={site.links.telegram} target="_blank" rel="noopener noreferrer">Message me on Telegram</a>
              </div>
              <ul className="links">
                <li><a href={site.links.github} target="_blank" rel="noopener noreferrer">GitHub</a></li>
                <li><a href={site.links.upwork} target="_blank" rel="noopener noreferrer">Upwork</a></li>
                <li><a href={site.links.fiverr} target="_blank" rel="noopener noreferrer">Fiverr</a></li>
                <li><a href={site.links.nursad} target="_blank" rel="noopener noreferrer">NURSAD TECH</a></li>
              </ul>
              <AddisTime />
            </div>
          </div>
        </section>
      </main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person) }} />
    </>
  )
}
