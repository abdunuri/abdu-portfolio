import * as THREE from 'three'
import glyphs from './glyphs.json'
import { box, clamp, colour, ease, hump, mix, noise, part, solid, surface, type Model } from './kit'

const TAU = Math.PI * 2

/* The name, as standing letters. The light is the dot of the last i. */
export type NameModel = Model & { letters: THREE.Mesh[]; kick: (mesh: THREE.Object3D) => void; rise: (k: number) => void }

export function nameModel(): NameModel {
  const group = new THREE.Group()
  const letters: THREE.Mesh[] = []
  const hop: { y: number; v: number }[] = []
  const dot = new THREE.Vector3()
  let risen = 1
  /** Room between letters, in font units. */
  const GAP = 34

  const row = (text: string, scale: number, z: number, c: string) => {
    const all = glyphs.glyphs as unknown as Record<string, { w: number; c: (string | number)[][] }>
    const total = [...text].reduce((sum, ch) => sum + all[ch].w + GAP, -GAP) * scale
    let x = -total / 2
    for (const ch of text) {
      const path = new THREE.ShapePath()
      for (const [op, ...n] of all[ch].c) {
        const v = n as number[]
        if (op === 'M') path.moveTo(v[0], v[1])
        else if (op === 'L') path.lineTo(v[0], v[1])
        else if (op === 'Q') path.quadraticCurveTo(v[0], v[1], v[2], v[3])
      }
      const depth = 420
      const g = new THREE.ExtrudeGeometry(path.toShapes(), { depth, bevelEnabled: true, bevelSize: 14, bevelThickness: 22, bevelSegments: 3, curveSegments: 10 })
      g.translate(-all[ch].w / 2, 0, -depth / 2)
      g.scale(scale, scale, scale)
      const mesh = solid(g, c, x + (all[ch].w * scale) / 2, 0, z)
      if (ch === 'ı') dot.set(mesh.position.x, (glyphs.x + 215) * scale, z)
      x += (all[ch].w + GAP) * scale
      letters.push(mesh)
      hop.push({ y: 0, v: 0 })
      group.add(mesh)
    }
  }
  row('Abdulaziz', 0.00158, -3.7, colour.chalk)
  row('Nurı', 0.0027, 2.3, '#3148ee')

  let last = 0
  return {
    group,
    letters,
    seconds: 1.6,
    kick: (mesh) => {
      const s = hop[letters.indexOf(mesh as THREE.Mesh)]
      if (s && s.y < 0.05) s.v = 5
    },
    rise: (k) => { risen = k },
    update: (p, time) => {
      const dt = clamp(time - last, 0, 0.04)
      last = time
      letters.forEach((mesh, i) => {
        const s = hop[i]
        s.v -= 18 * dt
        s.y += s.v * dt
        if (s.y < 0) { s.y = 0; s.v = s.v < -1.5 ? -s.v * 0.35 : 0 }
        const up = part(risen, i * 0.045, 0.4)
        const pop = up === 1 ? 1 : 1 + 2.4 * Math.pow(up - 1, 3) + 1.4 * Math.pow(up - 1, 2)
        mesh.scale.set(1, Math.max(0.001, pop), 1)
        mesh.position.y = s.y + 1.1 * hump(part(p, i * 0.05, 0.35))
        mesh.rotation.x = -s.y * 0.12
      })
    },
    light: (p, time, out) => {
      out.copy(dot)
      const drop = 1 - ease(part(risen, 0.6, 0.4))
      out.y += drop * 14 + letters[letters.length - 1].position.y + 1.6 * hump(part(p, 0.55, 0.45)) + 0.05 * Math.sin(time * 1.7)
    },
  }
}

