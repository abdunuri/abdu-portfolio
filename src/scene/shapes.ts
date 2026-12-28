import * as THREE from 'three'
import slats from './slats.json'

/** One block. Everything in the world is built from the same set of them. */
export type Block = {
  at: [number, number, number]
  size: [number, number, number]
  /** Turn around y, then x, then z, in radians. */
  turn?: [number, number, number]
  colour: string
  /** Light it gives off by itself. */
  glow?: number
  /** How far it floats up and down. */
  drift?: number
  /** Which project a tower belongs to, for the skills. */
  group?: number
}
export type Shape = Block[]

const TAU = Math.PI * 2
const { sin, cos, PI, floor, hypot } = Math
/** Repeatable noise, 0 to 1. */
export const noise = (n: number) => { const s = sin(n * 127.1 + 11.7) * 43758.5453; return s - floor(s) }
const pick = (list: string[], n: number) => list[floor(noise(n) * list.length)]
const range = (n: number) => Array.from({ length: n }, (_, i) => i)

type Glyphs = Record<string, { w: number; s: number[][] }>
const GAP = 26
const lineWidth = (text: string) => [...text].reduce((w, c) => w + (slats.glyphs as Glyphs)[c].w + GAP, -GAP)

/** A line of text as standing columns. Light passes between them. */
function columns(text: string, width: number, x0: number, y0: number, z: number, depth: number, tints: string[]): Shape {
  const k = width / lineWidth(text), out: Shape = []
  let x = x0
  for (const [n, c] of [...text].entries()) {
    const glyph = (slats.glyphs as Glyphs)[c]
    glyph.s.forEach(([sx, a, b], i) => out.push({
      at: [x + sx * k, y0 + ((a + b) / 2) * k, z + (noise(i + n * 60) - 0.5) * depth * 0.22],
      size: [slats.step * k * 0.86, (b - a) * k, depth * (0.85 + 0.3 * noise(i * 3 + n * 71))],
      colour: pick(tints, i + n * 31), glow: 0.16,
    }))
    x += (glyph.w + GAP) * k
  }
  return out
}
const NAME = ['#ffffff', '#f3efff', '#fff6ec', '#e9e8ff']
/** Where the dot of the last i belongs: x along the line, y above its foot, both for a width of 1. */
const dotOf = (text: string) => {
  const before = lineWidth(text.slice(0, -1)) + GAP, i = (slats.glyphs as Glyphs)['ı'], total = lineWidth(text)
  return { x: (before + i.w / 2) / total, y: (slats.cap - 40) / total }
}

/** Wide screens read the name in one line along the water. Tall ones stack it into a monument. */
export const WIDE = 23, TALL = 12.5
const SPACE = 0.03
const nuriWidth = WIDE * (1 - SPACE) * (lineWidth('Nurı') / (lineWidth('Abdulaziz') + lineWidth('Nurı')))
export const wideName = (): Shape => {
  const first = WIDE * (1 - SPACE) - nuriWidth
  return [...columns('Abdulaziz', first, -WIDE / 2, 0.15, 0, 0.9, NAME), ...columns('Nurı', nuriWidth, WIDE / 2 - nuriWidth, 0.15, 0, 0.9, NAME)]
}
export const tallName = (): Shape => [...columns('Abdulaziz', TALL, -TALL / 2, 7.1, 0, 0.8, NAME), ...columns('Nurı', TALL, -TALL / 2, 0.15, 0, 1.5, NAME)]
export const wideDot: [number, number, number] = [WIDE / 2 - nuriWidth + dotOf('Nurı').x * nuriWidth, 0.15 + dotOf('Nurı').y * nuriWidth, 0]
export const tallDot: [number, number, number] = [-TALL / 2 + dotOf('Nurı').x * TALL, 0.15 + dotOf('Nurı').y * TALL, 0]

