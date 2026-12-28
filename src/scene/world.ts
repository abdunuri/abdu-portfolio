import * as THREE from 'three'
import { createAir } from './air'
import { createBlocks } from './blocks'
import { createLens } from './lens'
import { isLite } from './lite'
import { pack } from './shapes'
import { shots } from './shots'

const FOV = 34
const RAD = Math.PI / 180
const { clamp, lerp, damp } = THREE.MathUtils
const ease = (x: number) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t) }

/**
 * Phones: what to give up, in order, when one can't keep up. `pixels` is a firm limit, whatever size the page claims to be.
 * `half` draws the scene on every second frame only, which leaves time for a sharper picture. The page itself still scrolls
 * on every frame, and that matters more to the hand.
 */
export type Step = { pixels: number; mirrorEvery: number; half: boolean; still?: boolean }
const STEPS: Step[] = [
  { pixels: 420_000, mirrorEvery: 2, half: false },
  { pixels: 330_000, mirrorEvery: 3, half: false },
  { pixels: 650_000, mirrorEvery: 2, half: true },
  { pixels: 400_000, mirrorEvery: 2, half: true },
  { pixels: 230_000, mirrorEvery: 0, half: true },
]
/** Small phone chips that will not reach 60 full frames. They start on every second frame, instead of stuttering first. */
const SMALL_CHIP = /Mali-(T|G31|G5[127])|Adreno \(TM\) ([345]|6[01])|PowerVR/i

/** A soft glow around the light, in place of the desktop's glow passes. */
function haloSprite() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const x = c.getContext('2d')!, g = x.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [at, a] of [[0, 1], [0.12, 0.85], [0.24, 0.42], [0.45, 0.14], [0.7, 0.04], [1, 0]]) g.addColorStop(at, `rgba(255,255,255,${a})`)
  x.fillStyle = g
  x.fillRect(0, 0, 128, 128)
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))
  s.renderOrder = 5
  return s
}

export type World = { highlight: (towers: number[] | null) => void; report: () => string; drawn: () => number; force: (step: Step) => void; dispose: () => void }

/** Each place stands further along the lake. */
const spotOf = (i: number) => new THREE.Vector3(Math.sin(i * 1.15) * 15, 0, -i * 34)

/**
 * One set of blocks, one light. As the page scrolls, the light travels on, and the blocks follow it
 * and build the next place. Sections are the elements with data-shot, in the order of shots.ts.
 */