/* Four years of a degree. The light is standing on the third. */
export function stairs(): Model {
  const group = new THREE.Group()
  const w = 1.75
  const tops = [0.9, 1.8, 2.7, 3.6]
  const tints = [colour.chalk, colour.chalk, colour.coral, colour.chalk]
  tops.forEach((h, i) => group.add(box(w - 0.06, h, 3, tints[i], (i - 1.5) * w, 0, 0, 0.08)))
  // A gate frame on the last step: the finish.
  group.add(box(0.2, 1.9, 0.2, colour.cobalt, 1.5 * w, 3.6, -1.1), box(0.2, 1.9, 0.2, colour.cobalt, 1.5 * w, 3.6, 1.1), box(0.24, 0.24, 2.6, colour.cobalt, 1.5 * w, 5.45, 0))
  return {
    group,
    seconds: 2.6,
    update: () => {},
    light: (p, _t, out) => {
      const x = (i: number) => (i - 1.5) * w
      const there = ease(part(p, 0, 0.3)), back = ease(part(p, 0.65, 0.3))
      const k = there - back
      out.set(mix(x(2), x(3), k), mix(tops[2], tops[3], k) + 0.5 + 1.3 * (hump(part(p, 0, 0.3)) + hump(part(p, 0.65, 0.3))) + 0.35 * Math.abs(Math.sin(part(p, 0.32, 0.3) * TAU)), 0)
    },
  }
}

/* Gagari: an oven. The light is the fire. */
export function bakery(): Model {
  const group = new THREE.Group()
  group.add(solid(new THREE.CylinderGeometry(2.5, 2.6, 1.1, 48), colour.coral, -0.9, 0.55, -0.6))
  group.add(solid(new THREE.SphereGeometry(2.3, 48, 24, 0, TAU, 0, Math.PI / 2), colour.chalk, -0.9, 1.1, -0.6))
  group.add(solid(new THREE.CylinderGeometry(0.42, 0.5, 2, 24), colour.coral, -1.7, 3.6, -1.3))
  group.add(solid(new THREE.CylinderGeometry(0.6, 0.6, 0.22, 24), colour.chalk, -1.7, 4.65, -1.3))
  const mouth = (r: number, d: number, m: string, z: number) => {
    const s = new THREE.Shape()
    s.moveTo(-r, 0).lineTo(r, 0).lineTo(r, r * 0.35).absarc(0, r * 0.35, r, 0, Math.PI, false)
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 24 })
    return solid(g, m, -0.9, 1.1, z)
  }
  group.add(mouth(1.12, 0.6, colour.coral, 1.2), mouth(0.86, 0.03, colour.night, 1.8))
  group.add(box(3.4, 0.9, 2, colour.cobalt, 1.9, 0, 2.7, 0.1), box(3.1, 0.1, 1.7, colour.chalk, 1.9, 0.9, 2.7))
  const loaf = new THREE.CapsuleGeometry(0.27, 0.42, 6, 16)
  loaf.rotateX(Math.PI / 2)
  const loaves = Array.from({ length: 8 }, (_, i) => {
    const m = solid(loaf, colour.crust, 0.75 + (i % 4) * 0.76, 1.22, 2.3 + Math.floor(i / 4) * 0.82)
    m.userData.home = m.position.clone()
    group.add(m)
    return m
  })
  const smoke = Array.from({ length: 5 }, () => {
    const m = solid(new THREE.IcosahedronGeometry(0.4, 3), colour.chalk)
    m.castShadow = false
    group.add(m)
    return m
  })
  const from = new THREE.Vector3(-0.9, 1.7, 1.9)
  return {
    group,
    seconds: 3.4,
    update: (p, time) => {
      loaves.forEach((m, i) => {
        const home = m.userData.home as THREE.Vector3
        const k = p === 0 ? 1 : part(p, 0.12 + i * 0.075, 0.24)
        m.position.lerpVectors(from, home, ease(k))
        m.position.y += 1.7 * hump(k)
        m.rotation.x = p === 0 ? 0 : (1 - k) * TAU
        m.scale.setScalar(p > 0 && p < 0.1 ? 1 - p * 10 : Math.max(0.001, Math.min(1, k * 4)))
        if (p > 0 && p < 0.1) m.position.copy(home)
      })
      smoke.forEach((m, i) => {
        const k = (time * 0.16 + i / 5) % 1
        m.position.set(-1.7 + Math.sin(k * 5 + i) * 0.25 + k * 0.7, 4.8 + k * 2.6, -1.3)
        m.scale.setScalar(Math.max(0.001, hump(k) * (0.55 + 0.6 * k) * (1 + 0.5 * hump(p))))
      })
    },
    light: (p, time, out) => { out.set(-0.9, 1.62 + 0.04 * Math.sin(time * 6), 2.05 + 0.35 * hump(p)) },
  }
}

