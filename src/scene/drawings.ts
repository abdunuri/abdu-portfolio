/** How each drawing on the page is framed. The element with the same data-drawing holds it. */
export type View = {
  /** Height of the point the camera looks at. */
  look: number
  /** World size that must stay in frame. */
  width: number
  height: number
  /** Camera direction in degrees: yaw around the object, pitch above the ground. */
  yaw: number
  pitch: number
  /** Colour of the wash that the light leaves behind the drawing. */
  wash: string
  /** Acacias standing around it: x, z, size. */
  trees: [number, number, number][]
}

const base = { look: 1.8, width: 10, height: 7.6, yaw: -24, pitch: 22 }

export const views: Record<string, View> = {
  top: { look: 0.9, width: 10.6, height: 7.7, yaw: 0, pitch: 34, wash: '#ffc2ae', trees: [[-6.9, -3.6, 1.1], [6.6, -3.2, 1.4], [5.5, 1.8, 0.9], [-5.4, 2, 1.1]] },
  about: { ...base, look: 2.6, width: 9.6, height: 8.4, wash: '#c3d8ff', trees: [[-2.6, -3, 1.2]] },
  nujum: { ...base, look: 3, width: 10.5, height: 8.8, yaw: 20, pitch: 16, wash: '#6fd3e0', trees: [[-4.4, -2.4, 1.2]] },
  gagari: { ...base, look: 2.6, height: 8.4, yaw: 22, wash: '#9fd2f7', trees: [[-4.8, -2, 1.5], [3.4, -3, 1.1]] },
  techvent: { ...base, look: 1, width: 11.6, pitch: 32, wash: '#8bd0f2', trees: [[-6, -3.4, 1.2], [5.6, -4, 1.4]] },
  mailflow: { ...base, look: 1.9, yaw: 22, wash: '#b3e3a9', trees: [[4, -2.6, 1.1]] },
  passport: { ...base, look: 1.7, width: 12, height: 6.4, yaw: -36, wash: '#ffcf8f', trees: [] },
  linkedin: { ...base, look: 2.6, width: 9.6, height: 6.8, yaw: 22, pitch: 18, wash: '#ffb193', trees: [] },
  trade: { ...base, look: 2.4, width: 10.4, height: 6.8, wash: '#fba3a8', trees: [] },
  shelf: { look: 1.1, width: 22.6, height: 4.6, yaw: 0, pitch: 16, wash: '#e3b5e9', trees: [] },
  nursad: { ...base, look: 3.9, width: 8, height: 10.2, pitch: 14, wash: '#ffa893', trees: [[-3.6, -1, 1.3], [3.4, 1.2, 1]] },
  contact: { look: 1.1, width: 10.6, height: 8.2, yaw: 0, pitch: 32, wash: '#2a3192', trees: [[-6.9, -3.6, 1.1], [6.6, -3.2, 1.4], [5.5, 1.8, 0.9], [-5.4, 2, 1.1]] },
}

/** Every project on one shelf, for the skills. */
export const shelf = ['nujum', 'gagari', 'techvent', 'mailflow', 'passport', 'linkedin', 'trade']
