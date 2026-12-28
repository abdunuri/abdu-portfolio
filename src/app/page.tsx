import Link from 'next/link'
import AddisTime from '@/components/AddisTime'
import Rail from '@/components/Rail'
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
const list = new Intl.ListFormat('en')

/** One full-screen scene and the words that go with it. The scene with the same name is in scene/shots.ts. */
function Shot({ id, anchor, side, children }: { id: string; anchor?: boolean; side?: 'left' | 'right' | 'middle'; children: React.ReactNode }) {
  return (
    <div className={`shot ${side ?? 'strip'}`} data-shot={id} id={anchor ? id : undefined}>
      <div className="panel"><div className="words">{children}</div></div>
    </div>
  )
}

function Intro({ p }: { p: Project }) {
  return (
    <>
      <div>
        <h2>{p.title}</h2>
        <p className="status">{p.award ?? p.status}</p>
      </div>
      <div className="body">
        <p>{p.summary}</p>
        <p className="small">Made with {list.format(p.tech)}.</p>
        {p.link && <p><a className="go" href={p.link.href} target="_blank" rel="noopener noreferrer">{p.link.label}</a></p>}
      </div>
    </>
  )
}

export default function Home() {
  const { nujum, gagari, techvent, mailflow } = project
  return (
    <>
      <a className="skip" href="#nujum">Skip to projects</a>
      <Scene />

      <header className="bar">
        <a href="#top" className="mark">Abdulaziz Nuri</a>
        <nav aria-label="Main">
          <Link href="/overview/" prefetch={false}>Overview</Link>
          <a href="#nujum">Projects</a>
          <a href="#contact" className="call">Contact</a>
        </nav>
      </header>
      <Rail />

      <main>
        <section><Shot id="top" anchor>
          <h1>Abdulaziz Nuri</h1>
          <p className="lead">I study software engineering, and I build practical software for real{'\u2011'}world workflows.</p>
          <div className="body">
          <p>Nur means light. Follow it: the same blocks will build everything I have made. <span className="with-mouse">Click anywhere to send light through them.</span><span className="with-touch">Tap anywhere to send light through them.</span></p>
          <p><Link className="go" href="/overview/" prefetch={false}>See it all on one page</Link></p>
          </div>
        </Shot></section>

        <section><Shot id="about" anchor side="left">
          <h2>Third year, 4.0 so far</h2>
          <p>I am at HiLCoE in Addis Ababa. I transferred in as a second-year student in 2025, I hold a 4.0 cumulative GPA, and I expect to graduate in 2028. I am active in the student council too.</p>
          <ul className="certs">
            {certificates.map((c) => <li key={c.name}>{c.name}, <span>{c.issuer}</span></li>)}
          </ul>
        </Shot></section>

        <section>
          <Shot id="nujum" anchor><Intro p={nujum} /></Shot>
          <Shot id="nujum-hard" side="right">
            <h3>What we built</h3><p>{nujum.built}</p>
            <h3>What was hard</h3><p>{nujum.hard}</p>
          </Shot>
          <Shot id="nujum-learned" side="left"><h3>What I learned</h3><p className="lead">{nujum.learned}</p></Shot>
        </section>

        <section>
          <Shot id="gagari" anchor><Intro p={gagari} /></Shot>
          <Shot id="gagari-hard" side="left">
            <h3>What I built</h3><p>{gagari.built}</p>
            <h3>What was hard</h3><p>{gagari.hard}</p>
          </Shot>
          <Shot id="gagari-learned" side="right"><h3>What I learned</h3><p className="lead">{gagari.learned}</p></Shot>
        </section>

        {[techvent, mailflow].map((p) => (
          <section key={p.id}><Shot id={p.id} anchor><Intro p={{ ...p, summary: `${p.summary} ${p.built}` }} /></Shot></section>
        ))}

        {(['passport', 'linkedin', 'trade'] as const).map((id, i) => (
          <section key={id}><Shot id={id} anchor side={i % 2 ? 'right' : 'left'}>
            <h2>{project[id].title}</h2>
            <p className="status">{project[id].status}</p>
            <p>{project[id].summary}</p>
            <p className="small">Made with {list.format(project[id].tech)}.</p>
          </Shot></section>
        ))}

        <section><Shot id="skills" anchor>
          <h2>One set of blocks</h2>
          <div className="body"><Skills /></div>
        </Shot></section>

        <section><Shot id="work" anchor side="right">
          <h2>Who I build for</h2>
          {experience.map((e) => (
            <div key={e.role} className="job">
              <h3>{e.role}</h3>
              <p className="status">{e.period}</p>
              <p>{e.body}</p>
            </div>
          ))}
          <p><a className="go" href={site.links.nursad} target="_blank" rel="noopener noreferrer">Visit nursad.tech</a></p>
        </Shot></section>

        <section><Shot id="contact" anchor side="middle">
          <h2>Have something real to build?</h2>
          <p className="lead">I am open to internships, freelance work and junior roles, remote or in Addis Ababa.</p>
          <p className="actions">
            <a className="go" href={`mailto:${site.email}`}>Email me</a>
            <a className="go plain" href={site.links.telegram} target="_blank" rel="noopener noreferrer">Message me on Telegram</a>
          </p>
          <ul className="links">
            <li><Link href="/overview/" prefetch={false}>Overview</Link></li>
            <li><a href={site.links.github} target="_blank" rel="noopener noreferrer">GitHub</a></li>
            <li><a href={site.links.upwork} target="_blank" rel="noopener noreferrer">Upwork</a></li>
            <li><a href={site.links.fiverr} target="_blank" rel="noopener noreferrer">Fiverr</a></li>
          </ul>
          <AddisTime />
        </Shot></section>
      </main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person) }} />
    </>
  )
}