/* Techvent: an amphitheatre. The light has the stage. */
export function arena(): Model {
  const group = new THREE.Group()
  const tier = (r0: number, r1: number, h: number, m: string) => {
    const s = new THREE.Shape()
    s.absarc(0, 0, r1, 0, Math.PI, false)
    s.absarc(0, 0, r0, Math.PI, 0, true)
    const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 48 })
    g.rotateX(-Math.PI / 2)
    return solid(g, m)
  }
  const radii = [2.1, 2.95, 3.8, 4.65, 5.3]
  for (let i = 0; i < 4; i++) group.add(tier(radii[i], radii[i + 1], 0.5 + i * 0.6, i % 2 ? colour.marigold : colour.chalk))
  group.add(solid(new THREE.CylinderGeometry(1.5, 1.6, 0.35, 48), colour.coral, 0, 0.17, 0.5))
  group.add(box(0.14, 3, 0.14, colour.chalk, -2.3, 0, 1.4), box(0.14, 3, 0.14, colour.chalk, 2.3, 0, 1.4))
  const flag = new THREE.PlaneGeometry(1, 0.6, 8, 1)
  flag.translate(0.5, 0, 0)
  const flagPaint = surface(colour.coral)
  flagPaint.side = THREE.DoubleSide
  const flags = [-2.3, 2.3].map((x) => { const m = solid(flag.clone(), flagPaint, x, 2.65, 1.4); group.add(m); return m })

  const seats: { a: number; r: number; y: number }[] = []
  for (let i = 0; i < 4; i++) {
    const r = (radii[i] + radii[i + 1]) / 2 + 0.08, n = 9 + i * 4
    for (let j = 0; j < n; j++) if (noise(i * 40 + j) > 0.16) seats.push({ a: Math.PI * (0.06 + (0.88 * j) / (n - 1)), r, y: 0.5 + i * 0.6 })
  }
  const crowd = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.17, 0.26, 4, 12), surface('#ffffff'), seats.length)
  crowd.castShadow = true
  crowd.frustumCulled = false
  const tints = [colour.cobalt, colour.coral, colour.plum, colour.leaf].map((c) => new THREE.Color(c))
  seats.forEach((_, i) => crowd.setColorAt(i, tints[Math.floor(noise(i + 7) * 4)]))
  group.add(crowd)
  const at = new THREE.Matrix4()
  return {
    group,
    seconds: 3,
    update: (p, time) => {
      seats.forEach((s, i) => {
        const wave = hump(part(p, (s.a / Math.PI) * 0.36, 0.16)) + hump(part(p, 0.46 + (1 - s.a / Math.PI) * 0.36, 0.16))
        at.makeTranslation(Math.cos(s.a) * s.r, s.y + 0.3 + wave * 0.75 + 0.03 * Math.sin(time * 2 + i), -Math.sin(s.a) * s.r)
        crowd.setMatrixAt(i, at)
      })
      crowd.instanceMatrix.needsUpdate = true
      flags.forEach((m, i) => {
        const pos = m.geometry.attributes.position as THREE.BufferAttribute
        for (let v = 0; v < pos.count; v++) pos.setZ(v, Math.sin(time * 4 - pos.getX(v) * 5 + i) * 0.13 * pos.getX(v))
        pos.needsUpdate = true
      })
    },
    light: (p, time, out) => { out.set(1.1 * Math.sin(p * TAU), 0.85 + 0.5 * Math.abs(Math.sin(p * TAU * 2)) + 0.03 * Math.sin(time * 2), 0.5) },
  }
}

