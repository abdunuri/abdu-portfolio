'use client'

import { useEffect, useState } from 'react'
import { otherSkills, projects, provenSkills } from '@/data'

const uses = (skill: string) => projects.filter((p) => p.tech.includes(skill))
const list = new Intl.ListFormat('en')

export default function Skills() {
  const [chosen, setChosen] = useState<string | null>(null)

  useEffect(() => {
    dispatchEvent(new CustomEvent('world:highlight', { detail: chosen ? uses(chosen).map((p) => projects.indexOf(p)) : null }))
  }, [chosen])

  return (
    <>
      <div className="skills" role="group" aria-label="Skills used in the projects">
        {provenSkills.map((s) => (
          <button key={s} type="button" aria-pressed={chosen === s} onClick={() => setChosen(chosen === s ? null : s)}>
            {s}
          </button>
        ))}
      </div>
      <p className="answer" aria-live="polite">
        {chosen
          ? <>{chosen} is in {list.formatToParts(uses(chosen).map((p) => p.title)).map((part, i) =>
              part.type === 'element' ? <a key={i} href={`#${projects.find((p) => p.title === part.value)!.id}`}>{part.value}</a> : part.value)}.</>
          : 'Each tower is a project. Pick a skill to raise the ones that use it.'}
      </p>
      <p className="small">I also work with {list.format(otherSkills)}.</p>
    </>
  )
}
