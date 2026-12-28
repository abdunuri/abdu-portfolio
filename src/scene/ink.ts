import * as THREE from 'three'

export const MAX_SLOTS = 5
export const MAX_POOLS = 9

const vertexShader = 'void main() { gl_Position = vec4(position.xy, 0., 1.); }'

/** Smooth random texture that tiles, one value per channel. */
function noiseTexture() {
  const n = 128, grid = 32, data = new Uint8Array(n * n * 4)
  const value = Array.from({ length: grid * grid * 4 }, (_, i) => { const s = Math.sin(i * 91.17 + 4.1) * 43758.5453; return s - Math.floor(s) })
  const fade = (t: number) => t * t * (3 - 2 * t)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 4; c++) {
    const gx = (x / n) * grid, gy = (y / n) * grid, ix = Math.floor(gx), iy = Math.floor(gy), fx = fade(gx - ix), fy = fade(gy - iy)
    const at = (i: number, j: number) => value[(((j % grid) * grid) + (i % grid)) * 4 + c]
    const top = at(ix, iy) * (1 - fx) + at(ix + 1, iy) * fx, low = at(ix, iy + 1) * (1 - fx) + at(ix + 1, iy + 1) * fx
    data[(y * n + x) * 4 + c] = 255 * (top * (1 - fy) + low * fy)
  }
  const t = new THREE.DataTexture(data, n, n)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.minFilter = t.magFilter = THREE.LinearFilter
  t.needsUpdate = true
  return t
}

/** Where the light has been. It soaks in, then dries from the edges. */
const trailShader = /* glsl */ `
uniform sampler2D was;
uniform vec2 size;
uniform float shift, soak, dry;
uniform vec3 pools[${MAX_POOLS}];
uniform float cells;
void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y / cells - gl_FragCoord.y) * cells;
  vec2 from = p + vec2(0., shift);
  float m = from.y < 0. || from.y > size.y ? 0. : texture2D(was, vec2(from.x / size.x, 1. - from.y / size.y)).r;
  float now = 0.;
  for (int i = 0; i < ${MAX_POOLS}; i++) if (pools[i].z > 0.) now = max(now, 1. - smoothstep(.45, 1.05, distance(p, pools[i].xy) / pools[i].z));
  gl_FragColor = vec4(max(m - dry, min(now, m + soak)), 0., 0., 1.);
}`

