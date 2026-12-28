'use client'

import { useEffect, useRef } from 'react'
import type { World } from '@/scene/world'

/** Mounts the canvas that draws the page. Without WebGL the still drawings stay, and the page is complete. */
export default function Scene() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const handle = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let world: World | undefined
    let gone = false
    const root = document.documentElement
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    const onLight = (e: Event) => world?.highlight((e as CustomEvent<string[] | null>).detail)
    addEventListener('world:highlight', onLight)

    import('@/scene/world')
      .then(({ createWorld }) => {
        if (gone || !canvas.current || !handle.current) return
        world = createWorld(canvas.current, handle.current, calm, () => root.classList.add('scene-ready'))
      })
      .catch((error) => console.warn('The live drawings are unavailable, showing the still ones.', error))

    return () => {
      gone = true
      removeEventListener('world:highlight', onLight)
      root.classList.remove('scene-ready')
      world?.dispose()
    }
  }, [])

  return (
    <>
      <div className="stage" aria-hidden="true"><canvas ref={canvas} /></div>
      <div className="reach" aria-hidden="true">
        <div className="ruler" />
        <div ref={handle} className="sun" />
      </div>
    </>
  )
}
