'use client'

import { useEffect, useRef } from 'react'
import { isLite } from '@/scene/lite'
import type { World } from '@/scene/world'

/** Open the page with ?fps to see how fast this device draws it, at rest and while scrolling. */
function readout(report: () => string, drawn: () => number) {
  const box = document.createElement('div')
  box.className = 'fps'
  document.body.append(box)
  let last = 0, frame = 0, shown = 0, y = scrollY, movedAt = -1e9, drew = 0, rate = 0
  const recent: number[] = [], scrolling: number[] = []
  const fps = (list: number[]) => (list.length > 5 ? Math.round((1000 * list.length) / list.reduce((a, b) => a + b, 0)) : '-')
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick)
    const gap = now - last
    last = now
    if (gap > 1000) return
    if (scrollY !== y) { y = scrollY; movedAt = now }
    recent.push(gap)
    if (recent.length > 60) recent.shift()
    if (now - movedAt < 150) { scrolling.push(gap); if (scrolling.length > 600) scrolling.shift() }
    if (now - shown < 500) return
    rate = Math.round(((drawn() - drew) * 1000) / (now - shown))
    drew = drawn()
    shown = now
    const slow = [...scrolling].sort((a, b) => b - a)[Math.floor(scrolling.length * 0.05)]
    box.textContent = `now ${fps(recent)} fps, scene ${rate}\nscrolling ${fps(scrolling)} fps\nslowest 5%: ${slow ? Math.round(slow) : '-'} ms\n${report()}`
  }
  frame = requestAnimationFrame(tick)
  return () => { cancelAnimationFrame(frame); box.remove() }
}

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
    root.classList.toggle('lite', isLite())
    const stopReadout = new URLSearchParams(location.search).has('fps') ? readout(() => world?.report() ?? 'loading', () => world?.drawn() ?? 0) : undefined

    // The page grows taller when the scene takes over, so go back to the place that was on screen.
    const show = () => {
      const shots = [...document.querySelectorAll<HTMLElement>('[data-shot]')]
      const here = document.getElementById(location.hash.slice(1)) ?? shots.find((s) => s.getBoundingClientRect().bottom > innerHeight / 2)
      root.classList.add('scene-ready')
      if (here && here !== shots[0]) here.scrollIntoView({ behavior: 'instant', block: 'start' })
    }

    import('@/scene/world')
      .then(({ createWorld }) => {
        if (gone || !canvas.current) return
        world = createWorld(canvas.current, [...document.querySelectorAll<HTMLElement>('[data-shot]')], calm, show)
      })
      .catch((error) => console.warn('The 3D world is unavailable, showing the plain page.', error))

    return () => {
      gone = true
      removeEventListener('world:highlight', onLight)
      root.classList.remove('scene-ready')
      stopReadout?.()
      world?.dispose()
    }
  }, [])

  return <canvas ref={canvas} className="world" aria-hidden="true" />
}