export function createWorld(canvas: HTMLCanvasElement, sections: HTMLElement[], reduced: boolean, onReady: () => void): World {
  const small = Math.min(screen.width, screen.height) < 800, lite = isLite()
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: lite, stencil: false, powerPreference: 'high-performance' })
  renderer.toneMapping = THREE.NoToneMapping
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace
  renderer.shadowMap.enabled = !lite
  renderer.shadowMap.type = THREE.PCFShadowMap

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 900)
  const fog = new THREE.FogExp2('#fff', 0.0085)
  scene.fog = fog
  const air = createAir(lite ? 0.36 : small ? 0.3 : 0.45, lite)
  scene.add(air.group)
  const lens = lite ? null : createLens(small ? 2 : 4)

  const key = new THREE.DirectionalLight('#fff', 2)
  key.castShadow = !lite
  key.shadow.mapSize.setScalar(small ? 1024 : 2048)
  key.shadow.bias = -0.0006
  key.shadow.normalBias = 0.04
  const reach = key.shadow.camera
  reach.left = reach.bottom = -15
  reach.right = reach.top = 15
  reach.near = 1
  reach.far = 90
  const fill = new THREE.HemisphereLight('#fff', '#fff', 1.5)
  const lamp = new THREE.PointLight('#fff', 34, 0, 1.7)
  const orb = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshBasicMaterial({ fog: false }))
  scene.add(key, key.target, fill, lamp, orb)
  const glow = lite ? haloSprite() : null
  if (glow) scene.add(glow)

  const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info')
  const chip = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
  let level = 0, mode = STEPS[0], forced = false
  let width = 1, height = 1, tall = false, ratio = Math.min(devicePixelRatio, small ? 1.6 : 1.75), screenful = 1
  let blocks: ReturnType<typeof createBlocks> | undefined
  const build = () => {
    if (blocks) { scene.remove(blocks.mesh); blocks.dispose() }
    const { texture, count } = pack(shots.map((s) => s.shape(tall)))
    blocks = createBlocks(texture, count, lite, small)
    scene.add(blocks.mesh)
  }

  /* Layout */
  type View = { far: number; x: number; y: number; words: THREE.Vector4; scrolls: number }
  let spans: [number, number][] = [], views: View[] = []
  const words = sections.map((el) => el.querySelector<HTMLElement>('.words')!), line = document.querySelector<HTMLElement>('.rail .fill')
  const ruler = document.createElement('div')
  ruler.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;height:100svh'
  document.body.append(ruler)
  const measure = () => {
    const w = document.documentElement.clientWidth, h = canvas.clientHeight || innerHeight, upright = w / h < 0.95
    // The height with the browser's bars showing. Unlike innerHeight it does not change while scrolling.
    screenful = ruler.offsetHeight || innerHeight
    if (upright !== tall || !blocks) { tall = upright; build() }
    if (w !== width || h !== height) { width = w; height = h; resize() }
    spans = sections.map((el) => { const top = el.getBoundingClientRect().top + scrollY; return [top, Math.max(top, top + el.offsetHeight - screenful)] })
    views = shots.map((s, i) => {
      const frame = { ...s.wide, ...(tall ? s.tall : {}) }, panel = sections[i].querySelector<HTMLElement>('.panel')!
      const over = panel.offsetHeight - screenful
      panel.classList.toggle('long', over > 2)
      const p = panel.getBoundingClientRect(), r = words[i].getBoundingClientRect()
      const box = { l: r.left / width, r: r.right / width, t: (r.top - p.top) / height, b: (r.bottom - p.top) / height }
      // The structure takes the largest part of the screen that the words leave free.
      const top = 58 / height
      let area = { l: 0.02, r: 0.98, t: top, b: Math.max(top + 0.3, box.t) }
      if (!tall && s.id !== 'top') {
        const right = { l: box.r, r: 0.98, t: top, b: 0.97 }, left = { l: 0.02, r: box.l, t: top, b: 0.97 }
        for (const o of [right, left]) if (o.r - o.l > 0.42 && box.t < 0.5) area = o
      }
      if (s.id === 'contact') area = { l: 0, r: 1, t: 0, b: 1 }
      if (lite) words[i].style.setProperty('--shade', s.sky[2])
      const t = 2 * Math.tan((FOV * RAD) / 2)
      return {
        far: Math.max(frame.fit[1] / (t * (area.b - area.t)), frame.fit[0] / (t * (width / height) * (area.r - area.l))),
        x: (area.l + area.r) / 2 - 0.5, y: (area.t + area.b) / 2 - 0.5, scrolls: Math.max(0, over) / height,
        words: new THREE.Vector4(((box.l + box.r) / 2) * width, (1 - (box.t + box.b) / 2) * height, ((box.r - box.l) / 2) * width, ((box.b - box.t) / 2) * height),
      }
    })
    dirty = true
  }
  const resize = () => {
    if (lite) ratio = Math.min(Math.sqrt(mode.pixels / (width * height)), devicePixelRatio, 1.5)
    renderer.setPixelRatio(ratio)
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    lens?.resize(width, height, ratio)
    air.resize(width * ratio, height * ratio)
  }
  /** Scroll position as a shot number. Whole numbers mean the section is resting on screen. */
  const apply = (next: Step) => {
    mode = next
    air.mirrorEvery.value = mode.mirrorEvery
    air.waterUniforms.mirrored.value = Number(mode.mirrorEvery > 0)
    resize()
  }

  const step = (to: number) => { level = to; apply(STEPS[to]) }

  const progress = (y: number) => {
    for (let i = 0; i < spans.length; i++) if (y <= spans[i][1]) return i === 0 || y >= spans[i][0] ? i : i - 1 + (y - spans[i - 1][1]) / (spans[i][0] - spans[i - 1][1])
    return spans.length - 1
  }

  /* State */
  let calm = reduced, rested = 0, dirty = true, dead = false, start = 0, last = 0, frame = 0, frames = 0, slow = 0, at = 0, first = true, sum = 0, late = 0, count = 0, drawn = 0, work = 0, moved = 0
  const hand = { x: 0, y: 0, sx: 0, sy: 0, on: 0, seen: 0 }, pulse = { age: 99 }
  const lift = new Array<number>(8).fill(0)
  let chosen: number[] | null = null
  const spots = shots.map((_, i) => spotOf(i))
  const target = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), v = new THREE.Vector3(), c1 = new THREE.Color(), c2 = new THREE.Color()
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(), touch = new THREE.Vector3(0, -99, 0)

  const frameOf = (i: number) => ({ ...shots[i].wide, ...(tall ? shots[i].tall : {}) })
  const orbOf = (i: number, out: THREE.Vector3) => out.set(...((tall && shots[i].tallOrb) || shots[i].orb)).add(spots[i])
  const blend = (into: THREE.Color, x: string, y: string, f: number) => into.set(x).lerp(c2.set(y), f)

  let seen = 0, before = 0
  /** Judge a phone on stretches of moving frames, so one hiccup changes nothing, and step down until it keeps up. */
  const judge = (stamp: number) => {
    const gap = stamp - seen
    seen = stamp
    if (stamp - start < 1.5 || stamp - moved > 0.3 || gap > 0.5 || forced || document.hidden) return
    sum += gap
    late += Number(gap > 0.021)
    if (++count < (mode.half ? 60 : 30)) return
    const average = sum / count, slow = mode.half ? average > 0.0205 : late > 9
    // A softer picture that is no faster was not worth it: go back up, and stay there.
    if (mode.half && before && average > before * 0.92 && average < 0.05) { forced = true; step(level - 1) }
    else if (slow && level < STEPS.length - 1) { before = mode.half ? average : 0; step(level + 1) }
    else if (slow && average > 0.05) { calm = true; dirty = true }
    else before = 0
    sum = late = count = 0
  }

  const tick = (stamp: number) => {
    if (dead) return
    frame = requestAnimationFrame(tick)
    stamp /= 1000
    if (!start) start = stamp
    // Read the page once, before anything is written to it.
    const y = scrollY
    const time = calm ? 0 : stamp - start, dt = clamp(stamp - last, 0.001, 0.1)
    if (lite) judge(stamp)
    const goal = calm ? Math.round(progress(y)) : progress(y)
    if (calm && !dirty && goal === at && frames > 1) return
    if (Math.abs(goal - at) > 0.0005 || stamp - hand.seen < 1 || pulse.age < 2.5 || stamp - start < 4) moved = stamp
    // At rest a phone draws every other frame, which keeps it cool. Any touch or scroll brings all of them back.
    if (mode.still) return
    if (lite && (mode.half || stamp - moved > 0.6) && ++rested % 2) return
    last = stamp
    drawn++
    const began = performance.now()
    dirty = false
    at = calm || first ? goal : damp(at, goal, lite ? 9 : 5.5, dt)
    if (Math.abs(goal - at) < 0.0005) at = goal
    first = false

    const i = Math.min(shots.length - 2, Math.floor(at)), raw = at - i, f = ease(raw)
    const s0 = shots[i], s1 = shots[i + 1], f0 = frameOf(i), f1 = frameOf(i + 1), v0 = views[i], v1 = views[i + 1]
    const between = Math.sin(Math.PI * f), rise = calm ? 1 : ease((stamp - start) / 3.2)

    /* Blocks */
    const u = blocks!.uniforms
    u.shape.value.set(i, i + 1)
    // On arrival the name builds itself out of the dust.
    u.mixing.value = raw
    u.time.value = time
    u.moving.value = calm ? 0 : 1
    u.fromAt.value.copy(spots[i])
    u.toAt.value.copy(spots[i + 1])
    if (rise < 1 && i === 0 && raw < 0.01) { u.shape.value.set(shots.length - 1, 0); u.fromAt.value.copy(spots[0]).y -= 6; u.toAt.value.copy(spots[0]); u.mixing.value = rise }

    blocks!.show()

    /* Camera */
    hand.sx = damp(hand.sx, hand.x, 3, dt)
    hand.sy = damp(hand.sy, hand.y, 3, dt)
    // Follow the shorter way round, and sway a little so the place feels alive.
    const yaw = (lerp(f0.yaw, f1.yaw, f) + hand.sx * 7 + Math.sin(time * 0.16) * 1.6 + between * (i % 2 ? 26 : -26)) * RAD
    const pitch = Math.max(1.2, lerp(f0.pitch, f1.pitch, f) + hand.sy * 2.4 + between * 7) * RAD
    const far = lerp(v0.far, v1.far, f) * (1 + between * 0.18)
    a.set(...f0.look).add(spots[i])
    b.set(...f1.look).add(spots[i + 1])
    target.lerpVectors(a, b, f)
    camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(far).add(target)
    camera.position.y = Math.max(0.7, camera.position.y)
    camera.lookAt(target)
    const reading = (k: number, view: View) => clamp((y - spans[k][0]) / height, 0, view.scrolls)
    camera.setViewOffset(width, height, -lerp(v0.x, v1.x, f) * width, -lerp(v0.y, v1.y, f) * height, width, height)
    camera.updateMatrixWorld()

    /* Light and air */
    orbOf(i, a)
    orbOf(i + 1, b)
    const ahead = ease(raw * 1.22)
    orb.position.lerpVectors(a, b, ahead)
    orb.position.y += Math.sin(Math.PI * ahead) * 4 + Math.sin(time * 0.9) * 0.06
    if (rise < 1 && i === 0) orb.position.y = lerp(-3, orb.position.y, ease((rise - 0.25) / 0.75))
    orb.scale.setScalar(lerp(s0.orbSize, s1.orbSize, f) * (1 + between * 0.35))
    const light = blend(c1, s0.light, s1.light, f)
    orb.material.color.copy(light).multiplyScalar(4.2)
    lamp.position.copy(orb.position)
    lamp.color.copy(light)
    lamp.intensity = (6 + 26 * lerp(s0.orbSize, s1.orbSize, f)) * rise
    u.lamp.value.copy(light).multiplyScalar(1.5)
    key.color.copy(light)
    key.intensity = lerp(s0.power, s1.power, f) * (0.35 + 0.65 * rise)
    const kx = lerp(s0.key[0], s1.key[0], f), ky = lerp(s0.key[1], s1.key[1], f), kz = lerp(s0.key[2], s1.key[2], f)
    key.target.position.lerpVectors(spots[i], spots[i + 1], f).y = 4
    key.position.set(Math.cos(yaw) * kx + Math.sin(yaw) * kz, ky, -Math.sin(yaw) * kx + Math.cos(yaw) * kz).normalize().multiplyScalar(45).add(key.target.position)
    const sky = air.uniforms
    blend(sky.low.value, s0.sky[0], s1.sky[0], f)
    blend(sky.mid.value, s0.sky[1], s1.sky[1], f)
    blend(sky.high.value, s0.sky[2], s1.sky[2], f)
    sky.lamp.value.copy(light.set(s0.light).lerp(c2.set(s1.light), f))
    sky.stars.value = lerp(s0.stars, s1.stars, f)
    sky.time.value = time
    sky.sun.value.copy(orb.position).sub(camera.position).normalize()
    // The mirror keeps its own copies.
    for (const k of ['low', 'mid', 'high', 'lamp', 'time'] as const) air.waterUniforms[k].value = sky[k].value
    fog.color.copy(sky.low.value).lerp(sky.mid.value, 0.35)
    u.haze.value.copy(sky.low.value).lerp(sky.mid.value, 0.3)
    fill.color.copy(sky.mid.value).lerp(c2.set('#ffffff'), 0.25)
    fill.groundColor.copy(sky.high.value).lerp(sky.low.value, 0.35)
    if (lite) {
      u.keyWay.value.copy(key.position).sub(key.target.position).normalize()
      u.keyLight.value.copy(key.color).multiplyScalar(key.intensity)
      u.lampAt.value.copy(orb.position)
      u.lampLight.value.copy(lamp.color).multiplyScalar(lamp.intensity)
      u.skyLight.value.copy(fill.color).multiplyScalar(fill.intensity)
      u.waterLight.value.copy(fill.groundColor).multiplyScalar(fill.intensity)
      u.air.value.copy(fog.color)
      orb.material.color.setRGB(1, 0.99, 0.96)
      glow!.position.copy(orb.position)
      glow!.scale.setScalar(orb.scale.x * 9)
      glow!.material.color.copy(sky.lamp.value)
    }
    air.follow(camera.position.x, camera.position.z)

    /* Hand and pulse */
    hand.on = damp(hand.on, stamp - hand.seen < 1.6 && !calm ? 1 : 0, 5, dt)
    if (hand.on > 0.02) {
      ray.setFromCamera(new THREE.Vector2(hand.x, -hand.y), camera)
      plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(v).negate(), v.clone().multiplyScalar(1.2).add(target))
      if (ray.ray.intersectPlane(plane, v)) touch.lerp(v, touch.y < -50 ? 1 : 1 - Math.exp(-dt * 10))
      u.touch.value.copy(touch).addScaledVector(camera.up, (hand.on - 1) * 20)
    } else { touch.set(0, -99, 0); u.touch.value.copy(touch) }
    pulse.age += dt
    u.pulse.value.w = pulse.age < 2.4 && !calm ? pulse.age * 11 : 0
    const n = u.lift.value
    for (let g = 1; g < 8; g++) n[g] = lift[g] = calm ? (chosen ? (chosen.includes(g - 1) ? 1 : -1) : 0) : damp(lift[g], chosen ? (chosen.includes(g - 1) ? 1 : -1) : 0, 6, dt)

    /* Words */
    // The next words stay just barely there, so the browser paints them before they are needed and not as they appear.
    words.forEach((el, k) => {
      const shown = 1 - ease((Math.abs(at - k) - 0.1) / 0.26), o = String(shown > 0 ? Math.round(shown * 100) / 100 : Math.abs(at - k) < 1.2 ? 0.004 : 0)
      if (el.style.opacity !== o) {
        el.style.opacity = o
        el.style.translate = shown === 1 || calm ? '' : `0 ${Math.round((at < k ? 1 : -1) * (1 - shown) * 34)}px`
      }
    })
    if (lens) {
    const q = lens.uniforms
    ;[[i, v0], [i + 1, v1]].forEach(([k, view], n) => q.words.value[n].copy((view as View).words).setY((view as View).words.y + reading(k as number, view as View) * height))
    q.quiet.value.set(Number(words[i].style.opacity), Number(words[i + 1].style.opacity))
    q.shade.value.copy(sky.high.value)
    q.time.value = time % 10
    v.copy(orb.position).project(camera)
    lens.sun.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5)
    q.beams.value = 1.15 * clamp(1.6 - Math.max(Math.abs(v.x), Math.abs(v.y)), 0, 1)
    }
    // Its own layer, so that moving it repaints nothing. Only upright screens show it.
    if (tall && line) line.style.transform = `scaleX(${(at / (shots.length - 1)).toFixed(3)})`
    const now = sections[Math.round(at)].dataset.shot!
    if (document.documentElement.dataset.at !== now) {
      document.documentElement.dataset.at = now
      dispatchEvent(new CustomEvent('world:at', { detail: now }))
    }

    if (lens) renderer.setRenderTarget(lens.raw)
    renderer.render(scene, camera)
    lens?.render(renderer)
    if (++frames === 2) onReady()

    work = lerp(work, performance.now() - began, 0.05)
    if (lite) return
    // When a device can't keep up, drop resolution first, then stop the movement.
    if (frames > 20 && !document.hidden) {
      slow = dt > 0.026 ? slow + 1 : Math.max(0, slow - 2)
      if (slow > 36 && ratio > 0.8) { ratio = Math.max(0.8, ratio * 0.82); slow = 0; resize() }
      else if (slow > 60 && dt > 0.075) { calm = true; dirty = true }
    }
  }

  /* Input */
  const move = (e: PointerEvent) => {
    hand.x = (e.clientX / width) * 2 - 1
    hand.y = (e.clientY / height) * 2 - 1
    hand.seen = performance.now() / 1000
  }
  const click = (e: MouseEvent) => {
    if (calm || (e.target as Element).closest('a, button')) return
    ray.setFromCamera(new THREE.Vector2((e.clientX / width) * 2 - 1, 1 - (e.clientY / height) * 2), camera)
    plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(v).negate(), target)
    if (!ray.ray.intersectPlane(plane, v)) return
    blocks!.uniforms.pulse.value.set(v.x, v.y, v.z, 0)
    pulse.age = 0
  }
  const wake = () => { dirty = true }
  addEventListener('pointermove', move, { passive: true })
  addEventListener('pointerdown', move, { passive: true })
  addEventListener('click', click)
  addEventListener('scroll', wake, { passive: true })
  const watch = new ResizeObserver(measure)
  watch.observe(document.body)
  watch.observe(canvas)
  if (lite && SMALL_CHIP.test(chip)) step(2)
  measure()
  // Let the browser build the shaders in the background, so the page does not freeze on arrival.
  renderer.compileAsync(scene, camera).catch(() => {}).then(() => { if (!dead) frame = requestAnimationFrame(tick) })

  return {
    highlight: (towers) => { chosen = towers; dirty = true },
    drawn: () => drawn,
    force: (step) => { forced = true; apply(step) },
    report: () => {
      return `${lite ? `phone version, step ${level + 1} of ${STEPS.length}` : 'desktop version'}${calm ? ', movement off' : ''}\n${canvas.width} x ${canvas.height}\nscript ${work.toFixed(1)} ms\npage ${width} x ${height}\n${chip}`
    },
    dispose: () => {
      dead = true
      cancelAnimationFrame(frame)
      watch.disconnect()
      words.forEach((el) => { el.style.opacity = el.style.translate = '' })
      removeEventListener('pointermove', move)
      removeEventListener('pointerdown', move)
      removeEventListener('click', click)
      removeEventListener('scroll', wake)
      blocks?.dispose()
      air.dispose()
      lens?.dispose()
      ruler.remove()
      renderer.dispose()
    },
  }
}