/* NURSAD TECH: a tower that twists. */
export function tower(): Model {
  const group = new THREE.Group()
  const floors = Array.from({ length: 9 }, (_, i) => {
    const f = new THREE.Group(), s = 3.3 - i * 0.16
    f.position.y = i * 0.78
    f.add(box(s, 0.24, s, i % 3 === 0 ? colour.coral : colour.chalk, 0, 0.54, 0, 0.05), box(s - 0.45, 0.54, s - 0.45, '#3b4a9a'))
    group.add(f)
    return f
  })
  return {
    group,
    seconds: 3.2,
    update: (p, time) => floors.forEach((f, i) => {
      const k = part(p, i * 0.035, 0.68)
      const spring = k === 0 || k === 1 ? 0 : 1 - Math.pow(2, -9 * k) * Math.cos(k * 15)
      f.rotation.y = i * 0.15 + 0.05 * Math.sin(time * 0.6 + i * 0.35) + (Math.PI / 2) * spring
    }),
    light: (p, time, out) => { out.set(0, 7.6 + 1.8 * hump(p) + 0.05 * Math.sin(time * 1.8), 0) },
  }
}

/* MailFlow: letters fall into the right box. */
export function mailroom(): Model {
  const group = new THREE.Group()
  const tints = [colour.coral, colour.cobalt, colour.marigold]
  const xs = [-2.5, 0, 2.5]
  xs.forEach((x, i) => {
    const w = 2.1, h = 1.7 + i * 0.35, d = 1.7, t = 0.14
    group.add(
      box(w, 0.14, d, tints[i], x, 0, 0), box(w, h, t, tints[i], x, 0, d / 2), box(w, h + 0.5, t, tints[i], x, 0, -d / 2),
      box(t, h, d, tints[i], x - w / 2, 0, 0), box(t, h, d, tints[i], x + w / 2, 0, 0),
    )
  })
  const flap = new THREE.Shape()
  flap.moveTo(-0.7, 0.46).lineTo(0.7, 0.46).lineTo(0, -0.08).closePath()
  const flapGeometry = new THREE.ExtrudeGeometry(flap, { depth: 0.03, bevelEnabled: false })
  const letters = Array.from({ length: 12 }, (_, i) => {
    const m = new THREE.Group(), b = i % 3
    m.add(box(1.5, 1, 0.09, colour.chalk, 0, -0.5, 0, 0.03), solid(flapGeometry, tints[b], 0, 0, 0.045))
    m.userData = { x: xs[b] + (noise(i) - 0.5) * 0.25, y: 1.45 + b * 0.35 + (noise(i + 30) - 0.5) * 0.3, z: -0.52 + Math.floor(i / 3) * 0.34, tilt: (noise(i + 60) - 0.5) * 0.3 }
    group.add(m)
    return m
  })
  return {
    group,
    seconds: 3.6,
    update: (p) => letters.forEach((m, i) => {
      const u = m.userData
      const leave = p === 0 ? 0 : ease(part(p, 0, 0.14))
      const k = p === 0 ? 1 : part(p, 0.16 + i * 0.05, 0.26)
      if (p > 0 && k === 0) {
        m.position.set(u.x, u.y + leave * 9, u.z)
        m.scale.setScalar(Math.max(0.001, 1 - leave))
      } else {
        const e = 1 - (1 - k) * (1 - k)
        m.position.set(mix(0, u.x, ease(k * 1.4)), mix(8.5, u.y, k * k), u.z)
        m.scale.setScalar(Math.min(1, 0.001 + k * 5))
        m.rotation.y = (1 - e) * TAU
      }
      m.rotation.z = u.tilt
    }),
    light: (p, time, out) => {
      const k = Math.sin(p * TAU)
      out.set(k * 2.5, 3.6 + 0.7 * Math.abs(Math.sin(p * TAU * 2)) + 0.05 * Math.sin(time * 1.8), -0.3)
    },
  }
}

