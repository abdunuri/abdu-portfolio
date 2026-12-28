import * as THREE from 'three'
import { film } from './lens'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

/** Reads a block out of the texture for the shape before and the shape after, and flies it from one to the other. */
const head = /* glsl */ `
uniform sampler2D parts;
uniform float mixing, time, moving;
uniform vec2 shape;
uniform vec3 fromAt, toAt, touch;
uniform vec4 pulse;
uniform float lift[8];
attribute float id;
varying float vGlow;
varying vec3 vTint;
vec4 row(float s, float k) { return texelFetch(parts, ivec2(int(id), int(s * 4. + k)), 0); }
float rand(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
vec3 spin(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
vec3 bPlace; vec4 bTurn; vec3 bSize; float bGlow; vec3 bTint;
void block() {
  vec4 a0 = row(shape.x, 0.), a1 = row(shape.x, 1.), a2 = row(shape.x, 2.), a3 = row(shape.x, 3.);
  vec4 b0 = row(shape.y, 0.), b1 = row(shape.y, 1.), b2 = row(shape.y, 2.), b3 = row(shape.y, 3.);
  float r = rand(id), wait = r * .22 + .26 * fract(id * .0127);
  float t = smoothstep(wait, wait + .52, mixing);
  float air = sin(3.14159 * t);
  vec3 a = a0.xyz + fromAt, b = b0.xyz + toAt;
  bPlace = mix(a, b, t);
  // The stream winds around the light on its way.
  vec2 way = normalize((toAt - fromAt).xz + vec2(.0001));
  float turn = id * .021 + t * 5. + r * 1.2, wide = 1.6 + 3.2 * rand(id + 7.);
  bPlace += air * (vec3(-way.y, 0., way.x) * cos(turn) * wide + vec3(0., 3.4 + sin(turn) * wide, 0.));
  if (dot(a1, b1) < 0.) b1 = -b1;
  vec4 whirl = vec4(normalize(vec3(rand(id + 1.), rand(id + 2.), rand(id + 3.)) - .5) * sin(air * 2.2), cos(air * 2.2));
  vec4 q = normalize(mix(a1, b1, t));
  bTurn = vec4(q.w * whirl.xyz + whirl.w * q.xyz + cross(q.xyz, whirl.xyz), q.w * whirl.w - dot(q.xyz, whirl.xyz));
  bSize = mix(a2.xyz, b2.xyz, t);
  bSize = mix(bSize, vec3(clamp(pow(bSize.x * bSize.y * bSize.z, .333), .06, .42)), air * .75);
  bGlow = mix(a0.w, b0.w, t) + air * .35;
  bTint = mix(a3.rgb, b3.rgb, t);
  bPlace.y += moving * mix(a2.w, b2.w, t) * sin(time * .9 + r * 40.);
  float g = max(a3.w * (1. - t), b3.w * t);
  if (g > .5) {
    float up = lift[int(g + .5)];
    bGlow += max(0., up) * .55;
    bTint *= 1. + min(0., up) * .72;
    bPlace.y *= 1. + up * .22;
  }
  // A hand near the blocks pushes them apart. A click sends a ring of light through them.
  vec3 away = bPlace - touch;
  float near = exp(-dot(away, away) * .42);
  bPlace += normalize(away + .001) * near * .55;
  bGlow += near * .5;
  float ring = distance(bPlace, pulse.xyz) - pulse.w;
  float wave = exp(-ring * ring * .55) * smoothstep(26., 4., pulse.w) * step(.001, pulse.w);
  bPlace.y += wave * .55;
  bGlow += wave * 1.3;
  vGlow = bGlow;
  vTint = bTint;
}
`

const place = /* glsl */ `
float bEdge = min(.07, .32 * min(bSize.x, min(bSize.y, bSize.z)));
vec3 transformed = bPlace + spin(bTurn, sign(position) * max(vec3(0.), bSize * .5 - bEdge) + normal * bEdge);`

