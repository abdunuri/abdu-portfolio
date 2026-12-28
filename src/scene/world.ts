import * as THREE from 'three'
import { shelf, views, type View } from './drawings'
import { createInk, MAX_POOLS, MAX_SLOTS } from './ink'
import { clamp, depthRange, ease, mix, surface, type Model } from './kit'
import { acacia, arena, bakery, calendar, finder, gates, mailroom, market, nameModel, stairs, tower } from './models'

const FOV = 26
const RAD = Math.PI / 180
/** Size of the dot of the i, in world units. */
const DOT = 0.3
/** Extra canvas above and below the screen, so fast scrolling does not outrun the drawing. */
const PAD = 110

export type World = { highlight: (ids: string[] | null) => void; dispose: () => void }

type Slot = {
  id: string
  el: HTMLElement
  view: View
  /** Page pixels. */
  x: number; y: number; w: number; h: number
  camera: THREE.PerspectiveCamera
  /** 0 to 1: how much the light is with this drawing. */
  near: number
  inside: boolean
  startedAt: number
}

/**
 * Draws the page's 3D models as pen and ink, in the places the page keeps for them, and carries the sun.
 * The sun goes with the pointer. Left alone, it visits the drawing on screen and sets it going.
 */
export function createWorld(canvas: HTMLCanvasElement, handle: HTMLElement, reduced: boolean, onReady: () => void): World {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' })
  renderer.autoClear = false
  renderer.setClearColor(0, 0)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  const ink = createInk()
  /** Nothing moves by itself: the page is only redrawn when the visitor does something. */
  let calm = reduced

  const scene = new THREE.Scene()
  // Lit surfaces read exactly 1 at this strength.
  const day = new THREE.DirectionalLight('#fff', Math.PI)
  day.castShadow = true
  day.shadow.mapSize.set(1024, 1024)
  day.shadow.bias = -0.0008
  day.shadow.normalBias = 0.04
  scene.add(day, day.target)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), surface('#ffffff', true))
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  scene.add(ground)

  const name = nameModel()
  const models: Record<string, Model> = {
    top: name, about: stairs(), gagari: bakery(), techvent: arena(), nujum: finder(), nursad: tower(),
    mailflow: mailroom(), passport: gates(), linkedin: calendar(), trade: market(),
  }
  for (const id in models) scene.add(models[id].group)
  const trees = Array.from({ length: 4 }, () => { const t = acacia(); scene.add(t); return t })
  const modelOf = (slot: Slot) => models[slot.id === 'contact' ? 'top' : slot.id] as Model | undefined

  const slots: Slot[] = [...document.querySelectorAll<HTMLElement>('[data-drawing]')].filter((el) => views[el.dataset.drawing!]).map((el) => ({
    id: el.dataset.drawing!, el, view: views[el.dataset.drawing!], x: 0, y: 0, w: 1, h: 1, camera: new THREE.PerspectiveCamera(FOV, 1, 1, 200), near: 0, inside: false, startedAt: -1e9,
  }))
  const nightfall = document.querySelector<HTMLElement>('.dusk')

  /* Layout */
  let width = 0, height = 0, screen = 1, ratio = Math.min(devicePixelRatio, 1.75), dirty = true
  const measure = () => {
    const w = document.documentElement.clientWidth, h = handle.parentElement!.querySelector<HTMLElement>('.ruler')!.offsetHeight
    if (w !== width || h + PAD * 2 !== height) {
      width = w
      screen = h
      height = h + PAD * 2
      resize()
    }
    for (const s of slots) {
      const r = s.el.getBoundingClientRect()
      Object.assign(s, { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height })
    }
    if (nightfall) {
      const r = nightfall.getBoundingClientRect()
      ink.page.dusk.value.set(r.top + scrollY, r.bottom + scrollY)
    }
    dirty = true
  }
  const resize = () => {
    renderer.setPixelRatio(ratio)
    renderer.setSize(width, height, false)
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`
    ink.resize(width, height, ratio)
  }

  /* The sun, in page pixels */
  const sun = { x: innerWidth / 2, y: scrollY - 60, size: 16 }
  const pointer = { x: 0, y: 0, movedAt: -1e9, held: false, tapUntil: -1e9 }
  let scrolledAt = -1e9, chosen: string[] | null = null, top = 0, last = 0, start = 0, frame = 0, frames = 0, slow = 0, dead = false
  const v = new THREE.Vector3(), aim = new THREE.Vector3(), ndc = new THREE.Vector2(), ray = new THREE.Raycaster()

  const progress = (slot: Slot, time: number) => {
    const model = modelOf(slot)
    if (!model || calm) return 0
    const p = (time - slot.startedAt) / model.seconds
    return p > 0 && p < 1 ? p : 0
  }
  /** World point to page pixels. */
  const onPage = (slot: Slot, point: THREE.Vector3) => {
    point.project(slot.camera)
    return { x: slot.x + ((point.x + 1) / 2) * slot.w, y: slot.y + ((1 - point.y) / 2) * slot.h }
  }
  /** One long shelf, or two short ones where the page is narrow. */
  const stacked = (slot: Slot) => slot.w / slot.h < 3
  const shelfAt = (slot: Slot, k: number, out: THREE.Vector3) => {
    if (!stacked(slot)) return out.set((k - (shelf.length - 1) / 2) * 2.95, 0, 0)
    return k < 4 ? out.set((k - 1.5) * 2.95, 0, -2.6) : out.set((k - 5) * 3.3, 0, 2.2)
  }

  const place = (slot: Slot) => {
    const { camera } = slot
    const view = slot.id === 'shelf' && stacked(slot) ? { ...slot.view, width: 12.4, height: 7, pitch: 38, look: 0.6 } : slot.view
    const t = 2 * Math.tan((FOV * RAD) / 2), aspect = slot.w / slot.h
    const far = Math.max(view.height / t, view.width / (t * aspect))
    // Leaning the camera towards the light gives the drawing its depth.
    const lean = calm ? 0 : slot.near * clamp((sun.x - slot.x) / slot.w - 0.5, -0.5, 0.5)
    const yaw = (view.yaw + lean * 16) * RAD, pitch = view.pitch * RAD
    aim.set(0, view.look, 0)
    camera.aspect = aspect
    camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(far).add(aim)
    camera.lookAt(aim)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    return { far, yaw, view, half: (far * t * aspect) / 2 }
  }

  const draw = (slot: Slot, time: number) => {
    const { far, yaw, view, half } = place(slot)
    for (const id in models) models[id].group.visible = false
    const onShelf = slot.id === 'shelf'
    for (const id of onShelf ? shelf : [slot.id === 'contact' ? 'top' : slot.id]) {
      const { group, update } = models[id]
      group.visible = true
      if (onShelf) { shelfAt(slot, shelf.indexOf(id), group.position); group.scale.setScalar(0.27); group.rotation.y = -0.4 }
      else { group.position.set(0, 0, 0); group.scale.setScalar(1); group.rotation.y = 0 }
      const p = onShelf && chosen?.includes(id) && !calm ? clamp((time - slot.startedAt) / models[id].seconds) % 1 : onShelf ? 0 : progress(slot, time)
      update(p, calm ? 0 : time)
    }
    trees.forEach((t, i) => {
      const at = view.trees[i]
      // Only trees that fit: none are cut off by the edge of the drawing.
      t.visible = !!at && Math.abs(at[0]) + at[2] < half * 0.98
      if (t.visible) { t.position.set(at[0], 0, at[1]); t.scale.setScalar(at[2]) }
    })
    // Shadows fall away from wherever the sun really is on the page.
    const dx = clamp((sun.x - slot.x - slot.w / 2) / (slot.w / 2), -1.5, 1.5), dy = clamp((sun.y - slot.y - slot.h / 2) / (slot.h / 2), -1, 1)
    const across = dx * 1.15 + 0.3, up = 1.05 - dy * 0.35, toward = 0.62
    day.position.set(Math.cos(yaw) * across + Math.sin(yaw) * toward, up, -Math.sin(yaw) * across + Math.cos(yaw) * toward).normalize().multiplyScalar(40)
    const reach = Math.max(view.width, view.height) * 0.72, cam = day.shadow.camera
    cam.left = cam.bottom = -reach
    cam.right = cam.top = reach
    cam.near = 1
    cam.far = 80
    cam.updateProjectionMatrix()
    depthRange.value.set(far, view.width)

    const { drawing } = ink
    drawing.viewport.set(slot.x * ratio, (height - (slot.y - top) - slot.h) * ratio, slot.w * ratio, slot.h * ratio)
    drawing.scissor.copy(drawing.viewport)
    renderer.setRenderTarget(drawing)
    renderer.render(scene, slot.camera)
  }

  const overlap = (s: Slot) => Math.min(s.y + s.h, scrollY + screen) - Math.max(s.y, scrollY)

  /** The drawing the sun visits when nobody is carrying it. Neighbours in a row take turns. */
  const visit = (time: number) => {
    const seen = slots.filter((s) => overlap(s) > Math.min(s.h, screen) * 0.4)
    if (!seen.length) return null
    const off = (s: Slot) => Math.abs(s.y + s.h / 2 - scrollY - screen / 2)
    const best = Math.min(...seen.map(off))
    const row = seen.filter((s) => off(s) < best + 30)
    return row[calm ? 0 : Math.floor(time / 5.5) % row.length]
  }

  const tick = (stamp: number) => {
    if (dead) return
    frame = requestAnimationFrame(tick)
    stamp /= 1000
    if (!start) start = stamp
    const time = stamp - start, dt = clamp(stamp - last, 0.001, 0.1)
    last = stamp
    if (calm && !dirty) return
    dirty = false

    name.rise(calm ? 1 : clamp(time / 2))
    const pageTop = Math.round(scrollY) - PAD, shift = pageTop - top
    top = pageTop

    /* Where the sun wants to be */
    let x: number, y: number, size = 15, quick = 9
    const carried = pointer.held || stamp < pointer.tapUntil || (stamp - pointer.movedAt < 2.6 && pointer.movedAt > scrolledAt - 0.15)
    const host = carried ? null : visit(time)
    if (carried) {
      x = pointer.x
      y = pointer.y + scrollY
    } else if (host) {
      place(host)
      const model = modelOf(host)
      if (model) {
        model.light(progress(host, time), calm ? 0 : time, v)
        size = Math.max(9, (DOT / (2 * Math.tan((FOV * RAD) / 2) * v.distanceTo(host.camera.position))) * host.h)
      } else {
        const k = chosen ? Math.max(0, shelf.indexOf(chosen[0])) : Math.floor(time / 2.2) % shelf.length
        shelfAt(host, calm && !chosen ? 0 : k, v).y = 2
      }
      ;({ x, y } = onPage(host, v))
      quick = host.inside ? 9 : 3.4
    } else {
      x = width - 26
      y = scrollY + screen * 0.5
      quick = 3
    }
    if (calm) { sun.x = x; sun.y = y; sun.size = size }
    else {
      // Never leave the visitor in the dark: a jump down the page brings the sun along.
      sun.y = clamp(sun.y, scrollY - 160, scrollY + screen + 160)
      const k = 1 - Math.exp(-dt * quick)
      sun.x += (x - sun.x) * k
      sun.y += (y - sun.y) * k
      sun.size += (size - sun.size) * (1 - Math.exp(-dt * 5))
    }

    /* Drawings on screen */
    ink.drawing.viewport.set(0, 0, width * ratio, height * ratio)
    ink.drawing.scissor.copy(ink.drawing.viewport)
    renderer.setRenderTarget(ink.drawing)
    renderer.clear()
    const pools = ink.pools
    pools.forEach((p) => p.set(0, 0, 0))
    let used = 0, pool = 80
    for (const s of slots) {
      const inside = sun.x > s.x && sun.x < s.x + s.w && sun.y > s.y && sun.y < s.y + s.h
      const visible = s.y < top + height && s.y + s.h > top
      if (inside && !s.inside && s.id !== 'shelf' && time > 2.4 && time - s.startedAt > (modelOf(s)?.seconds ?? 0) + 1) s.startedAt = time + (carried ? 0 : 0.35)
      s.inside = inside
      s.near = calm ? Number(inside) : s.near + (Number(inside) - s.near) * (1 - Math.exp(-dt * 4))
      if (!visible || used === MAX_SLOTS) continue
      draw(s, time)
      ink.page.slots.value[used].set(s.x, s.y - top, s.w, s.h)
      ink.page.washes.value[used].setStyle(s.view.wash, THREE.LinearSRGBColorSpace)
      used++
      const room = s.id === 'shelf' ? s.h * 0.55 : clamp(Math.min(s.w, s.h) * 0.62, 130, 460)
      pool = Math.max(pool, mix(80, room, ease(s.near)))
      if (s.id === 'shelf' && chosen) {
        chosen.forEach((id, i) => {
          const k = shelf.indexOf(id)
          if (k < 0 || i + 1 >= MAX_POOLS) return
          shelfAt(s, k, v).y = 0.8
          const at = onPage(s, v)
          pools[i + 1].set(at.x, at.y - top, (s.w / (stacked(s) ? 12.4 : s.view.width)) * 2.3)
        })
      }
    }
    for (let i = used; i < MAX_SLOTS; i++) ink.page.slots.value[i].set(0, 0, 0, 0)
    pools[0].set(sun.x, sun.y - top, pool)

    /* Letters jump when the light brushes past them */
    if (carried && !calm && slots[0]?.inside && time > 2.4) {
      const s = slots[0]
      place(s)
      models.top.group.visible = true
      ray.setFromCamera(ndc.set(((sun.x - s.x) / s.w) * 2 - 1, 1 - ((sun.y - s.y) / s.h) * 2), s.camera)
      const hit = ray.intersectObject(name.group, true)[0]
      if (hit) name.kick(hit.object)
    }

    ink.page.top.value = top
    ink.page.sun.value.set(sun.x, sun.y - top)
    ink.page.sunSize.value = sun.size
    ink.page.boil.value = calm ? 0 : Math.floor(time * 4) % 64
    ink.render(renderer, shift, dt, calm)
    canvas.style.transform = `translateY(${top}px)`
    handle.style.transform = `translate(${sun.x}px, ${sun.y}px)`
    if (++frames === 2) onReady()

    // When a device can't keep up, drop resolution first, then stop the movement.
    if (frames > 20 && !document.hidden) {
      slow = dt > 0.03 ? slow + 1 : Math.max(0, slow - 1)
      if (slow > 40 && ratio > 0.9) { ratio = Math.max(0.9, ratio * 0.8); slow = 0; resize() }
      else if (slow > 40 && dt > 0.07) { calm = true; dirty = true }
    }
  }

  /* Input */
  const now = () => performance.now() / 1000
  const put = (e: PointerEvent | MouseEvent) => { pointer.x = e.clientX; pointer.y = e.clientY; dirty = true }
  const move = (e: PointerEvent) => {
    if (e.pointerType === 'touch' && !pointer.held) return
    put(e)
    pointer.movedAt = now()
  }
  // A tap calls the light over. Scrolling with a finger does not.
  const tap = (e: MouseEvent) => {
    if ((e as PointerEvent).pointerType !== 'touch' || (e.target as Element).closest('a, button')) return
    put(e)
    pointer.tapUntil = now() + 3
  }
  const grab = (e: PointerEvent) => { pointer.held = true; handle.setPointerCapture(e.pointerId); put(e) }
  const drop = () => { if (pointer.held) { pointer.held = false; pointer.tapUntil = now() + 1.5 } }
  const scrolled = () => { scrolledAt = now(); dirty = true }
  addEventListener('pointermove', move, { passive: true })
  addEventListener('click', tap)
  addEventListener('scroll', scrolled, { passive: true })
  handle.addEventListener('pointerdown', grab)
  handle.addEventListener('pointerup', drop)
  handle.addEventListener('pointercancel', drop)
  const watch = new ResizeObserver(measure)
  watch.observe(document.body)
  for (const s of slots) watch.observe(s.el)
  measure()
  top = Math.round(scrollY) - PAD
  frame = requestAnimationFrame(tick)

  return {
    highlight: (ids) => {
      chosen = ids
      const s = slots.find((o) => o.id === 'shelf')
      if (s && start) s.startedAt = now() - start
      dirty = true
    },
    dispose: () => {
      dead = true
      cancelAnimationFrame(frame)
      watch.disconnect()
      removeEventListener('pointermove', move)
      removeEventListener('click', tap)
      removeEventListener('scroll', scrolled)
      handle.removeEventListener('pointerdown', grab)
      handle.removeEventListener('pointerup', drop)
      handle.removeEventListener('pointercancel', drop)
      ink.dispose()
      renderer.dispose()
    },
  }
}