/* Passport bot: five gates, one after another. */
export function gates(): Model {
  const group = new THREE.Group()
  const n = 5, gap = 1.75
  const s = new THREE.Shape()
  s.moveTo(-1.5, 0).lineTo(1.5, 0).lineTo(1.5, 1.7).absarc(0, 1.7, 1.5, 0, Math.PI, false).lineTo(-1.5, 0)
  const hole = new THREE.Path()
  hole.moveTo(-0.95, 0).lineTo(0.95, 0).lineTo(0.95, 1.7).absarc(0, 1.7, 0.95, 0, Math.PI, false).lineTo(-0.95, 0)
  s.holes.push(hole)
  const arch = new THREE.ExtrudeGeometry(s, { depth: 0.36, bevelEnabled: false, curveSegments: 32 })
  arch.translate(0, 0, -0.18)
  arch.rotateY(Math.PI / 2)
  const tints = [colour.chalk, colour.cobalt, colour.chalk, colour.coral, colour.chalk]
  const doors = tints.map((c, i) => {
    const x = (i - (n - 1) / 2) * gap
    group.add(solid(arch, c, x, 0, 0))
    return [-1, 1].map((side) => {
      const hinge = new THREE.Group()
      hinge.position.set(x, 0, side * 0.92)
      hinge.add(box(0.1, 1.55, 0.88, colour.plum, 0, 0, -side * 0.45, 0.03))
      group.add(hinge)
      return { hinge, side }
    })
  })
  const start = -((n - 1) / 2) * gap - 1.3, end = -start + 0.2
  // The passport waiting at the far side.
  const book = new THREE.Group()
  book.add(box(0.22, 1.5, 1.1, colour.leaf, 0, 0, 0, 0.05))
  const seal = solid(new THREE.TorusGeometry(0.26, 0.05, 10, 32), colour.marigold, -0.12, 0.85, 0)
  seal.rotation.y = Math.PI / 2
  book.add(seal)
  book.position.set(end + 0.75, 0, 0)
  group.add(book)
  return {
    group,
    seconds: 4,
    update: (p, time) => {
      const x = mix(start, end, part(p, 0.05, 0.6))
      doors.forEach((pair, i) => {
        const gx = (i - (n - 1) / 2) * gap
        const open = p === 0 ? 0 : ease((x - gx + 1.5) / 1) * (1 - ease(part(p, 0.72 + i * 0.03, 0.14)))
        pair.forEach(({ hinge, side }) => { hinge.rotation.y = side * open * 1.75 })
      })
      book.position.y = 0.7 * hump(part(p, 0.62, 0.2))
      book.rotation.y = TAU * ease(part(p, 0.62, 0.24)) + 0.06 * Math.sin(time)
    },
    light: (p, time, out) => {
      const go = part(p, 0.05, 0.6), back = ease(part(p, 0.78, 0.22))
      out.set(mix(mix(start, end - 0.2, go), start, back), 0.5 + 4.6 * hump(back) + (p === 0 ? 0.04 * Math.sin(time * 2) : 0), 0)
    },
  }
}

