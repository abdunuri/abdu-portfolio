'use client'

import { useEffect, useRef } from 'react'
import { isLite } from '@/scene/lite'
import type { Step, World } from '@/scene/world'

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

/** What ?fps=test tries, one after the other, over the same stretch of the page. */
const TRIALS: [string, Step, boolean?][] = [
  ['warm up', { pixels: 400_000, mirrorEvery: 2, half: true }],
  ['page only', { pixels: 400_000, mirrorEvery: 0, half: true, still: true }],
  ['small, no mirror', { pixels: 230_000, mirrorEvery: 0, half: true }],
  ['medium', { pixels: 400_000, mirrorEvery: 2, half: true }],
  ['sharp', { pixels: 650_000, mirrorEvery: 2, half: true }],
  ['sharp, no mirror', { pixels: 650_000, mirrorEvery: 0, half: true }],
  ['sharp, no words', { pixels: 650_000, mirrorEvery: 2, half: true }, true],
  ['medium, all frames', { pixels: 400_000, mirrorEvery: 2, half: false }],
]

/** Open the page with ?fps=test and leave it alone: it scrolls by itself and prints how each setting did on this device. */
async function trials(world: World) {
  const box = document.createElement('div'), frame = () => new Promise<number>(requestAnimationFrame)
  box.className = 'fps'
  document.body.append(box)
  const lines: string[] = []
  await new Promise((r) => setTimeout(r, 4000))
  for (const [name, step, wordless] of TRIALS) {
    box.textContent = `Testing, please don't touch\n${name}`
    scrollTo({ top: 0, behavior: 'instant' })
    world.force(step)
    document.documentElement.classList.toggle('wordless', !!wordless)
    await new Promise((r) => setTimeout(r, 900))
    const gaps: number[] = [], start = await frame()
    let last = start
    while (last - start < 4500) {
      const now = await frame()
      gaps.push(now - last)
      last = now
      scrollTo({ top: ((now - start) / 1000) * innerHeight * 1.7, behavior: 'instant' })
    }
    gaps.sort((a, b) => b - a)
    if (name !== TRIALS[0][0]) lines.push(`${name}: ${Math.round((1000 * gaps.length) / gaps.reduce((a, b) => a + b, 0))} fps, ${Math.round(gaps[Math.floor(gaps.length * 0.05)])} ms`)
  }
  document.documentElement.classList.remove('wordless')
  scrollTo({ top: 0, behavior: 'instant' })
  box.textContent = `Done, please screenshot\n${lines.join('\n')}\n${world.report()}`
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
    const fps = new URLSearchParams(location.search).get('fps')
    const stopReadout = fps !== null && fps !== 'test' ? readout(() => world?.report() ?? 'loading', () => world?.drawn() ?? 0) : undefined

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
        if (fps === 'test') trials(world)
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
