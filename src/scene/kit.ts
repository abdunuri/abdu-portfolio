import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export const colour = {
  chalk: '#fff8f2',
  cobalt: '#2a3fd6',
  coral: '#f4523f',
  marigold: '#ffb81f',
  leaf: '#1f9068',
  plum: '#7a2f8f',
  crust: '#d98236',
  night: '#1b1d4d',
}

export type Model = {
  group: THREE.Group
  /** p runs 0 to 1 while the model plays, and is 0 at rest. Both ends look the same. */
  update: (p: number, time: number) => void
  /** Where the light sits, in the model's own space. */
  light: (p: number, time: number, out: THREE.Vector3) => void
  seconds: number
}

/** Shared by every surface: how far the camera stands, and how much depth counts as one unit. */
export const depthRange = { value: new THREE.Vector2(30, 20) }

/**
 * Surfaces are not shaded here. They write what the pen needs (colour, facing, depth, how lit they are)
 * and ink.ts draws the lines from that. The ground only writes the shadows that fall on it.
 */
export function surface(c: string, ground = false) {
  const m = new THREE.MeshLambertMaterial({ color: c })
  m.customProgramCacheKey = () => (ground ? 'ground' : 'surface')
  m.onBeforeCompile = (shader) => {
    shader.uniforms.depthRange = depthRange
    if (ground) {
      shader.vertexShader = 'varying vec2 vGround;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = position.xy;')
    }
    shader.fragmentShader =
      'layout(location = 1) out highp vec4 gInfo;\nuniform vec2 depthRange;\n' + (ground ? 'varying vec2 vGround;\n' : '') +
      shader.fragmentShader
        .replace('#include <opaque_fragment>', `
          float lit = dot(reflectedLight.directDiffuse, vec3(1.)) / max(dot(diffuseColor.rgb, vec3(1.)), .001);
          ${ground
            ? 'if (length(vGround * vec2(.8, 1.)) > 9.) discard;\nlit = mix(1., min(1., lit * 5.), 1. - smoothstep(5., 8.5, length(vGround * vec2(.8, 1.))));\ngl_FragColor = vec4(0., 0., 0., .25);\ngInfo = vec4(0., 0., 0., lit);'
            : 'gl_FragColor = vec4(sqrt(diffuseColor.rgb), 1.);\ngInfo = vec4(normal.xy, (vViewPosition.z - depthRange.x) / depthRange.y, lit);'}`)
        .replace('#include <tonemapping_fragment>', '')
        .replace('#include <colorspace_fragment>', '')
  }
  return m
}

const materials = new Map<string, THREE.MeshLambertMaterial>()
export const paint = (c: string) => {
  let m = materials.get(c)
  if (!m) materials.set(c, (m = surface(c)))
  return m
}

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const ease = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t) }
/** Part of p between start and start+length, as 0 to 1. */
export const part = (p: number, start: number, length: number) => clamp((p - start) / length)
export const hump = (x: number) => Math.sin(Math.PI * clamp(x))

export function solid(geometry: THREE.BufferGeometry, material: THREE.Material | string, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, typeof material === 'string' ? paint(material) : material)
  mesh.position.set(x, y, z)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

/** A box standing on y. */
export const box = (w: number, h: number, d: number, m: THREE.Material | string, x = 0, y = 0, z = 0, r = 0.06) =>
  solid(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), m, x, y + h / 2, z)

/** Repeatable noise, 0 to 1. */
export const noise = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s) }