/* LinkedIn automation: a week of posts, turned over a day at a time. */
export function calendar(): Model {
  const group = new THREE.Group()
  const cols = 7, rows = 4, step = 0.98
  group.add(box(cols * step + 0.5, 0.35, 1.5, colour.cobalt), box(0.2, rows * step + 0.6, 0.3, colour.cobalt, -(cols * step) / 2 - 0.12, 0.3, 0), box(0.2, rows * step + 0.6, 0.3, colour.cobalt, (cols * step) / 2 + 0.12, 0.3, 0))
  const tiles: { m: THREE.Group; c: number; r: number }[] = []
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
    const m = new THREE.Group()
    const front = noise(c * 9 + r) > 0.72 ? colour.marigold : colour.chalk
    m.add(box(0.88, 0.88, 0.07, front, 0, -0.44, 0.036, 0.03), box(0.88, 0.88, 0.07, noise(c + r * 13) > 0.5 ? colour.leaf : colour.plum, 0, -0.44, -0.036, 0.03))
    m.position.set((c - (cols - 1) / 2) * step, 0.95 + r * step, 0)
    group.add(m)
    tiles.push({ m, c, r })
  }
  const top = 0.6 + rows * step
  return {
    group,
    seconds: 3.6,
    update: (p, time) => tiles.forEach(({ m, c, r }) => {
      const turn = ease(part(p, c * 0.075 + r * 0.02, 0.14)) + ease(part(p, 0.68 + r * 0.03, 0.2))
      m.rotation.y = Math.PI * turn + 0.05 * Math.sin(time * 1.3 + c * 0.5)
    }),
    light: (p, time, out) => {
      const go = part(p, 0, 0.6) * 6, back = ease(part(p, 0.68, 0.32)) * 6
      const x = p === 0 ? 0 : go - back
      out.set((x - 3) * step, top + 0.45 + (p > 0 && p < 0.6 ? 0.55 * Math.abs(Math.sin(go * Math.PI)) : 0) + 2 * hump(back / 6) + 0.03 * Math.sin(time * 2), 0)
    },
  }
}

/* Trade automation: candles. The light rides the price. */
export function market(): Model {
  const group = new THREE.Group()
  const n = 10, step = 0.82
  group.add(box(n * step + 0.5, 0.25, 2, colour.chalk))
  const candles = Array.from({ length: n }, (_, i) => {
    const m = new THREE.Group()
    const up = noise(i + 3) > 0.42
    const body = box(0.56, 1, 0.56, up ? colour.leaf : colour.cobalt, 0, -0.5, 0, 0.05)
    const wick = solid(new THREE.CylinderGeometry(0.06, 0.06, 1, 10), colour.chalk)
    m.add(body, wick)
    m.position.x = (i - (n - 1) / 2) * step
    group.add(m)
    return { m, body, wick }
  })
  const price = (i: number, p: number) => 2 + i * 0.16 + Math.sin(i * 1.1) * 0.7 + hump(p) * (Math.sin(i * 0.9 + p * 14) * 1.1 + 0.4)
  const size = (i: number, p: number) => 0.8 + noise(i) * 1.1 + hump(p) * 0.5 * Math.sin(i * 2 + p * 18)
  return {
    group,
    seconds: 4,
    update: (p) => candles.forEach(({ m, body, wick }, i) => {
      const s = Math.max(0.25, size(i, p))
      m.position.y = Math.max(price(i, p), s / 2 + 0.6)
      body.scale.y = s
      wick.scale.y = s + 0.9
    }),
    light: (p, time, out) => {
      const x = p === 0 ? n - 1 : (n - 1) * (part(p, 0.05, 0.85) + (p < 0.05 ? 1 - p / 0.05 : 0))
      const i = Math.floor(x), f = x - i
      const top = (k: number) => { const s = Math.max(0.25, size(k, p)); return Math.max(price(k, p), s / 2 + 0.6) + s / 2 + 0.45 }
      out.set((x - (n - 1) / 2) * step, mix(top(i), top(Math.min(n - 1, i + 1)), f) + 0.4 + 0.03 * Math.sin(time * 2), 0)
    },
  }
}