/** Four years as one turning stair. Three are lit. */
export const LANDING = (y: number) => { const a = 1.5 + (y / 4) * TAU * 1.25; return [cos(a) * 3.6, y * 2.35 + 0.4, sin(a) * 3.6] as [number, number, number] }
export function stair(): Shape {
  const out: Shape = [], n = 132
  for (const i of range(n)) {
    const k = i / (n - 1), a = 1.5 + k * TAU * 1.25, y = k * 9.4, year = k * 4
    const landing = (i + 1) % 33 === 0
    out.push({ at: [cos(a) * 3.6, y + 0.1, sin(a) * 3.6], size: [landing ? 3.5 : 2.9, 0.2, landing ? 1.1 : 0.36], turn: [-a, 0, 0], colour: year <= 3 ? '#fff4e2' : '#8b93c9', glow: year <= 3 ? (landing ? 0.5 : 0.05) : 0 })
    for (const j of range(3)) out.push({ at: [cos(a) * (2.6 + j), y / 2 - 0.05, sin(a) * (2.6 + j)], size: [0.07, Math.max(0.05, y), 0.07], turn: [-a, 0, 0], colour: year <= 3 ? '#b9c4ff' : '#5560a8' })
  }
  for (const i of range(26)) out.push({ at: [0, 0.2 + i * 0.4, 0], size: [1.1 - i * 0.012, 0.32, 1.1 - i * 0.012], turn: [i * 0.16, 0, 0], colour: '#7f8be0' })
  return out
}

/** Nujum, "stars". */
export function star(): Shape {
  const out: Shape = [], n = 760, up = new THREE.Vector3(0, 0, 1), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3()
  const axes = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0.577, 0.577, 0.577], [-0.577, 0.577, 0.577], [0.577, -0.577, 0.577], [0.577, 0.577, -0.577]].map((a) => new THREE.Vector3(...a))
  for (const i of range(n)) {
    const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996
    v.set(cos(a) * r, y, sin(a) * r)
    const point = Math.max(...axes.map((ax, k) => Math.pow(Math.abs(v.dot(ax)), 26) * (k < 3 ? 1 : 0.62)))
    const long = 0.5 + 3.6 * point, from = 1.5
    e.setFromQuaternion(q.setFromUnitVectors(up, v), 'YXZ')
    out.push({ at: [v.x * (from + long / 2), 5 + v.y * (from + long / 2), v.z * (from + long / 2)], size: [0.13, 0.13, long], turn: [e.y, e.x, e.z], colour: pick(['#e9fbff', '#8fe3f0', '#4fb3d9', '#2f7fc4'], i), glow: point > 0.5 ? 0.25 : 0, drift: 0.04 })
  }
  return out
}
/** Title and price run together: two ordered rings jam into one knot. */
export function knot(): Shape {
  const out: Shape = [], n = 900
  for (const i of range(n)) {
    const t = (i / n) * TAU, lane = i % 5, r = 3.1 + 1.25 * cos(3 * t), jam = Math.pow(0.5 + 0.5 * cos(t * 2 - 0.6), 6)
    const x = r * cos(2 * t), y = r * sin(2 * t), z = 1.7 * sin(3 * t)
    const spread = 0.16 * lane + jam * 1.1
    out.push({
      at: [x + (noise(i) - 0.5) * spread * 2, 5 + y + (noise(i + 900) - 0.5) * spread * 2, z + (noise(i + 1800) - 0.5) * spread * 2],
      size: [0.52, 0.26, 0.09], turn: [2 * t + noise(i) * (0.3 + jam * 5), noise(i + 5) * (0.3 + jam * 4), t], colour: jam > 0.35 ? pick(['#ff9fb6', '#ffd0c0', '#f7668f'], i) : pick(['#8fe3f0', '#4fb3d9', '#e9fbff'], i), glow: jam > 0.6 ? 0.22 : 0, drift: 0.1,
    })
  }
  return out
}
/** Sorted at last: every listing on its own orbit, and three that match. */
export function galaxy(): Shape {
  const out: Shape = []
  for (const ring of range(11)) {
    const r = 2 + ring * 0.62, n = floor(r * 9)
    for (const i of range(n)) {
      const a = (i / n) * TAU + ring * 0.33, match = (ring === 3 && i === 3) || (ring === 6 && i === 30) || (ring === 8 && i === 8)
      out.push({ at: [cos(a) * r, 3.4 + sin(a) * r * 0.22 + (match ? 1.4 : 0), sin(a) * r], size: match ? [1.1, 0.74, 0.1] : [0.44, 0.3, 0.06], turn: [-a + PI / 2, match ? 0 : -0.5, 0], colour: match ? '#ffffff' : pick(['#8fe3f0', '#4fb3d9', '#2f7fc4', '#bff2f6'], i + ring * 70), glow: match ? 1.6 : 0.03, drift: match ? 0.2 : 0.05 })
    }
  }
  return out
}