/** Everything on the page is drawn here: outlines, hatching, the wash of colour, nightfall and the sun. */
const pageShader = /* glsl */ `
uniform sampler2D colours, info, trail, grain;
uniform vec2 size;
uniform float ratio, top, boil, sunSize;
uniform vec2 sun, dusk;
uniform vec4 slots[${MAX_SLOTS}];
uniform vec3 washes[${MAX_SLOTS}];

const vec3 INK = vec3(.071, .078, .235);
const vec3 PAPER = vec3(.965, .969, 1.);

float strokes(vec2 page, float angle, float gap, float dark) {
  float c = cos(angle), s = sin(angle);
  vec2 q = vec2(c * page.x + s * page.y, -s * page.x + c * page.y);
  float bend = texture2D(grain, q * .0017 + angle).r - .5;
  float y = q.y + bend * 3.6;
  float row = floor(y / gap);
  // Each stroke presses harder or lighter along its length.
  float press = texture2D(grain, vec2(q.x * .0045 + row * .37, row * .173)).g;
  float w = gap * .26 * smoothstep(.02, .85, dark - (press - .5) * .55);
  return w < .08 ? 0. : 1. - smoothstep(w - .1, w + .75, abs(fract(y / gap) - .5) * gap);
}

float solidAt(float a) { return smoothstep(.45, .75, a); }

float outline(vec2 uv, float reach) {
  vec2 o = reach / size;
  vec4 c = texture2D(colours, uv), i = texture2D(info, uv);
  float in0 = solidAt(c.a), e = 0.;
  for (int k = 0; k < 2; k++) {
    vec2 d = k == 0 ? vec2(o.x, 0.) : vec2(0., o.y);
    vec4 ca = texture2D(colours, uv + d), cb = texture2D(colours, uv - d), ia = texture2D(info, uv + d), ib = texture2D(info, uv - d);
    float a = solidAt(ca.a), b = solidAt(cb.a);
    e = max(e, max(abs(a - in0), abs(b - in0)));
    float both = in0 * a * b;
    e = max(e, both * smoothstep(.012, .03, abs(ia.z + ib.z - 2. * i.z)));
    e = max(e, both * smoothstep(.35, .8, distance(ia.xy, ib.xy)));
    e = max(e, both * smoothstep(.12, .3, distance(ca.rgb, cb.rgb)));
  }
  return e;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x / ratio, size.y - gl_FragCoord.y / ratio);
  vec2 page = p + vec2(0., top);
  float late = smoothstep(dusk.x, dusk.y, page.y);
  float night = step(.62, late);

  /* Nightfall, hatched until the page is full */
  float shade = 0.;
  if (late > 0.) {
    shade = late > .985 ? 1. : max(max(strokes(page, .9, 7., late * 2.2 - .1), strokes(page, -.7, 7., late * 2.6 - .9)), max(strokes(page, .15, 6., late * 3. - 1.5), smoothstep(.72, .985, late)));
  }

  /* The wash */
  vec4 soft = texture2D(grain, page * .0021);
  vec4 fine = texture2D(grain, page * .013);
  float reach = texture2D(trail, vec2(p.x, size.y - p.y) / size).r;
  float wetness = reach + (soft.r - .5) * .26 + (fine.g - .5) * .1;
  float wash = smoothstep(.3, .36, wetness) * step(.02, reach);
  float rim = wash * (1. - smoothstep(.34, .46, wetness));
  vec3 tint = mix(vec3(1., .91, .56), vec3(.2, .22, .56), night);
  float slot = 0., edge = 0.;
  bool drawn = false;
  for (int i = 0; i < ${MAX_SLOTS}; i++) {
    vec4 r = slots[i];
    if (r.z <= 0.) continue;
    vec2 d = abs(p - r.xy - r.zw * .5) / (r.zw * .5);
    if (max(d.x, d.y) < 1.) { drawn = true; edge = smoothstep(.84, .98, max(d.x, d.y)); }
    float w = 1. - smoothstep(1., 1.5, length(max(d, .7) - .7) + .7);
    tint = mix(tint, washes[i], w);
    slot = max(slot, w);
  }
  tint *= 1. - rim * .16 - (soft.b - .5) * .07 - (fine.r - .5) * .05;

  /* The drawing */
  float ink = 0.;
  if (drawn) {
    vec2 uv = vec2(p.x, size.y - p.y) / size;
    vec2 shake = (texture2D(grain, page * .0052 + boil * .37).rg - .5) * 3.4 / size;
    vec2 again = (texture2D(grain, page * .0037 + .5 + boil * .61).ba - .5) * 6.5 / size;
    vec4 c = texture2D(colours, uv + shake * .5), i = texture2D(info, uv + shake * .5);
    float body = solidAt(c.a), ground = c.a > .1 ? 1. : 0.;
    float lit = mix(1., clamp(body > .5 ? i.w : i.w * .25 / max(c.a, .01), 0., 1.), ground);
    // Shadows run out before the drawing does.
    if (body < .5) lit = mix(lit, 1., clamp(edge * 1.4 + (soft.a - .5) * edge, 0., 1.));
    float line = max(outline(uv + shake, .95), .55 * outline(uv + again, .6));
    float tone = body > .5 ? mix(.3, 1., dot(c.rgb, vec3(.3, .55, .15))) * (.16 + .84 * lit) : .3 + .7 * lit;
    float dark = night > .5 ? (body > .5 ? tone * .85 : 0.) : 1. - tone;
    // Tops, sides and fronts are each hatched their own way.
    float turn = body < .5 ? .12 : abs(i.x) > .55 ? 1.15 : i.y > .75 ? .12 : .78;
    float hatch = max(strokes(page, turn, 4.8, dark * 1.35 - .3), strokes(page, turn - 1.35, 4.8, dark * 1.6 - .95));
    ink = max(line, hatch * mix(.85, .32, wash));
    vec3 painted = c.rgb * mix(vec3(.6, .56, .86), vec3(1.05), min(1., lit * 1.3)) * (1. - (fine.b - .5) * .1);
    tint = mix(tint * mix(vec3(.74, .72, .92), vec3(1.), lit), painted, body);
    if (night > .5 && body < .5) {
      // Stars
      vec2 cell = floor(page / 46.), at = (fract(page / 46.) - .5) * 46.;
      vec4 r = texture2D(grain, cell * .0713);
      vec2 q = at - (r.xy - .5) * 24.;
      float arm = 2. + 5. * r.z;
      float cross_ = min(abs(q.x), abs(q.y)) < .7 && max(abs(q.x), abs(q.y)) < arm ? 1. : 0.;
      ink = max(ink, cross_ * step(.56, r.w) * slot * (1. - ground * step(lit, .9)));
    }
  }

  vec4 o = vec4(INK, 1.) * shade;
  float cover = wash * mix(.72, .96, slot);
  o = vec4(tint, 1.) * cover + o * (1. - cover);
  vec3 pen = mix(INK, PAPER, night);
  o = vec4(pen, 1.) * ink + o * (1. - ink);

  /* The sun */
  vec2 q = p - sun;
  float far = length(q);
  if (far < sunSize * 2.2) {
    float a = atan(q.y, q.x) + boil * .12;
    float wob = (texture2D(grain, q * .006 + boil * .29).r - .5) * sunSize * .22;
    float disc = 1. - smoothstep(sunSize - .7, sunSize + .7, far + wob);
    float ring = 1. - smoothstep(.9, 1.9, abs(far + wob - sunSize));
    float ray = abs(fract(a / 6.28318 * 11.) - .5) * 6.28318 / 11. * far;
    float rays = (1. - smoothstep(.7, 1.7, ray)) * step(sunSize * 1.38, far + wob) * step(far - wob, sunSize * 1.82);
    o = vec4(1., .827, .302, 1.) * disc + o * (1. - disc);
    float mark = max(ring, rays);
    o = vec4(pen, 1.) * mark + o * (1. - mark);
  }
  gl_FragColor = o;
}`