/* Nujum, "stars": a phone you ask, and the laptops it finds. The light picks the best match. */
export function finder(): Model {
  const group = new THREE.Group()
  const phone = new THREE.Group()
  phone.add(box(3, 5.4, 0.4, colour.night, 0, 0, 0, 0.18), box(2.66, 5, 0.06, '#7a5cff', 0, 0.2, 0.2, 0.03))
  const bubbles = [[-0.35, 4.2, 1.6, colour.chalk], [0.4, 3.35, 1.5, colour.marigold], [-0.25, 2.5, 1.8, colour.chalk]] as const
  const said = bubbles.map(([x, y, w, c]) => { const m = box(w, 0.58, 0.16, c, x, 0, 0.3, 0.07); m.position.y = y; phone.add(m); return m })
  phone.position.z = -1.6
  phone.rotation.x = -0.1
  group.add(phone)

  const shape = new THREE.Shape()
  for (let i = 0; i < 8; i++) {
    const r = i % 2 ? 0.13 : 0.46, a = (i / 8) * TAU
    if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    else shape.moveTo(r, 0)
  }
  const starShape = new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.05, bevelSegments: 2 })
  const stars = Array.from({ length: 7 }, () => { const m = solid(starShape, colour.chalk); group.add(m); return m })

  const laptops = [-2.7, 0, 2.7].map((x, i) => {
    const m = new THREE.Group(), lid = new THREE.Group()
    const tint = [colour.coral, colour.cobalt, colour.leaf][i]
    m.add(box(1.9, 0.14, 1.25, tint, 0, 0, 0, 0.05))
    lid.position.set(0, 0.14, -0.58)
    lid.add(box(1.9, 1.25, 0.1, tint, 0, 0, 0, 0.05), box(1.66, 1.02, 0.04, colour.chalk, 0, 0.12, 0.06, 0.02))
    m.add(lid)
    m.position.set(x, 0, i === 1 ? 2.2 : 1.7)
    m.rotation.y = -x * 0.09
    group.add(m)
    return { m, lid }
  })
  return {
    group,
    seconds: 3.8,
    update: (p, time) => {
      said.forEach((m, i) => m.scale.setScalar(p === 0 ? 1 : Math.max(0.001, ease(part(p, 0.03 + i * 0.09, 0.08)))))
      stars.forEach((m, i) => {
        const a = (i / 7) * TAU + time * 0.12 + ease(p) * TAU
        m.position.set(Math.cos(a) * 3.1, 5.3 + Math.sin(a) * 0.9 + (i % 2) * 0.5, -1.6 + Math.sin(a) * 1.4)
        m.rotation.set(0, time * 0.5 + i, 0)
        m.scale.setScalar((0.65 + noise(i) * 0.6) * (1 + 0.5 * hump(part(p, i * 0.05, 0.4))))
      })
      laptops.forEach(({ m, lid }, i) => {
        const shut = p === 0 ? 0 : ease(part(p, 0, 0.12)) * (1 - ease(part(p, 0.34 + i * 0.1, 0.16)))
        lid.rotation.x = mix(-0.22, Math.PI / 2 - 0.02, shut)
        m.position.y = 0.5 * hump(part(p, 0.34 + i * 0.1, 0.2))
      })
    },
    light: (p, time, out) => {
      const down = p === 0 ? 1 : 1 - ease(part(p, 0, 0.16)) + ease(part(p, 0.62, 0.3))
      const spin = part(p, 0.12, 0.55) * TAU
      out.set(Math.sin(spin) * 2.4 * (1 - down), mix(7.4, 2.05, down) + 0.04 * Math.sin(time * 2), mix(-1.6, 1.6, down))
    },
  }
}

/** A flat-topped acacia. */
export function acacia(): THREE.Group {
  const group = new THREE.Group()
  const crown = new THREE.SphereGeometry(1, 24, 10, 0, TAU, 0, Math.PI / 2)
  crown.scale(1, 0.4, 1)
  const base = new THREE.CircleGeometry(1, 24)
  base.rotateX(Math.PI / 2)
  group.add(solid(crown, colour.leaf, 0, 1.6, 0), solid(base, colour.leaf, 0, 1.6, 0), solid(new THREE.CylinderGeometry(0.06, 0.12, 1.65, 8), '#8a4b38', 0, 0.82, 0))
  return group
}
