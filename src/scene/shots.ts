import { candles, carousel, galaxy, gates, knot, LANDING, lanterns, oven, spire, stair, star, stream, tallDot, tallName, towers, vault, wall, wideDot, wideName, bowl, type Shape } from './shapes'

type Vec = [number, number, number]
type Frame = {
  /** World size that must stay in view. */
  fit: [number, number]
  /** Camera direction in degrees around the structure, and above the water. */
  yaw: number
  pitch: number
  /** Point the camera looks at. */
  look: Vec
}
export type Shot = {
  id: string
  shape: (tall: boolean) => Shape
  wide: Frame
  /** Phones and upright tablets get their own view. */
  tall?: Partial<Frame>
  /** The light. */
  orb: Vec
  tallOrb?: Vec
  orbSize: number
  /** Direction the main light comes from, relative to the camera: right, up, towards the viewer. */
  key: Vec
  /** Sky from the horizon up, the colour of the light, and how strong it is. */
  sky: [string, string, string]
  light: string
  power: number
  stars: number
}

const shot = (id: string, shape: Shot['shape'], rest: Omit<Shot, 'id' | 'shape'>): Shot => ({ id, shape, ...rest })

// One day, from before dawn to deep night. Every place has its own air.
export const shots: Shot[] = [
  shot('top', (tall) => (tall ? tallName() : wideName()), {
    wide: { fit: [27, 9], yaw: -9, pitch: 5, look: [0, 2.2, 0] }, tall: { fit: [14.4, 13.5], yaw: -12, pitch: 1.2, look: [0, 5, 0] },
    orb: wideDot, tallOrb: tallDot, orbSize: 0.32, key: [0.55, 0.6, 1], sky: ['#f08f86', '#5a429f', '#0f1138'], light: '#ffdcbf', power: 3.4, stars: 0.35,
  }),
  shot('about', stair, {
    wide: { fit: [16, 13], yaw: 28, pitch: 12, look: [0, 4.8, 0] }, tall: { fit: [10.5, 12.5], pitch: 14 },
    orb: [LANDING(3)[0], LANDING(3)[1] + 0.9, LANDING(3)[2]], orbSize: 0.5, key: [-0.9, 0.7, 0.5], sky: ['#ffc6b3', '#8a86d8', '#27357f'], light: '#ffe6c9', power: 2.6, stars: 0,
  }),
  shot('nujum', star, {
    wide: { fit: [15, 13.5], yaw: -20, pitch: 3, look: [0, 5, 0] }, tall: { fit: [11, 11.5] },
    orb: [0, 5, 0], orbSize: 1.05, key: [0.5, 0.9, 0.5], sky: ['#3fc0cf', '#155c8c', '#071c44'], light: '#d9fbff', power: 1.7, stars: 1,
  }),
  shot('nujum-hard', knot, {
    wide: { fit: [16, 12.5], yaw: 24, pitch: 10, look: [0, 5, 0] }, tall: { fit: [11, 11.5] },
    orb: [2.4, 6.6, 1.4], orbSize: 0.5, key: [0.7, 0.8, 0.6], sky: ['#c46a9a', '#3a4a94', '#0b1c4a'], light: '#ffe0e8', power: 2.2, stars: 0.8,
  }),
  shot('nujum-learned', galaxy, {
    wide: { fit: [19, 13], yaw: -16, pitch: 27, look: [0, 3.2, 0] }, tall: { fit: [14, 12], pitch: 36 },
    orb: [0, 3.6, 0], orbSize: 0.85, key: [-0.6, 1, 0.4], sky: ['#43b9c4', '#1a5f94', '#081f4c'], light: '#e6fcff', power: 1.9, stars: 1,
  }),
  shot('gagari', oven, {
    wide: { fit: [19, 11.5], yaw: 24, pitch: 11, look: [0, 2.8, 1] }, tall: { fit: [12, 10.5], pitch: 15 },
    orb: [0, 1.7, 1.6], orbSize: 0.75, key: [-0.9, 0.65, 0.35], sky: ['#ffe3b8', '#5c9fd6', '#1a4f94'], light: '#ffcf96', power: 1.9, stars: 0,
  }),
  shot('gagari-hard', vault, {
    wide: { fit: [19, 13], yaw: -22, pitch: 17, look: [0, 4.4, 0] }, tall: { fit: [14.5, 14], pitch: 20 },
    orb: [3.7, 5.2, 0.6], orbSize: 0.6, key: [0.8, 0.8, 0.5], sky: ['#fff0d6', '#6cb4e4', '#2166ab'], light: '#ffdcae', power: 2.5, stars: 0,
  }),
  shot('gagari-learned', wall, {
    wide: { fit: [19, 11.5], yaw: 20, pitch: 5, look: [0, 5, 0] }, tall: { fit: [12, 11.5], look: [1.2, 5.2, 0] },
    orb: [1.9, 5.6, -2.2], orbSize: 0.95, key: [-0.7, 0.6, 0.9], sky: ['#ffc58f', '#5f86c2', '#173a75'], light: '#ffe0b8', power: 1.5, stars: 0,
  }),
  shot('techvent', bowl, {
    wide: { fit: [25, 14.5], yaw: -14, pitch: 25, look: [0, 2.6, -3.5] }, tall: { fit: [16, 13], pitch: 34 },
    orb: [0, 3.2, 0], orbSize: 0.7, key: [0.5, 1, 0.3], sky: ['#7fb2ff', '#3a55d0', '#141f73'], light: '#f3f6ff', power: 2.1, stars: 0.1,
  }),
  shot('mailflow', stream, {
    wide: { fit: [17, 13.5], yaw: 18, pitch: 13, look: [0, 4.8, 0] }, tall: { fit: [12, 13] },
    orb: [0, 7.6, -1.5], orbSize: 0.6, key: [0.7, 0.9, 0.6], sky: ['#c6f0d4', '#3aa79f', '#0d4a5e'], light: '#fbffe8', power: 2.5, stars: 0,
  }),
  shot('passport', gates, {
    wide: { fit: [14, 10], yaw: 13, pitch: 5, look: [0, 3.6, 0] }, tall: { fit: [9, 10], yaw: 9 },
    orb: [0, 3.2, -11], orbSize: 1.3, key: [-0.6, 0.8, 0.7], sky: ['#f4f1ea', '#a3b4c8', '#41597d'], light: '#fff1d8', power: 1.9, stars: 0,
  }),
  shot('linkedin', carousel, {
    wide: { fit: [16, 12.5], yaw: -14, pitch: 9, look: [0, 5, 0] }, tall: { fit: [11.5, 12] },
    orb: [0, 5, 0], orbSize: 0.9, key: [0.8, 0.8, 0.6], sky: ['#ffb7c9', '#9a68d4', '#3a2580'], light: '#ffe8f4', power: 2, stars: 0,
  }),
  shot('trade', candles, {
    wide: { fit: [17.5, 11], yaw: 26, pitch: 6, look: [0, 4.2, -1.5] }, tall: { fit: [13, 11.5], yaw: 30 },
    orb: [6.6, 8.4, 0.4], orbSize: 0.5, key: [0.9, 0.6, 0.6], sky: ['#ff8d7a', '#8a3f86', '#231648'], light: '#ffdccf', power: 2.4, stars: 0.2,
  }),
  shot('skills', () => towers(7), {
    wide: { fit: [20, 12], yaw: 0, pitch: 12, look: [0, 3, 0] }, tall: { fit: [17, 10], pitch: 20 },
    orb: [0, 8.8, 0], orbSize: 0.6, key: [0.4, 1, 0.8], sky: ['#f7a6c4', '#7a51bd', '#251c66'], light: '#ffe6ee', power: 2.1, stars: 0.3,
  }),
  shot('work', spire, {
    wide: { fit: [15, 17], yaw: -20, pitch: 2, look: [0, 7, 0] }, tall: { fit: [9.5, 16.5] },
    orb: [0, 15.2, 0], orbSize: 0.6, key: [-0.9, 0.7, 0.5], sky: ['#e8799f', '#5b3a9c', '#170f4a'], light: '#ffd3df', power: 2.2, stars: 0.6,
  }),
  shot('contact', lanterns, {
    wide: { fit: [26, 13], yaw: 0, pitch: 4, look: [0, 5, 0] }, tall: { fit: [14, 14] },
    orb: [0, 11.6, -12], tallOrb: [0, 13.4, -12], orbSize: 0.95, key: [0.2, 0.9, 0.5], sky: ['#4a54a8', '#1c1f66', '#070a2c'], light: '#ffd5a3', power: 0.9, stars: 1,
  }),
]
