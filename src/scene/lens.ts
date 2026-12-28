import * as THREE from 'three'

/** The film curve and the step to screen colour. Phones apply it in each material, so they need no extra passes. */
export const film = /* glsl */ `
vec3 film(vec3 x) { return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
vec3 onScreen(vec3 c) { return pow(film(c * .8), vec3(1. / 2.2)); }`

const vertexShader = 'varying vec2 uv_; void main() { uv_ = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }'
const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) =>
  new THREE.ShaderMaterial({ vertexShader, fragmentShader: 'varying vec2 uv_;\n' + fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending })

const LEVELS = 5

/** Turns the raw picture into the final one: glow, shafts of light, film tone, and quiet areas behind the words. */
export function createLens(samples: number) {
  const camera = new THREE.Camera(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), scene = new THREE.Scene().add(quad)
  quad.frustumCulled = false
  const target = (o: THREE.RenderTargetOptions = {}) => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, ...o })
  const raw = target({ depthBuffer: true, samples })
  const down = Array.from({ length: LEVELS }, () => target()), up = Array.from({ length: LEVELS - 1 }, () => target()), shafts = target()

  const shrink = pass(`uniform sampler2D map; uniform vec2 px; uniform float cut;
    void main() {
      vec3 c = (texture2D(map, uv_ + px * vec2(-1., -1.)).rgb + texture2D(map, uv_ + px * vec2(1., -1.)).rgb + texture2D(map, uv_ + px * vec2(-1., 1.)).rgb + texture2D(map, uv_ + px).rgb) * .25;
      if (cut > 0.) { c = min(c, vec3(5.)); float l = max(c.r, max(c.g, c.b)); c *= smoothstep(cut, cut + .9, l); }
      gl_FragColor = vec4(c, 1.);
    }`, { map: { value: null }, px: { value: new THREE.Vector2() }, cut: { value: 0 } })
  const grow = pass(`uniform sampler2D map, base; uniform vec2 px;
    void main() {
      vec3 c = texture2D(map, uv_).rgb * 2.;
      c += texture2D(map, uv_ + vec2(px.x, 0.)).rgb + texture2D(map, uv_ - vec2(px.x, 0.)).rgb + texture2D(map, uv_ + vec2(0., px.y)).rgb + texture2D(map, uv_ - vec2(0., px.y)).rgb;
      gl_FragColor = vec4(c / 6. * .85 + texture2D(base, uv_).rgb, 1.);
    }`, { map: { value: null }, base: { value: null }, px: { value: new THREE.Vector2() } })
  const shaft = pass(`uniform sampler2D map; uniform vec2 sun; uniform float aspect, frame;
    void main() {
      vec2 way = sun - uv_;
      float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
      vec3 c = vec3(0.); float w = 1., total = 0.;
      for (int i = 0; i < 26; i++) {
        c += texture2D(map, uv_ + way * (float(i) + jitter * .8) / 26. * .94).rgb * w; total += w; w *= .965;
      }
      float reach = length(way * vec2(aspect, 1.));
      gl_FragColor = vec4(c / total * exp(-reach * 2.4), 1.);
    }`, { map: { value: null }, sun: { value: new THREE.Vector2() }, aspect: { value: 1 }, frame: { value: 0 } })
  const finish = pass(`uniform sampler2D map, bloom, shafts; uniform vec2 size; uniform float beams, time; uniform vec4 words[2]; uniform vec2 quiet; uniform vec3 shade;
    float cover(vec4 r, float k) {
      if (k <= 0.) return 0.;
      vec2 p = uv_ * size, d = max(abs(p - r.xy) - r.zw, 0.) / vec2(min(size.x * .24, 380.), min(size.y * .3, 300.));
      return k * exp(-dot(d, d) * 3.);
    }
    vec3 beam() {
      vec2 px = 4. / size;
      return (texture2D(shafts, uv_ + px * vec2(1., .4)).rgb + texture2D(shafts, uv_ + px * vec2(-1., -.4)).rgb + texture2D(shafts, uv_ + px * vec2(-.4, 1.)).rgb + texture2D(shafts, uv_ + px * vec2(.4, -1.)).rgb) * .25;
    }
    ${film}
    void main() {
      vec3 c = texture2D(map, uv_).rgb;
      c += texture2D(bloom, uv_).rgb * .085 + beam() * beams;
      float q = max(cover(words[0], quiet.x), cover(words[1], quiet.y));
      // Behind words, bright areas are pressed down more than dark ones, and keep their colour.
      float level = max(c.r, max(c.g, c.b)), room = exp(mix(4., -1.55, q));
      c = mix(c * room / (room + level), shade, q * .3);
      vec2 e = uv_ - .5;
      c *= 1. - dot(e, e) * .55;
      c = onScreen(c);
      c += (fract(sin(dot(gl_FragCoord.xy + time, vec2(12.9898, 78.233))) * 43758.5453) - .5) * .022;
      gl_FragColor = vec4(c, 1.);
    }`, {
    map: { value: raw.texture }, bloom: { value: up[0].texture }, shafts: { value: shafts.texture }, size: { value: new THREE.Vector2() }, beams: { value: 1.4 }, time: { value: 0 },
    words: { value: [new THREE.Vector4(), new THREE.Vector4()] }, quiet: { value: new THREE.Vector2() }, shade: { value: new THREE.Color() },
  })

  return {
    raw, uniforms: finish.uniforms, sun: shaft.uniforms.sun.value as THREE.Vector2,
    resize(w: number, h: number, ratio: number) {
      raw.setSize(Math.round(w * ratio), Math.round(h * ratio))
      let x = raw.width, y = raw.height
      down.forEach((t, i) => { x = Math.max(2, x >> 1); y = Math.max(2, y >> 1); t.setSize(x, y); up[i]?.setSize(x, y); if (i === 1) shafts.setSize(x, y) })
      finish.uniforms.size.value.set(w, h)
      shaft.uniforms.aspect.value = w / h
    },
    render(renderer: THREE.WebGLRenderer) {
      const run = (m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(scene, camera) }
      down.forEach((t, i) => {
        const from = i ? down[i - 1] : raw
        shrink.uniforms.map.value = from.texture
        shrink.uniforms.px.value.set(1 / from.width, 1 / from.height)
        shrink.uniforms.cut.value = i ? 0 : 0.95
        run(shrink, t)
      })
      for (let i = LEVELS - 2; i >= 0; i--) {
        const from = i === LEVELS - 2 ? down[LEVELS - 1] : up[i + 1]
        grow.uniforms.map.value = from.texture
        grow.uniforms.base.value = down[i].texture
        grow.uniforms.px.value.set(1 / from.width, 1 / from.height)
        run(grow, up[i])
      }
      shaft.uniforms.map.value = down[1].texture
      run(shaft, shafts)
      run(finish, null)
    },
    dispose() {
      for (const t of [raw, shafts, ...down, ...up]) t.dispose()
      for (const m of [shrink, grow, shaft, finish]) m.dispose()
      quad.geometry.dispose()
    },
  }
}