export function createInk() {
  const camera = new THREE.Camera()
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2))
  quad.frustumCulled = false
  const scene = new THREE.Scene().add(quad)

  const cells = 6
  const trailTarget = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false })
  let now = trailTarget(), was = trailTarget()
  const drawing = new THREE.WebGLRenderTarget(1, 1, { count: 2, type: THREE.HalfFloatType })
  drawing.textures[0].type = THREE.UnsignedByteType
  drawing.scissorTest = true

  const size = { value: new THREE.Vector2(1, 1) }
  const trail = new THREE.ShaderMaterial({
    vertexShader, fragmentShader: trailShader, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
    uniforms: { was: { value: null }, size, cells: { value: cells }, shift: { value: 0 }, soak: { value: 0 }, dry: { value: 0 }, pools: { value: Array.from({ length: MAX_POOLS }, () => new THREE.Vector3()) } },
  })
  const page = new THREE.ShaderMaterial({
    vertexShader, fragmentShader: pageShader, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
    uniforms: {
      colours: { value: drawing.textures[0] }, info: { value: drawing.textures[1] }, trail: { value: null }, grain: { value: noiseTexture() },
      size, ratio: { value: 1 }, top: { value: 0 }, boil: { value: 0 }, sun: { value: new THREE.Vector2() }, sunSize: { value: 16 }, dusk: { value: new THREE.Vector2(1e9, 2e9) },
      slots: { value: Array.from({ length: MAX_SLOTS }, () => new THREE.Vector4()) }, washes: { value: Array.from({ length: MAX_SLOTS }, () => new THREE.Color()) },
    },
  })

  return {
    drawing,
    page: page.uniforms,
    pools: trail.uniforms.pools.value as THREE.Vector3[],
    resize(width: number, height: number, ratio: number) {
      size.value.set(width, height)
      page.uniforms.ratio.value = ratio
      drawing.setSize(Math.round(width * ratio), Math.round(height * ratio))
      now.setSize(Math.ceil(width / cells), Math.ceil(height / cells))
      was.setSize(Math.ceil(width / cells), Math.ceil(height / cells))
    },
    render(renderer: THREE.WebGLRenderer, shift: number, dt: number, still: boolean) {
      ;[now, was] = [was, now]
      trail.uniforms.was.value = was.texture
      trail.uniforms.shift.value = shift
      trail.uniforms.soak.value = still ? 1 : dt * 2.6
      trail.uniforms.dry.value = still ? 1 : dt * 0.13
      quad.material = trail
      renderer.setRenderTarget(now)
      renderer.render(scene, camera)
      page.uniforms.trail.value = now.texture
      quad.material = page
      renderer.setRenderTarget(null)
      renderer.render(scene, camera)
    },
    dispose() {
      for (const t of [now, was, drawing]) t.dispose()
      trail.dispose()
      page.dispose()
      quad.geometry.dispose()
    },
  }
}
