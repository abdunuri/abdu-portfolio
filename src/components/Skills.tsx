'use client'

import { useEffect, useState } from 'react'
import { otherSkills, projects, provenSkills } from '@/data'

const uses = (skill: string) => projects.filter((p) => p.tech.includes(skill))

export default function Skills() {
  const [chosen, setChosen] = useState<string | null>(null)

  useEffect(() => {
    dispatchEvent(new CustomEvent('world:highlight', { detail: chosen ? uses(chosen).map((p) => p.id) : null }))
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
        {chosen ? `${chosen} is in ${new Intl.ListFormat('en').format(uses(chosen).map((p) => p.title))}.` : 'Pick one to see where I used it.'}
      </p>
      <p className="small">I also work with {new Intl.ListFormat('en').format(otherSkills)}.</p>
    </>
  )
}
