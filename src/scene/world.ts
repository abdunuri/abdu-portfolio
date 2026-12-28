import * as THREE from 'three'
import { arena, bakery, calendar, finder, gates, mailroom, market, nameModel, stairs, tower } from './models'
import { clamp, ease, glass, mix, noise, type Model } from './kit'
import { stations } from './stations'

const FOV = 26
const RAD = Math.PI / 180
const LIGHT_RADIUS = 0.42
const SKILLS = stations.findIndex((s) => s.id === 'skills')
const WORK = SKILLS + 1

export type World = { play: (id: string) => void; highlight: (ids: string[] | null) => void; dispose: () => void }

function haloTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const x = c.getContext('2d')!
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(255,226,150,.85)')
  g.addColorStop(0.3, 'rgba(255,206,110,.32)')
  g.addColorStop(1, 'rgba(255,190,90,0)')
  x.fillStyle = g
  x.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(c)
}

export function createWorld(canvas: HTMLCanvasElement, sections: HTMLElement[], calm: boolean, onReady: () => void): World {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.toneMapping = THREE.NoToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap

  const scene = new THREE.Scene()
  const sky = new THREE.Color(stations[0].sky)
  scene.background = sky
  const fog = new THREE.Fog(sky, 10, 60)
  scene.fog = fog
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 600)

  const sun = new THREE.DirectionalLight('#fff', 2.6)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.03
  sun.shadow.radius = 3
  const fill = new THREE.HemisphereLight('#fff', '#fff', 1.9)
  scene.add(sun, sun.target, fill)

  // No visible ground: only the shadows that fall on it.
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), new THREE.ShadowMaterial({ opacity: 0.5, fog: true }))
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  scene.add(ground)

  const name = nameModel()
  const models: Record<string, Model> = {
    top: name, about: stairs(), gagari: bakery(), techvent: arena(), nujum: finder(), nursad: tower(),
    mailflow: mailroom(), passport: gates(), linkedin: calendar(), trade: market(),
  }
  for (const s of stations) if (models[s.id]) {
    models[s.id].group.position.set(...s.at)
    scene.add(models[s.id].group)
  }

  // Flat-topped acacias, kept clear of the models.
  const spots: THREE.Vector3[] = []
  for (let i = 0; i < 420 && spots.length < 70; i++) {
    const p = new THREE.Vector3(-26 + noise(i) * 116, 0, -70 + noise(i + 500) * 74)
    const clear = stations.every((s) => !models[s.id] || Math.hypot(p.x - s.at[0], p.z - s.at[2]) > (s.id === 'top' ? 13 : 7.4))
    if (clear && spots.every((q) => q.distanceTo(p) > 3.4)) spots.push(p)
  }
  const treeSize = spots.map((_, i) => ({ h: 1.3 + noise(i + 90) * 1.3, r: 0.9 + noise(i + 190) * 0.9 }))
  const crownShape = new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2)
  crownShape.scale(1, 0.42, 1)
  const crowns = new THREE.InstancedMesh(crownShape, new THREE.MeshStandardMaterial({ color: '#1f9068', roughness: 0.9, side: THREE.DoubleSide }), spots.length)
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.12, 1, 8).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: '#8a4b38', roughness: 0.9 }), spots.length)
  const still = new THREE.Quaternion(), spot = new THREE.Vector3(), size3 = new THREE.Vector3(), matrix = new THREE.Matrix4()
  const growTrees = (grown: (i: number) => number) => {
    spots.forEach((p, i) => {
      const k = Math.max(0.0001, grown(i)), { h, r } = treeSize[i]
      crowns.setMatrixAt(i, matrix.compose(spot.set(p.x, h * k, p.z), still, size3.setScalar(r * k)))
      trunks.setMatrixAt(i, matrix.compose(p, still, size3.set(k, (h + 0.05) * k, k)))
    })
    crowns.instanceMatrix.needsUpdate = trunks.instanceMatrix.needsUpdate = true
  }
  crowns.frustumCulled = trunks.frustumCulled = false
  for (const m of [crowns, trunks]) { m.castShadow = m.receiveShadow = true; scene.add(m) }

  // The dot of the i.
  const light = new THREE.Mesh(new THREE.SphereGeometry(LIGHT_RADIUS, 32, 20), new THREE.MeshBasicMaterial({ color: '#ffd34d', fog: false }))
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTexture(), transparent: true, depthWrite: false, fog: false }))
  const lamp = new THREE.PointLight('#ffc45e', 0, 60, 1.5)
  scene.add(light, halo, lamp)

  const starCount = 170
  const starAt = new Float32Array(starCount * 3)
  // Drawn first, so everything else covers them. The night has no horizon.
  const starPaint = new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, fog: false, depthTest: false, depthWrite: false })
  const starGeometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(starAt, 3))
  const stars = new THREE.Points(starGeometry, starPaint)
  stars.renderOrder = -1
  stars.frustumCulled = false
  scene.add(stars)

  /* Layout */
  let width = 1, height = 1, spans: [number, number][] = [], ratio = Math.min(devicePixelRatio, 1.75)
  const measure = () => {
    width = innerWidth
    height = canvas.clientHeight || innerHeight
    renderer.setPixelRatio(ratio)
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    spans = sections.map((el) => {
      const top = el.getBoundingClientRect().top + scrollY
      return [top, Math.max(top, top + el.offsetHeight - innerHeight)]
    })
    frameScenes()
    clearTheText()
    dirty = true
  }
  /** Scroll position as a station number. Whole numbers mean the section is resting on screen. */
  const progress = () => {
    const y = scrollY
    for (let i = 0; i < spans.length; i++) {
      if (y <= spans[i][1]) return i === 0 || y >= spans[i][0] ? i : i - 1 + (y - spans[i - 1][1]) / (spans[i][0] - spans[i - 1][1])
    }
    return spans.length - 1
  }

  const wide = () => width / height > 1
  /** How far back the camera stands in each section, and how high the scene sits, so it fits beside or above the words. */
  let views: { far: number; rise: number; scrolls: boolean }[] = []
  const frameScenes = () => {
    views = stations.map((s, i) => {
      const panel = sections[i].querySelector<HTMLElement>('.panel')!
      const words = panel.querySelector('.copy, .intro')!.getBoundingClientRect()
      const top = panel.getBoundingClientRect().top
      const scrolls = panel.offsetHeight > innerHeight + 2
      panel.style.position = scrolls ? 'relative' : ''
      const t = 2 * Math.tan((FOV * RAD) / 2)
      let roomX = wide() && s.side ? 0.52 : 0.94, roomY = 0.86, rise = s.rise
      if (!wide()) {
        const above = [56, words.top - top - 12], below = [words.bottom - top + 12, Math.max(innerHeight, panel.offsetHeight) - 12]
        const [from, to] = s.id === 'contact' ? below : above
        roomX = 0.94
        roomY = Math.max(0.16, (to - from) / height)
        rise = (from + to) / 2 / height - 0.5
      }
      return { far: Math.max(s.height / (t * roomY), s.width / (t * (width / height) * roomX)), rise, scrolls: scrolls && !wide() }
    })
  }
  const pose = (cam: THREE.PerspectiveCamera, at: THREE.Vector3, yaw: number, pitch: number, far: number, side: number, rise: number) => {
    cam.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(far).add(at)
    cam.lookAt(at)
    cam.setViewOffset(width, height, wide() ? -side * width : 0, -rise * height, width, height)
  }

  /** Per section: which trees and models would sit behind the words, or in front of the model. Those shrink away. */
  let trees: number[][] = [], shown: Record<string, number>[] = []
  const clearTheText = () => {
    const cam = new THREE.PerspectiveCamera(FOV, width / height, 1, 600), at = new THREE.Vector3(), v = new THREE.Vector3()
    trees = []
    shown = []
    stations.forEach((s, i) => {
      const { far, rise } = views[i]
      at.set(s.at[0], s.look, s.at[2])
      pose(cam, at, s.yaw * RAD, s.pitch * RAD, far, s.side, rise)
      cam.updateMatrixWorld()
      const words = sections[i].querySelector('.copy, .intro')!.getBoundingClientRect()
      const panel = sections[i].querySelector('.panel')!.getBoundingClientRect()
      const boxes = [
        { l: words.left - 44, r: words.right + 44, t: words.top - panel.top - 24, b: words.bottom - panel.top + 24 },
        ...[...document.querySelectorAll('.bar > *')].map((el) => {
          const r = el.getBoundingClientRect()
          return { l: r.left - 8, r: r.right + 8, t: 0, b: 60 }
        }),
      ]
      const hits = (x: number, y: number, z: number, radius: number) => {
        v.set(x, y, z).project(cam)
        const px = ((v.x + 1) / 2) * width, py = ((1 - v.y) / 2) * height
        const pr = (radius / (2 * Math.tan((FOV * RAD) / 2) * cam.position.distanceTo(v.set(x, y, z)))) * height
        return boxes.some((q) => px + pr > q.l && px - pr < q.r && py + pr > q.t && py - pr < q.b)
      }
      const throwFar = 1 / Math.tan(s.sunHeight * RAD), sx = -Math.sin(s.sunYaw * RAD) * throwFar, sz = -Math.cos(s.sunYaw * RAD) * throwFar
      trees.push(spots.map((p, k) => {
        const { h, r } = treeSize[k]
        const near = cam.position.distanceTo(v.set(p.x, h, p.z)) < far - (s.width > 30 ? 60 : 3)
        return near || hits(p.x, h, p.z, r) || hits(p.x, 0, p.z, 0.2) || hits(p.x + sx * h, 0, p.z + sz * h, r) ? 0 : 1
      }))
      const vis: Record<string, number> = {}
      for (const o of stations) if (models[o.id]) {
        const own = o.id === s.id || (s.id === 'contact' && o.id === 'top')
        const covers = hits(o.at[0], 1.6, o.at[2], o.width * (s.width < 30 ? 0.5 : 0.25)) || (s.width < 30 && hits(o.at[0] + sx * 3, 0, o.at[2] + sz * 3, 3))
        vis[o.id] = own || !covers ? 1 : 0
      }
      shown.push(vis)
      // Scatter the stars across the last view, clear of the words.
      if (s.id === 'contact') for (let k = 0; k < starCount; k++) {
        const x = noise(k) * 1.3 - 0.15, y = noise(k + 700) * 1.2 - 0.1
        const covered = boxes.some((q) => x * width > q.l && x * width < q.r && y * height > q.t && y * height < q.b)
        v.set(x * 2 - 1, 1 - y * 2, 0.5).unproject(cam).sub(cam.position).normalize().multiplyScalar(covered ? 0 : 300)
        starAt.set([v.x + cam.position.x, v.y + cam.position.y, v.z + cam.position.z], k * 3)
        starGeometry.attributes.position.needsUpdate = true
      }
    })
  }

  /* State */
  let t = 0, dirty = true, frame = 0, start = 0, lastTime = 0, slow = 0, frames = 0, chosen: string[] | null = null, dead = false
  const chosenSize: Record<string, number> = {}
  const plays = new Map<string, number>()
  const pointer = { x: 0, y: 0, sx: 0, sy: 0, px: -1, py: -1, moved: false }
  const a = new THREE.Vector3(), b = new THREE.Vector3(), target = new THREE.Vector3(), c1 = new THREE.Color(), c2 = new THREE.Color()
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2()

  /** On tall screens a section longer than the screen carries its scene up with it. */
  const scrolled = (i: number) => (views[i].scrolls ? clamp(scrollY - spans[i][0], 0, spans[i][1] - spans[i][0]) / height : 0)
  const words = sections.map((el) => el.querySelector<HTMLElement>('.copy, .intro')!)
  const lightAt = (i: number, time: number, out: THREE.Vector3) => {
    const id = stations[i].id
    if (id === 'skills') return out.set(48, 9 + 0.2 * Math.sin(time), -29)
    if (id === 'work') return out.set(56.5, 5.6 + 0.2 * Math.sin(time), -22)
    const model = models[id === 'contact' ? 'top' : id]
    model.light(playing(id === 'contact' ? 'top' : id, time), calm ? 0 : time, out)
    return out.add(model.group.position)
  }
  const playing = (id: string, time: number) => {
    const from = plays.get(id)
    if (from === undefined) return 0
    const p = (time - from) / models[id].seconds
    if (p >= 1) { plays.delete(id); return 0 }
    return Math.max(p, 0.0001)
  }
  const pick = (id: string) => {
    if (!models[id]) return null
    ndc.set((pointer.px / width) * 2 - 1, 1 - (pointer.py / height) * 2)
    ray.setFromCamera(ndc, camera)
    return ray.intersectObject(models[id].group, true)[0]?.object ?? null
  }
  const current = () => { const id = stations[Math.round(t)].id; return id === 'contact' ? 'top' : id }

  const tick = (now: number) => {
    if (dead) return
    frame = requestAnimationFrame(tick)
    now /= 1000
    if (!start) start = now
    const time = now - start, dt = clamp(now - lastTime, 0.001, 0.1)
    lastTime = now

    const goal = calm ? Math.round(progress()) : progress()
    const before = t
    t = calm ? goal : t + (goal - t) * (1 - Math.exp(-dt * 7))
    if (Math.abs(goal - t) < 0.0004) t = goal
    pointer.sx += (pointer.x - pointer.sx) * (1 - Math.exp(-dt * 5))
    pointer.sy += (pointer.y - pointer.sy) * (1 - Math.exp(-dt * 5))
    if (calm && !dirty && t === before && !plays.size) return
    dirty = false

    const i = Math.min(stations.length - 2, Math.floor(t)), raw = t - i, f = ease(raw)
    const s0 = stations[i], s1 = stations[i + 1]
    const m = (k: 'yaw' | 'pitch' | 'side' | 'look' | 'sunPower' | 'fill' | 'sunYaw' | 'sunHeight' | 'night' | 'width') => mix(s0[k], s1[k], f)
    const night = m('night')

    name.rise(calm ? 1 : clamp(time / 2.2))
    for (const id in models) {
      const model = models[id]
      model.update(playing(id, time), calm ? 0 : time, night)
      const on = !chosen || chosen.includes(id) || id === 'top' || id === 'about'
      chosenSize[id] = mix(chosenSize[id] ?? 1, on ? 1 : 0.42, calm ? 1 : 1 - Math.exp(-dt * 7))
      const size = chosenSize[id] * mix(shown[i][id], shown[i + 1][id], f)
      model.group.visible = size > 0.002
      model.group.scale.setScalar(Math.max(0.001, size))
    }
    growTrees((k) => mix(trees[i][k], trees[i + 1][k], f))

    // Words leave before the camera does, and arrive after it.
    words.forEach((el, k) => {
      const o = String(Math.round(100 * (1 - ease((Math.abs(t - k) - 0.1) / 0.3))) / 100)
      if (el.style.opacity !== o) el.style.opacity = o
    })

    /* Camera */
    target.set(mix(s0.at[0], s1.at[0], f), m('look'), mix(s0.at[2], s1.at[2], f))
    const yaw = (m('yaw') + pointer.sx * 5) * RAD, pitch = (m('pitch') - pointer.sy * 2.5) * RAD
    const far = mix(views[i].far, views[i + 1].far, f) * (1 + 0.25 * Math.sin(Math.PI * f))
    pose(camera, target, yaw, pitch, far, m('side'), mix(views[i].rise - scrolled(i), views[i + 1].rise - scrolled(i + 1), f))
    fog.near = far + mix(s0.fog[0], s1.fog[0], f)
    fog.far = far + mix(s0.fog[1], s1.fog[1], f)
    
    /* Time of day */
    sky.copy(c1.set(s0.sky)).lerp(c2.set(s1.sky), f)
    fog.color.copy(sky)
    fill.color.copy(sky).lerp(c1.set('#ffffff'), 0.6)
    fill.groundColor.copy(sky)
    fill.intensity = m('fill')
    sun.color.set(s0.sun).lerp(c2.set(s1.sun), f)
    sun.intensity = m('sunPower')
    const sy = (m('sunYaw') + pointer.sx * 26) * RAD, sh = clamp(m('sunHeight') + pointer.sy * 9, 9, 80) * RAD
    sun.target.position.copy(target).setY(0)
    sun.position.set(Math.sin(sy) * Math.cos(sh), Math.sin(sh), Math.cos(sy) * Math.cos(sh)).multiplyScalar(80).add(sun.target.position)
    const reach = Math.max(13, m('width') * 0.85)
    const cam = sun.shadow.camera
    cam.left = cam.bottom = -reach
    cam.right = cam.top = reach
    cam.near = 1
    cam.far = 190
    cam.updateProjectionMatrix()
    const cast = ground.material as THREE.ShadowMaterial
    cast.color.set(s0.shade).lerp(c2.set(s1.shade), f)
    glass.emissiveIntensity = night * 1.5
    stars.visible = t > WORK
    starPaint.color.copy(sky).lerp(c1.set('#fff3d6'), t > WORK ? f : 0)

    /* The light hops from one section to the next */
    lightAt(i, time, a)
    lightAt(i + 1, time, b)
    light.position.lerpVectors(a, b, f)
    light.position.y += Math.sin(Math.PI * f) * 5
    const grow = mix(1, 2.6, i === SKILLS - 1 ? f : i === SKILLS ? 1 : i === WORK ? 1 - f : 0) * (i === 0 ? mix(1.12, 1, f) : i === WORK ? mix(1, 1.12, f) : 1)
    light.scale.setScalar(grow)
    halo.position.copy(light.position)
    halo.scale.setScalar(grow * mix(3, 7, night))
    halo.material.opacity = mix(0.75, 1, night)
    lamp.position.copy(light.position)
    lamp.position.z += 0.9
    lamp.intensity = night * mix(60, 170, i >= WORK ? f : 0)

    document.documentElement.classList.toggle('is-reading', Math.max(scrolled(i) * (1 - raw), scrolled(i + 1) * raw) * height > 40)
    document.documentElement.classList.toggle('is-night', t > SKILLS + 0.5)

    /* Hover */
    if (pointer.moved && raw < 0.02 || pointer.moved && raw > 0.98) {
      pointer.moved = false
      const hit = pick(current())
      document.documentElement.classList.toggle('can-play', !!hit)
      if (hit && current() === 'top') name.kick(hit)
    }

    renderer.render(scene, camera)
    if (++frames === 2) onReady()

    // Drop resolution when a device can't keep up.
    if (frames > 20 && !document.hidden) {
      slow = dt > 0.03 ? slow + 1 : Math.max(0, slow - 1)
      if (slow > 40 && ratio > 0.8) { ratio = Math.max(0.8, ratio * 0.75); slow = 0; measure() }
    }
  }

  /* Input */
  const move = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return
    pointer.px = e.clientX
    pointer.py = e.clientY
    pointer.moved = true
    if (calm) return
    pointer.x = (e.clientX / width) * 2 - 1
    pointer.y = (e.clientY / height) * 2 - 1
  }
  const click = (e: MouseEvent) => {
    if ((e.target as Element).closest('a, button')) return
    pointer.px = e.clientX
    pointer.py = e.clientY
    const id = current()
    if (pick(id)) play(id)
  }
  const play = (id: string) => {
    if (!models[id]) return
    const time = performance.now() / 1000 - start
    if (playing(id, time) === 0) plays.set(id, time)
    dirty = true
  }
  const wake = () => { dirty = true }
  addEventListener('pointermove', move, { passive: true })
  addEventListener('click', click)
  addEventListener('scroll', wake, { passive: true })
  const resize = new ResizeObserver(measure)
  resize.observe(document.body)
  resize.observe(canvas)
  measure()
  t = calm ? Math.round(progress()) : progress()
  frame = requestAnimationFrame(tick)

  return {
    play,
    highlight: (ids) => { chosen = ids; ids?.forEach(play); dirty = true },
    dispose: () => {
      dead = true
      words.forEach((el) => { el.style.opacity = '' })
      cancelAnimationFrame(frame)
      resize.disconnect()
      removeEventListener('pointermove', move)
      removeEventListener('click', click)
      removeEventListener('scroll', wake)
      renderer.dispose()
    },
  }
}