/** Gagari: a domed oven, laid brick by brick, with the fire inside. */
export function oven(): Shape {
  const out: Shape = [], R = 4.7, rows = 24
  for (const j of range(rows)) {
    const up = (j / rows) * (PI / 2) * 0.96, r = R * cos(up), y = 0.25 + R * 1.18 * sin(up), n = Math.max(5, floor((TAU * r) / 0.86))
    for (const i of range(n)) {
      const a = ((i + (j % 2) / 2) / n) * TAU, x = cos(a) * r, z = sin(a) * r
      if (z > 0 && hypot(x, y * 0.86) < 2.15) continue
      const loose = noise(i + j * 91) > 0.93
      out.push({ at: [x * (loose ? 1.09 : 1), y, z * (loose ? 1.09 : 1)], size: [(TAU * r) / n - 0.09, 0.27, 0.62], turn: [PI / 2 - a, -up * 0.9, 0], colour: pick(['#e9d7c6', '#cdb6ab', '#f6ece0', '#a99cb4'], i + j * 57) })
    }
  }
  for (const i of range(17)) { const a = (i / 16) * PI; out.push({ at: [cos(a) * 2.35, 0.2 + sin(a) * 2.6, 4.3], size: [0.5, 0.42, 1.3], turn: [0, 0, a], colour: '#ffffff' }) }
  for (const i of range(9)) for (const s of [-1, 1]) for (const k of range(3)) out.push({ at: [s * (3.2 + k * 1.05), 0.55, 5.4 + i * 0.52 - 1.4], size: [0.8, 0.34, 0.4], colour: pick(['#ffbf7a', '#f59d57', '#ffd9a6'], i * 7 + k + s), glow: 0.08 })
  for (const s of [-1, 1]) out.push({ at: [s * 4.25, 0.2, 6.1], size: [3.4, 0.3, 5], colour: '#7a7fa8' })
  return out
}
/** One day locked shut, and the next already filling beside it. */
export function vault(): Shape {
  const out: Shape = []
  const drum = (x: number, z: number, full: number, tints: string[]) => {
    for (const j of range(17)) for (const i of range(30)) {
      const k = (j * 30 + i) / 510
      if (k > full + (noise(i + j * 31) - 0.5) * 0.12) continue
      const a = ((i + (j % 2) / 2) / 30) * TAU
      out.push({ at: [x + cos(a) * 2.8, 0.3 + j * 0.46, z + sin(a) * 2.8], size: [0.52, 0.4, 0.5], turn: [PI / 2 - a, 0, 0], colour: pick(tints, i + j * 37) })
    }
  }
  drum(-3.7, -0.6, 2, ['#aab3e6', '#8a94d0', '#c9d0f7'])
  drum(3.7, 0.6, 0.42, ['#ffd9a6', '#ffbf7a', '#fff0dc'])
  for (const i of range(28)) { const a = (i / 28) * TAU; out.push({ at: [-3.7 + cos(a) * 3.15, 4.1, -0.6 + sin(a) * 3.15], size: [0.74, 0.7, 0.2], turn: [PI / 2 - a, 0, 0], colour: '#ffffff', glow: 0.08 }) }
  for (const i of range(26)) out.push({ at: [3.7 + sin(i * 2.4) * (0.5 + noise(i)), 3.6 + i * 0.32, 0.6 + cos(i * 2.4) * (0.5 + noise(i + 9))], size: [0.52, 0.4, 0.5], turn: [i, i * 0.7, 0], colour: '#ffd9a6', glow: 0.12, drift: 0.35 })
  return out
}
/** The quiet screen: a wall of days with one part missing. */
export function wall(): Shape {
  const out: Shape = []
  for (const x of range(31)) for (const y of range(19)) {
    const px = (x - 15) * 0.54, py = 0.4 + y * 0.54, hole = hypot((px - 1.9) * 0.8, py - 5.6)
    if (hole < 1.7) continue
    const edge = Math.exp(-(hole - 1.7) * 0.9)
    out.push({ at: [px, py, edge * 1.5 * noise(x * 7 + y) + (noise(x + y * 40) - 0.5) * 0.22], size: [0.47, 0.47, 0.42], turn: [edge * (noise(x + y) - 0.5) * 1.4, edge * (noise(x * y + 3) - 0.5) * 1.4, 0], colour: pick(['#cdb6ab', '#a99cb4', '#e9d7c6', '#8a94d0'], x + y * 33) })
  }
  return out
}

