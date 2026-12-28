import type { CSSProperties } from 'react'

/** A place on the page that the scene draws into. The picture stands in until it does, and wherever it can't. */
export default function Drawing({ id, still = true, style }: { id: string; still?: boolean; style?: CSSProperties }) {
  return (
    <div className="drawing" data-drawing={id} aria-hidden="true" style={style}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {still && <img src={`/drawings/${id}.webp`} alt="" loading="lazy" decoding="async" />}
    </div>
  )
}
