'use client'

import { useEffect, useRef } from 'react'
import type { World } from '@/scene/world'

/** Mounts the 3D world behind the page. Without WebGL the page keeps its flat colours and stays complete. */
export default function Scene() {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    let world: World | undefined
    let gone = false
    const root = document.documentElement
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    const onPlay = (e: Event) => world?.play((e as CustomEvent<string>).detail)
    const onLight = (e: Event) => world?.highlight((e as CustomEvent<string[] | null>).detail)
    addEventListener('world:play', onPlay)
    addEventListener('world:highlight', onLight)

    import('@/scene/world')
      .then(({ createWorld }) => {
        if (gone || !canvas.current) return
        const sections = [...document.querySelectorAll<HTMLElement>('[data-station]')]
        world = createWorld(canvas.current, sections, calm, () => root.classList.add('scene-ready'))
      })
      .catch((error) => console.warn('3D scene unavailable, showing the plain page.', error))

    return () => {
      gone = true
      removeEventListener('world:play', onPlay)
      removeEventListener('world:highlight', onLight)
      root.classList.remove('scene-ready')
      world?.dispose()
    }
  }, [])

  return <canvas ref={canvas} className="world" aria-hidden="true" />
}