/** Techvent: a bowl of seats around one lit stage. */
export function bowl(): Shape {
  const out: Shape = []
  for (const j of range(13)) {
    const r = 3.1 + j * 0.62, n = floor(r * 7)
    for (const i of range(n)) {
      const a = -0.32 + (i / (n - 1)) * (PI + 0.64)
      if (Math.abs(((a / PI) * 4) % 1) < 0.07) continue
      const h = 0.3 + j * j * 0.045 + j * 0.12, taken = noise(i + j * 83) > 0.42
      out.push({ at: [cos(a) * r, h / 2, -sin(a) * r], size: [0.4, h, 0.5], turn: [a + PI / 2, 0, 0], colour: pick(['#3f56c8', '#5870e4', '#33459f'], i + j * 9) })
      if (taken) out.push({ at: [cos(a) * r, h + 0.24, -sin(a) * r], size: [0.22, 0.44, 0.22], turn: [a + PI / 2, 0, 0], colour: pick(['#ffffff', '#ffd2ec', '#a9f0ff', '#ff8ec9'], i * 3 + j * 17), glow: 0.1, drift: 0.05 })
    }
  }
  for (const i of range(5)) out.push({ at: [0, 0.08 + i * 0.12, 0], size: [3.6 - i * 0.5, 0.12, 3.6 - i * 0.5], turn: [i * 0.39, 0, 0], colour: '#ffffff', glow: 0.05 })
  return out
}

/** MailFlow: one stream of mail parts into three. */
export function stream(): Shape {
  const out: Shape = [], n = 780
  for (const i of range(n)) {
    const lane = (i % 3) - 1, t = i / n, part = Math.max(0, (t - 0.38) / 0.62), s = part * part * (3 - 2 * part), loose = 1 - s
    const x = lane * 3.5 * s + (noise(i) - 0.5) * (0.6 + 4.4 * loose * loose)
    const y = 11 - t * 10.4 + (noise(i + 400) - 0.5) * 2 * loose, z = -7 * loose + sin(t * 9 + lane) * loose + (noise(i + 800) - 0.5) * loose * 2.6
    out.push({ at: [x, Math.max(0.1, y), z + s * 1.5], size: [1.2 - 0.35 * loose, 0.05, 0.8 - 0.2 * loose], turn: [noise(i) * 6 * loose, (noise(i + 50) - 0.5) * 3 * loose, 0], colour: s > 0.35 ? pick([['#8df5d0', '#49d3a8'], ['#ffffff', '#d9fff2'], ['#ffe08a', '#ffc861']][lane + 1], i) : pick(['#ffffff', '#c7f7ea', '#8fd8d0'], i), drift: 0.12 * loose })
  }
  for (const l of [-1, 0, 1]) for (const j of range(20)) out.push({ at: [l * 3.5, 0.1 + j * 0.1, 1.5], size: [1.7, 0.07, 1.15], turn: [(noise(j + l * 20) - 0.5) * 0.2, 0, 0], colour: ['#49d3a8', '#ffffff', '#ffc861'][l + 1] })
  return out
}