/** Phones are slow at reading textures here, so they get the two shapes as plain vertex data instead. */
const PARTS = ['a0', 'a1', 'a2', 'a3', 'b0', 'b1', 'b2', 'b3']
const headLite = PARTS.reduce((code, p) => code.replace(`${p} = row(shape.${p[0] === 'a' ? 'x' : 'y'}, ${p[1]}.)`, `${p} = ${p}In`), head)
  .replace('attribute float id;', `attribute float id;\n${PARTS.map((p) => `attribute vec4 ${p}In;`).join('\n')}`)
  .replace(/uniform sampler2D parts;|vec4 row\(.*\n/g, '')

/** Phones: plain boxes, lit once per corner, in one pass. */
const lightVertex = headLite + /* glsl */ `
uniform vec3 keyWay, keyLight, lampAt, lampLight, skyLight, waterLight, haze, lamp, air;
varying vec3 vColour;
void main() {
  block();
  vec3 at = bPlace + spin(bTurn, position * bSize), n = spin(bTurn, normal), toLamp = lampAt - at, eye = cameraPosition - at;
  float far = length(toLamp), away_ = length(eye);
  vec3 light = mix(waterLight, skyLight, n.y * .5 + .5) * .85 + keyLight * max(dot(n, keyWay), 0.) + lampLight * max(dot(n, toLamp) / far, 0.) / pow(max(far, .1), 1.7);
  float rim = pow(1. - abs(dot(eye / away_, n)), 3.);
  // Corners near the water sit in a little shade, which stands in for real shadows.
  vec3 c = bTint * light * .3183 * (.72 + .28 * smoothstep(0., 5., at.y)) + bTint * lamp * bGlow + haze * rim * .45;
  float fogged = away_ * .0085;
  vColour = mix(air, c, exp(-fogged * fogged));
  gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.);
}`

export function createBlocks(texture: THREE.Texture, count: number, lite: boolean, small: boolean) {
  const uniforms = {
    parts: { value: texture }, mixing: { value: 0 }, time: { value: 0 }, moving: { value: 1 }, shape: { value: new THREE.Vector2(0, 0) },
    fromAt: { value: new THREE.Vector3() }, toAt: { value: new THREE.Vector3() }, touch: { value: new THREE.Vector3(0, -99, 0) },
    pulse: { value: new THREE.Vector4(0, 0, 0, 0) }, lift: { value: new Array<number>(8).fill(0) },
    haze: { value: new THREE.Color() }, lamp: { value: new THREE.Color() },
    keyWay: { value: new THREE.Vector3(0, 1, 0) }, keyLight: { value: new THREE.Color() }, lampAt: { value: new THREE.Vector3() }, lampLight: { value: new THREE.Color() },
    skyLight: { value: new THREE.Color() }, waterLight: { value: new THREE.Color() }, air: { value: new THREE.Color() },
  }
  const geometry = new THREE.InstancedBufferGeometry()
  const box = lite ? new THREE.BoxGeometry(1, 1, 1) : new RoundedBoxGeometry(1, 1, 1, small ? 1 : 2, 0.2)
  geometry.index = box.index
  geometry.setAttribute('position', box.attributes.position)
  geometry.setAttribute('normal', box.attributes.normal)
  geometry.setAttribute('id', new THREE.InstancedBufferAttribute(Float32Array.from({ length: count }, (_, i) => i), 1))
  geometry.instanceCount = count

  if (lite) {
    const material = new THREE.ShaderMaterial({ uniforms, vertexShader: lightVertex, fragmentShader: `varying vec3 vColour;\n${film}\nvoid main() { gl_FragColor = vec4(onScreen(vColour), 1.); }` })
    const mesh = new THREE.Mesh(geometry, material)
    mesh.frustumCulled = false
    const data = (texture.image as { data: Float32Array }).data, rows = Array.from({ length: data.length / count / 4 }, (_, r) => new THREE.InstancedBufferAttribute(data.subarray(r * count * 4, (r + 1) * count * 4), 4))
    // Hand every shape to the graphics chip at the start, not halfway through a scroll.
    rows.forEach((row, r) => geometry.setAttribute(`row${r}`, row))
    let from = -1, to = -1
    const show = () => {
      const { x, y } = uniforms.shape.value
      if (x === from && y === to) return
      from = x
      to = y
      for (let k = 0; k < 4; k++) { geometry.setAttribute(`a${k}In`, rows[x * 4 + k]); geometry.setAttribute(`b${k}In`, rows[y * 4 + k]) }
    }
    show()
    return { mesh, uniforms, show, dispose: () => { geometry.dispose(); material.dispose(); texture.dispose() } }
  }

  const material = new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0 })
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = head + s.vertexShader
      .replace('#include <beginnormal_vertex>', 'block();\nvec3 objectNormal = spin(bTurn, normal);')
      .replace('#include <begin_vertex>', place)
    s.fragmentShader = 'uniform vec3 haze, lamp;\nvarying float vGlow;\nvarying vec3 vTint;\n' + s.fragmentShader
      .replace('#include <color_fragment>', 'diffuseColor.rgb = vTint;')
      .replace('#include <emissivemap_fragment>', `
        float rim = pow(1. - abs(dot(normalize(vViewPosition), normal)), 3.);
        totalEmissiveRadiance += vTint * lamp * vGlow + haze * rim * .75;`)
  }
  const shadow = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })
  shadow.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = head + s.vertexShader.replace('#include <begin_vertex>', 'block();\n' + place)
  }
  const mesh = new THREE.Mesh(geometry, material)
  mesh.customDepthMaterial = shadow
  mesh.castShadow = mesh.receiveShadow = true
  mesh.frustumCulled = false
  return { mesh, uniforms, show: () => {}, dispose: () => { geometry.dispose(); material.dispose(); shadow.dispose(); texture.dispose() } }
}
