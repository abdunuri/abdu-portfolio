import AddisTime from '@/components/AddisTime'
import Drawing from '@/components/Drawing'
import Scene from '@/components/Scene'
import Skills from '@/components/Skills'
import { certificates, experience, projects, site, type Project, type ProjectId } from '@/data'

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

const project = Object.fromEntries(projects.map((p) => [p.id, p])) as Record<ProjectId, Project>

function Facts({ p }: { p: Project }) {
  return (
    <>
      <p className="small">Made with {new Intl.ListFormat('en').format(p.tech)}.</p>
      {p.link && <p><a className="go" href={p.link.href} target="_blank" rel="noopener noreferrer">{p.link.label}</a></p>}
    </>
  )
}

function Title({ p }: { p: Project }) {
  return (
    <>
      <h2>{p.title}</h2>
      <p className="status">{p.award ? `${p.award}. ${p.status}.` : `${p.status}.`}</p>
    </>
  )
}

export default function Home() {
  const { nujum, gagari, techvent, mailflow, passport, linkedin, trade } = project
  return (
    <>
      <a className="skip" href="#nujum">Skip to projects</a>
      <Scene />

      <header className="bar">
        <a href="#top" className="mark">Abdulaziz Nuri</a>
        <nav aria-label="Main">
          <a href="#nujum">Projects</a>
          <a href="#skills">Skills</a>
          <a href="#contact">Contact</a>
        </nav>
      </header>

      <main>
        <section id="top" className="hero">
          <Drawing id="top" still={false} />
          <h1><span>Abdulaziz</span> <span>Nuri</span></h1>
          <div className="intro">
            <p className="lead">I study software engineering, and I build practical software for real‑world workflows.</p>
            <p>Nur means light, so the dot of the i is a small sun. <span className="with-mouse">Take it with you. Colour shows up wherever it shines.</span><span className="with-touch">It walks down the page with you. Drag it, or tap to call it over.</span></p>
          </div>
        </section>

        <section id="about" className="pair">
          <div className="copy">
            <h2>Third year, 4.0 so far</h2>
            <p>I am at HiLCoE in Addis Ababa. I transferred in as a second-year student in 2025, I hold a 4.0 cumulative GPA, and I expect to graduate in 2028. I am active in the student council too.</p>
            <p>Alongside classes I finished these:</p>
            <ul className="certs">
              {certificates.map((c) => <li key={c.name}>{c.name}, <span>{c.issuer}</span></li>)}
            </ul>
          </div>
          <Drawing id="about" />
        </section>

        <section id="nujum" className="feature">
          <Drawing id="nujum" />
          <div className="copy">
            <Title p={nujum} />
            <p className="lead">{nujum.summary}</p>
            <Facts p={nujum} />
          </div>
          <div className="story">
            <div><h3>What we built</h3><p>{nujum.built}</p></div>
            <div><h3>What was hard</h3><p>{nujum.hard}</p></div>
            <div><h3>What I learned</h3><p>{nujum.learned}</p></div>
          </div>
        </section>

        <section id="gagari" className="pair long">
          <div className="copy">
            <Title p={gagari} />
            <p className="lead">{gagari.summary}</p>
            <h3>What I built</h3><p>{gagari.built}</p>
            <h3>What was hard</h3><p>{gagari.hard}</p>
            <h3>What I learned</h3><p>{gagari.learned}</p>
            <Facts p={gagari} />
          </div>
          <Drawing id="gagari" />
        </section>

        <div className="two">
          {[techvent, mailflow].map((p) => (
            <section key={p.id} id={p.id}>
              <Drawing id={p.id} />
              <div className="copy">
                <Title p={p} />
                <p>{p.summary} {p.built}</p>
                <Facts p={p} />
              </div>
            </section>
          ))}
        </div>

        <div className="three">
          <h2>Bots that did the boring part</h2>
          {[passport, linkedin, trade].map((p) => (
            <section key={p.id} id={p.id}>
              <Drawing id={p.id} />
              <h3>{p.title}</h3>
              <p className="status">{p.status}.</p>
              <p>{p.summary}</p>
              <p className="small">Made with {new Intl.ListFormat('en').format(p.tech)}.</p>
            </section>
          ))}
        </div>

        <section id="skills" className="shelf">
          <h2>What they are all made of</h2>
          <Drawing id="shelf" />
          <Skills />
        </section>

        <section id="work" className="pair flip">
          <div className="copy">
            <h2>Who I build for</h2>
            {experience.map((e) => (
              <div key={e.role} className="job">
                <h3>{e.role}</h3>
                <p className="status">{e.period}</p>
                <p>{e.body}</p>
              </div>
            ))}
            <p><a className="go" href={site.links.nursad} target="_blank" rel="noopener noreferrer">Visit nursad.tech</a></p>
          </div>
          <Drawing id="nursad" />
        </section>

        <div className="dusk" aria-hidden="true" />

        <section id="contact" className="end">
          <div className="copy">
            <h2>Have something real to build?</h2>
            <p className="lead">I am open to internships, freelance work and junior roles, remote or in Addis Ababa.</p>
            <p className="actions">
              <a className="go" href={`mailto:${site.email}`}>Email me</a>
              <a className="go plain" href={site.links.telegram} target="_blank" rel="noopener noreferrer">Message me on Telegram</a>
            </p>
            <ul className="links">
              <li><a href={site.links.github} target="_blank" rel="noopener noreferrer">GitHub</a></li>
              <li><a href={site.links.upwork} target="_blank" rel="noopener noreferrer">Upwork</a></li>
              <li><a href={site.links.fiverr} target="_blank" rel="noopener noreferrer">Fiverr</a></li>
            </ul>
            <AddisTime />
          </div>
          <Drawing id="contact" />
        </section>
      </main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person) }} />
    </>
  )
}