/** The passport bot: gate after gate, all open. */
export function gates(): Shape {
  const out: Shape = []
  for (const g of range(11)) {
    const z = 5 - g * 2.1, n = 25
    for (const i of range(n)) {
      const a = (i / (n - 1)) * PI
      out.push({ at: [cos(a) * 3.5, 3.4 + sin(a) * 3.5, z], size: [0.75, 0.47, 0.8], turn: [0, 0, a], colour: pick(['#e6ecff', '#b9c6f2', '#ffffff'], i + g * 27) })
    }
    for (const s of [-1, 1]) for (const j of range(8)) out.push({ at: [s * 3.5, 0.2 + j * 0.44, z], size: [0.75, 0.4, 0.8], colour: pick(['#8fa2e0', '#b9c6f2'], j + g * 9 + s) })
    out.push({ at: [0, 0.04, z], size: [6, 0.08, 0.5], colour: '#dfe7ff', glow: 0.12 })
  }
  return out
}
/** The post bot: pages turning on a carousel, a run at a time. */
export function carousel(): Shape {
  const out: Shape = []
  for (const j of range(7)) for (const i of range(22)) {
    const a = (i / 22) * TAU + j * 0.143, r = 4.6
    const at: [number, number, number] = [cos(a) * r, 1 + j * 1.32, sin(a) * r], turn: [number, number, number] = [PI / 2 - a + 0.42, 0, 0], done = j < 3 || (j === 3 && i < 9)
    out.push({ at, size: [1.1, 1.08, 0.07], turn, colour: done ? pick(['#ffffff', '#ffd9f0', '#e4d6ff'], i + j * 23) : '#8d6bd8', glow: done ? 0.05 : 0, drift: 0.06 })
    for (const l of range(3)) out.push({ at: [at[0] * 1.02, at[1] + 0.26 - l * 0.22, at[2] * 1.02], size: [0.72 - l * 0.16, 0.08, 0.07], turn, colour: done ? '#6a3fc0' : '#b79cf0', drift: 0.06 })
  }
  return out
}
/** The signal bot: a skyline of candles. */
export function candles(): Shape {
  const out: Shape = []
  let level = 3
  for (const i of range(34)) {
    const x = (i - 16.5) * 0.52, move = (noise(i + 17) - 0.42) * 2.1, from = level
    level = Math.min(9, Math.max(1.6, level + move))
    for (const d of range(4)) {
      const off = d * 0.9, k = 1 - d * 0.16, lo = Math.min(from, level) * k, hi = Math.max(from, level) * k + 0.3, rise = move > 0
      out.push({ at: [x + off * 0.25, (lo + hi) / 2, -off * 1.6], size: [0.43, hi - lo, 0.43], colour: rise ? ['#c8fff0', '#66e0c6', '#2fa79a', '#1f6f77'][d] : ['#ffc2d8', '#f0719f', '#b0457f', '#6d3368'][d], glow: d ? 0 : 0.12 })
      out.push({ at: [x + off * 0.25, (lo + hi) / 2, -off * 1.6], size: [0.06, hi - lo + 1.2, 0.06], colour: '#dfe4ff' })
      out.push({ at: [x + off * 0.25, lo / 2 - 0.3, -off * 1.6], size: [0.02, Math.max(0.05, lo - 0.6), 0.02], colour: '#6f7ab8' })
    }
  }
  return out
}

/** One tower for each project, in the order of the data. */
export const towerAt = (i: number, n: number): [number, number, number] => { const a = PI * (1.1 - (i / (n - 1)) * 1.2); return [cos(a) * 7.2, 0, -sin(a) * 4.4 + 2] }
export function towers(n: number): Shape {
  const out: Shape = [], tints = [['#8fe3f0', '#4fb3d9'], ['#ffd9a6', '#ffbf7a'], ['#5870e4', '#8ea0ff'], ['#8df5d0', '#49d3a8'], ['#e6ecff', '#b9c6f2'], ['#e4d6ff', '#b18cf2'], ['#ffc2d8', '#f0719f']]
  for (const i of range(n)) {
    const [x, , z] = towerAt(i, n), tall = 20 + floor(noise(i + 4) * 12)
    for (const j of range(tall)) {
      const w = 1.05 * (1 - (j / tall) * 0.35), a = j * 0.09 * (i % 2 ? 1 : -1)
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) out.push({ at: [x + (cos(a) * sx - sin(a) * sz) * w * 0.52, 0.2 + j * 0.24, z + (sin(a) * sx + cos(a) * sz) * w * 0.52], size: [w * 0.9, 0.17, w * 0.9], turn: [-a, 0, 0], colour: pick(tints[i % 7], j), group: i + 1 })
    }
  }
  return out
}

