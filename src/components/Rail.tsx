'use client'

import { useEffect, useState } from 'react'

const places = [
  ['top', 'Start'], ['about', 'Studies'], ['nujum', 'Nujum'], ['gagari', 'Gagari'], ['techvent', 'Techvent'], ['mailflow', 'MailFlow'],
  ['passport', 'Bots'], ['skills', 'Skills'], ['work', 'Work'], ['contact', 'Contact'],
]
/** Shots that belong to an earlier place on the rail. */
const home: Record<string, string> = { linkedin: 'passport', trade: 'passport' }

/** Where you are on the way, and a quick way to anywhere else. */
export default function Rail() {
  const [at, setAt] = useState('top')
  useEffect(() => {
    const on = (e: Event) => { const id = (e as CustomEvent<string>).detail.split('-')[0]; setAt(home[id] ?? id) }
    addEventListener('world:at', on)
    return () => removeEventListener('world:at', on)
  }, [])
  return (
    <nav className="rail" aria-label="Sections">
      <i className="fill" />
      {places.map(([id, label]) => <a key={id} href={`#${id}`} aria-current={at === id ? 'true' : undefined}><span>{label}</span></a>)}
    </nav>
  )
}
