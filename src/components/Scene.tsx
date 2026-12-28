'use client'

import { useEffect, useRef } from 'react'
import type { World } from '@/scene/world'

/** Mounts the 3D world behind the page. Without WebGL the page keeps its painted skies and stays complete. */
export default function Scene() {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    let world: World | undefined
    let gone = false
    const root = document.documentElement
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    const onLight = (e: Event) => world?.highlight((e as CustomEvent<number[] | null>).detail)
    addEventListener('world:highlight', onLight)

    import('@/scene/world')
      .then(({ createWorld }) => {
        if (gone || !canvas.current) return
        world = createWorld(canvas.current, [...document.querySelectorAll<HTMLElement>('[data-shot]')], calm, () => root.classList.add('scene-ready'))
      })
      .catch((error) => console.warn('The 3D world is unavailable, showing the plain page.', error))

    return () => {
      gone = true
      removeEventListener('world:highlight', onLight)
      root.classList.remove('scene-ready')
      world?.dispose()
    }
  }, [])

  return <canvas ref={canvas} className="world" aria-hidden="true" />
}
