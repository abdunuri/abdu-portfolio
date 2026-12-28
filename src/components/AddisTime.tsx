'use client'

import { useSyncExternalStore } from 'react'

const subscribe = (tick: () => void) => {
  const id = setInterval(tick, 5000)
  return () => clearInterval(id)
}
const clock = (hoursBack: number) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Addis_Ababa', hour: 'numeric', minute: '2-digit', hour12: true })
    .format(Date.now() - hoursBack * 3600_000)
    .replace(/\s?[ap]m/i, '')

/** The Ethiopian day starts at dawn, so its clock runs six hours behind. */
export default function AddisTime() {
  const now = useSyncExternalStore(subscribe, () => `${clock(0)}|${clock(6)}`, () => '')
  if (!now) return <p className="small">Addis Ababa, Ethiopia</p>
  const [world, local] = now.split('|')
  return <p className="small">It is {world} in Addis Ababa right now, or {local} on an Ethiopian clock, where the day starts at dawn.</p>
}