/** The studio: a tower that never stops turning. */
export function spire(): Shape {
  const out: Shape = []
  for (const j of range(66)) {
    const k = j / 65, a = k * k * 4.4, w = 2.5 * (1 - 0.62 * k) * (1 + 0.1 * sin(k * 9)), y = 0.2 + j * 0.215
    for (const s of range(8)) {
      const b = a + (s / 8) * TAU, side = 2 * w * Math.tan(PI / 8)
      out.push({ at: [cos(b) * w, y, sin(b) * w], size: [side * 0.94, 0.13, 0.85 * (1 - k * 0.5)], turn: [PI / 2 - b, 0, 0], colour: pick(['#ffffff', '#ffd6e6', '#f3b4d8', '#c7a4f0'], s + j * 9), glow: j % 11 === 10 ? 0.35 : 0 })
    }
  }
  return out
}

/** Night: the blocks let go and rise as lanterns. */
export function lanterns(): Shape {
  return range(300).map((i) => {
    // Leaves room in the middle and in front, where the words are.
    const side = i % 2 ? 1 : -1, x = side * (3.4 + Math.pow(noise(i + 300), 1.3) * 22), z = 3 - Math.pow(noise(i + 600), 0.8) * 34, a = i, y = 0.5 + Math.pow(noise(i + 40), 1.5) * 14, s = 0.2 + noise(i) * 0.24
    return { at: [x, y, z], size: [s, s * 1.45, s], turn: [a, 0, 0], colour: pick(['#ffd9a6', '#ffbf7a', '#ffe9cf', '#ffc2d8'], i), glow: 0.9 + noise(i + 8) * 0.8, drift: 0.45 }
  })
}

/**
 * Packs the shapes into one texture, four rows each: place and glow, turn, size and drift, colour and group.
 * Blocks a shape does not need become dust in the air around it.
 */
export function pack(shapes: Shape[]) {
  const count = Math.max(...shapes.map((s) => s.length)), data = new Float32Array(count * shapes.length * 16)
  const q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color()
  shapes.forEach((shape, row) => {
    const span = Math.max(...shape.map((b) => hypot(b.at[0], b.at[2])))
    for (let i = 0; i < count; i++) {
      // Spread a small shape's blocks over the whole set, so every part of the last shape helps to build the next.
      const spare = count - shape.length, k = floor((i * shape.length) / count), first = i === Math.ceil((k * count) / shape.length)
      let b: Block
      if (first || !spare) b = shape[k]
      else {
        const a = noise(i + row * 7) * TAU, r = span * (0.7 + 1.7 * noise(i * 1.7 + row)), s = 0.02 + 0.045 * Math.pow(noise(i + 77), 3)
        b = { at: [cos(a) * r, 0.2 + noise(i * 2.3 + row) * 11, sin(a) * r], size: [s, s, s], turn: [i, i * 2, 0], colour: '#cfd6ff', glow: 0.25, drift: 0.5 }
      }
      const [ty, tx, tz] = b.turn ?? [0, 0, 0]
      q.setFromEuler(e.set(tx, ty, tz, 'YXZ'))
      c.set(b.colour)
      const at = (part: number) => ((row * 4 + part) * count + i) * 4
      data.set([...b.at, b.glow ?? 0], at(0))
      data.set([q.x, q.y, q.z, q.w], at(1))
      data.set([...b.size, b.drift ?? 0], at(2))
      data.set([c.r, c.g, c.b, b.group ?? 0], at(3))
    }
  })
  const texture = new THREE.DataTexture(data, count, shapes.length * 4, THREE.RGBAFormat, THREE.FloatType)
  texture.needsUpdate = true
  return { texture, count }
}
