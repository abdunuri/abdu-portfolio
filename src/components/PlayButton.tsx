'use client'

export default function PlayButton({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <button type="button" className="play" onClick={() => dispatchEvent(new CustomEvent('world:play', { detail: id }))}>
      {children}
    </button>
  )
}
