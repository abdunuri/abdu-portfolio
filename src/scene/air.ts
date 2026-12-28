import * as THREE from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { film } from './lens'
import { noise } from './shapes'

/** Smooth random texture that tiles, one value per channel. */
function grain() {
  const n = 128, grid = 16, data = new Uint8Array(n * n * 4)
  const value = Array.from({ length: grid * grid * 4 }, (_, i) => noise(i * 0.71 + 4))
  const fade = (t: number) => t * t * (3 - 2 * t)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 4; c++) {
    const gx = (x / n) * grid, gy = (y / n) * grid, ix = Math.floor(gx), iy = Math.floor(gy), fx = fade(gx - ix), fy = fade(gy - iy)
    const at = (i: number, j: number) => value[((j % grid) * grid + (i % grid)) * 4 + c]
    const top = at(ix, iy) * (1 - fx) + at(ix + 1, iy) * fx, low = at(ix, iy + 1) * (1 - fx) + at(ix + 1, iy + 1) * fx
    data[(y * n + x) * 4 + c] = 255 * (top * (1 - fy) + low * fy)
  }
  const t = new THREE.DataTexture(data, n, n)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.minFilter = t.magFilter = THREE.LinearFilter
  t.needsUpdate = true
  return t
}

/** With lite on, every surface writes finished screen colours, and does less to get there. */
export function createAir(mirror: number, lite: boolean) {
  const out = lite ? film : 'vec3 onScreen(vec3 c) { return c; }'
  const noises = grain()
  const shared = {
    low: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, high: { value: new THREE.Color() }, lamp: { value: new THREE.Color() },
    sun: { value: new THREE.Vector3(0, 0, -1) }, stars: { value: 0 }, time: { value: 0 }, noises: { value: noises },
  }

  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: shared,
    vertexShader: 'varying vec3 ray; void main() { ray = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */ `
      uniform vec3 low, mid, high, lamp, sun; uniform float stars, time; uniform sampler2D noises; varying vec3 ray;
      ${out}
      void main() {
        vec3 d = normalize(ray);
        float h = max(d.y, 0.);
        vec3 c = mix(low, mid, smoothstep(0., .24, h));
        c = mix(c, high, smoothstep(.12, .72, h));
        float toSun = max(dot(d, sun), 0.);
        c += lamp * (pow(toSun, 6.) * .13 + pow(toSun, 60.) * .3);
        // Long bands of cloud, lit from the side of the light.
        vec2 p = d.xz / (d.y + .16);
        float band = texture2D(noises, vec2(p.x * .045 + time * .0012, p.y * .16)).r * .6 + texture2D(noises, vec2(p.x * .14 - time * .002, p.y * .5)).g * .4;
        float cloud = smoothstep(.52, .86, band) * smoothstep(.015, .12, h) * smoothstep(.75, .25, h);
        c = mix(c, mix(low, lamp, .25) * 1.08, cloud * (.4 + .3 * toSun) * (1. - stars * .55));
        if (stars > .01) {
        vec2 s = vec2(atan(d.x, d.z) * 38., asin(clamp(d.y, -1., 1.)) * 38.), cell = floor(s);
        vec4 n = fract(sin(vec4(dot(cell, vec2(12.9, 78.2)), dot(cell, vec2(39.3, 11.1)), dot(cell, vec2(73.1, 52.2)), dot(cell, vec2(26.6, 91.7)))) * 43758.5);
        float star = smoothstep(.11 * n.z + .02, 0., length(fract(s) - .2 - .6 * n.xy)) * step(.55, n.w);
        c += star * stars * smoothstep(.03, .3, h) * (.7 + .5 * sin(time * (1. + n.x * 2.) + n.y * 30.)) * vec3(.9, .95, 1.) * 1.6;
        }
        gl_FragColor = vec4(onScreen(c), 1.);
      }`,
  }))
  // Phones draw the sky last, only where nothing covers it.
  sky.renderOrder = lite ? 3 : -2

  /* Flat-topped mountains, like the ambas of the highlands, fading into the haze. */
  const range = new THREE.Group()
  ;[150, 205, 270].forEach((radius, layer) => {
    const n = lite ? 300 : 840, at: number[] = [], tall: number[] = [], index: number[] = []
    const ridge = (k: number) => {
      const wave = (f: number, o: number) => { const x = k * f, i = Math.floor(x), t = x - i, s = t * t * (3 - 2 * t); return noise((i % f) + o) * (1 - s) + noise(((i + 1) % f) + o) * s }
      const table = Math.min(1, Math.max(0, (wave(15 + layer * 4, layer * 50) - 0.45) * 13))
      return (4 + layer * 5 + wave(9, layer * 90) * (9 + layer * 5) + table * (12 + layer * 8) * (0.6 + 0.5 * wave(15, 30 + layer)) + wave(70, 700 + layer) * 2.4 + wave(210, 500 + layer) * 1.3) * 0.9
    }
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2, h = ridge(i / n)
      for (const y of [-2, h]) { at.push(Math.cos(a) * radius, y, Math.sin(a) * radius); tall.push(y < 0 ? 0 : h) }
      if (i < n) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
    g.setIndex(index)
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: { ...shared, layer: { value: layer } },
      vertexShader: 'varying vec3 at; varying vec3 ray; void main() { at = position; vec4 w = modelMatrix * vec4(position, 1.); ray = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: /* glsl */ `
        uniform vec3 low, mid, high, lamp, sun; uniform float layer; uniform sampler2D noises; varying vec3 at, ray;
        ${out}
        void main() {
          // Gullies and ledges on the rock, and mist lying along its foot.
          float a = atan(at.z, at.x);
          float gully = texture2D(noises, vec2(a * 2.6 + at.y * .008, at.y * .012)).r, ledge = texture2D(noises, vec2(a * .3, at.y * .09)).g;
          vec3 rock = mix(high, mid, .16 + layer * .2 + (gully - .5) * .16 + (ledge - .5) * .1);
          float mist = 1. - smoothstep(-1., 13. + layer * 8., at.y + (texture2D(noises, vec2(a * .16, .3)).b - .5) * 7.);
          vec3 c = mix(rock, low, clamp(mist * .92 + layer * .14, 0., 1.));
          c += lamp * pow(max(dot(normalize(ray), sun), 0.), 10.) * .14;
          gl_FragColor = vec4(onScreen(c), 1.);
        }`,
    }))
    m.renderOrder = lite ? 2 : -1
    m.frustumCulled = false
    range.add(m)
  })

  const water = new Reflector(new THREE.PlaneGeometry(700, 700), {
    textureWidth: 512, textureHeight: 512, multisample: 0, clipBias: 0.002,
    shader: {
      name: 'water',
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, mirrored: { value: 1 }, ...shared },
      vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 at; void main() { vUv = textureMatrix * vec4(position, 1.); vec4 w = modelMatrix * vec4(position, 1.); at = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: /* glsl */ `
        uniform sampler2D tDiffuse, noises; uniform vec3 low, mid, high, lamp, sun; uniform float time; varying vec4 vUv; varying vec3 at;
        uniform float mirrored;
        ${out}
        void main() {
          vec3 v = at - cameraPosition;
          float far = length(v);
${lite ? `
          vec2 n = texture2D(noises, at.xz * .05 + vec2(time * .008, time * .012)).rg + texture2D(noises, at.xz * .19 - time * .013).ba - 1.;
          vec2 uv = vUv.xy / vUv.w + n * vec2(.026, .06) / (1. + far * .018);
          vec3 mirror = mirrored > .5 ? texture2D(tDiffuse, uv).rgb : onScreen(mix(low, mid, .45 + n.x * .4));` : `
          vec2 p = at.xz;
          vec2 n = texture2D(noises, p * .035 + vec2(time * .006, time * .01)).rg + texture2D(noises, p * .11 - vec2(time * .014, time * .004)).ba - 1.;
          n += (texture2D(noises, p * .42 + time * .02).rg - .5) * .45;
          float calm = 1. / (1. + far * .018);
          vec2 uv = vUv.xy / vUv.w + n * vec2(.022, .055) * calm;
          vec3 mirror = texture2D(tDiffuse, uv).rgb * .6 + texture2D(tDiffuse, uv + vec2(0., .012)).rgb * .4;`}
          float grazing = pow(1. - clamp(-v.y / far, 0., 1.), 2.5);
          vec3 deep = mix(high, mid, .28) * .55;
          vec3 c = mix(onScreen(deep), mirror, .3 + .62 * grazing);
          c = mix(c, onScreen(low), smoothstep(45., 210., far));
          gl_FragColor = vec4(c, 1.);
        }`,
    },
  })
  water.rotation.x = -Math.PI / 2
  if (lite) {
    water.renderOrder = 1
    water.getRenderTarget().texture.type = THREE.UnsignedByteType
  }
  // The mirror is a second drawing of the whole scene. It may be refreshed less often, or not at all.
  const reflect = water.onBeforeRender
  let turn = 0
  const mirrorEvery = { value: lite ? 2 : 1 }
  water.onBeforeRender = (...args) => { if (mirrorEvery.value && turn++ % mirrorEvery.value === 0) reflect.apply(water, args) }
  const group = new THREE.Group().add(sky, range, water)
  return {
    group, mirrorEvery,
    uniforms: shared,
    waterUniforms: (water.material as THREE.ShaderMaterial).uniforms,
    resize: (w: number, h: number) => water.getRenderTarget().setSize(Math.round(w * mirror), Math.round(h * mirror)),
    follow: (x: number, z: number) => { sky.position.set(x, 0, z); range.position.set(x * 0.93, 0, z * 0.93); water.position.set(x, 0, z) },
    dispose: () => {
      water.dispose()
      noises.dispose()
      group.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose() } })
    },
  }
}
