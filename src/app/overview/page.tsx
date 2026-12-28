import type { Metadata } from 'next'
import Link from 'next/link'
import Print from '@/components/Print'
import { certificates, experience, facts, otherSkills, projects, provenSkills, site } from '@/data'
import './overview.css'

const title = 'Overview of Abdulaziz Nuri'

export const metadata: Metadata = {
  title,
  description: site.description,
  alternates: { canonical: '/overview/' },
  openGraph: { title, description: site.description, type: 'profile', url: '/overview/', siteName: site.name, images: ['/og-image.jpg'] },
}

const list = new Intl.ListFormat('en')

/** Everything on one still page, for someone with a minute. It uses the same data as the 3D page. */
export default function Overview() {
  return (
    <div className="overview">
      <header className="who">
        <div className="card">
          <h1>{site.name}</h1>
          <p className="lead">I study software engineering, and I build practical software for real{'\u2011'}world workflows.</p>
          <dl>
            {facts.map((f) => <div key={f.name}><dt>{f.name}</dt><dd>{f.value}</dd></div>)}
          </dl>
          <p className="actions">
            <a className="go" href={`mailto:${site.email}`}>Email me</a>
            <a className="go plain" href={site.links.telegram} target="_blank" rel="noopener noreferrer">Telegram</a>
          </p>
          <ul className="links">
            <li><a href={site.links.github} target="_blank" rel="noopener noreferrer">GitHub</a></li>
            <li><a href={site.links.upwork} target="_blank" rel="noopener noreferrer">Upwork</a></li>
            <li><a href={site.links.fiverr} target="_blank" rel="noopener noreferrer">Fiverr</a></li>
            <li><a href={site.links.nursad} target="_blank" rel="noopener noreferrer">NURSAD TECH</a></li>
          </ul>
          <p className="paper">{site.email}</p>
        </div>
      </header>

      <main>
        <section>
          <h2>Projects</h2>
          <ul className="projects">
            {projects.map((p, i) => (
              <li key={p.id}>
                <Link href={`/#${p.id}`} aria-label={`See ${p.title} in 3D`}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- a static export has no image server */}
                  <img src={`/places/${p.id}.webp`} alt="" width={480} height={360} loading={i < 2 ? 'eager' : 'lazy'} />
                </Link>
                <div>
                  <h3>{p.title}</h3>
                  <p className="status">{p.award ? `${p.status}. ${p.award}` : p.status}</p>
                  <p>{p.summary} {p.built}</p>
                  <p className="tech">{list.format(p.tech)}</p>
                  {p.link && <p><a href={p.link.href} target="_blank" rel="noopener noreferrer">{p.link.label}</a></p>}
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2>Experience</h2>
          {experience.map((e) => (
            <div key={e.role} className="entry">
              <h3>{e.role}</h3>
              <p className="status">{e.period}</p>
              <p>{e.body}</p>
            </div>
          ))}
        </section>

        <section>
          <h2>Education</h2>
          <div className="entry">
            <h3>Software engineering, HiLCoE</h3>
            <p className="status">2025 to 2028, expected</p>
            <p>4.0 cumulative GPA. I transferred in as a second-year student, and I am active in the student council.</p>
          </div>
          <div className="entry">
            <h3>Certificates</h3>
            <ul>{certificates.map((c) => <li key={c.name}>{c.name}, {c.issuer}</li>)}</ul>
          </div>
        </section>

        <section>
          <h2>Skills</h2>
          <div className="entry"><h3>Used in the projects above</h3><p>{list.format(provenSkills)}</p></div>
          <div className="entry"><h3>I also work with</h3><p>{list.format(otherSkills)}</p></div>
        </section>

        <p className="actions ends">
          <Link className="go" href="/">Walk through it in 3D</Link>
          <Print />
        </p>
      </main>
    </div>
  )
}
