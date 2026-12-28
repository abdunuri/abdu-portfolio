/** One entry per page section, in scroll order. The section with the same data-station owns it. */
export type Station = {
  id: string
  at: [number, number, number]
  /** Height of the point the camera looks at. */
  look: number
  /** World size that must stay in frame. */
  width: number
  height: number
  /** Camera direction in degrees: yaw around the object, pitch above the ground. */
  yaw: number
  pitch: number
  /** Where the object sits on a wide screen, -0.5 (left edge) to 0.5 (right edge). */
  side: number
  /** Same for the vertical axis, -0.5 (top) to 0.5 (bottom). Tall screens work it out from the words. */
  rise: number
  sky: string
  shade: string
  sun: string
  sunPower: number
  fill: number
  /** Sun direction in degrees: compass angle and height. It crosses the sky once, right to left. */
  sunYaw: number
  sunHeight: number
  night: number
  fog: [number, number]
}

const base = { look: 1.8, width: 9, height: 8, yaw: -24, pitch: 24, side: 0.22, rise: 0, sunPower: 2.6, fill: 1.9, night: 0, fog: [10, 46] as [number, number] }

// Dawn to night. Skies are CSS colours too: see globals.css.
export const stations: Station[] = [
  { ...base, id: 'top', at: [0, 0, 0], look: 1, width: 15.5, height: 9.8, yaw: 0, pitch: 40, side: 0, rise: -0.08, sky: '#ffb09f', shade: '#b8406a', sun: '#ffe3c4', sunYaw: 62, sunHeight: 24, fill: 2.5 },
  { ...base, id: 'about', at: [22, 0, -4], look: 2.5, height: 9.6, sky: '#c3d8ff', shade: '#4a63c4', sun: '#fff0d8', sunYaw: 56, sunHeight: 38 },
  { ...base, id: 'gagari', at: [40, 0, -14], yaw: 24, sky: '#93cdf5', shade: '#2d6fb5', sun: '#fff6e6', sunYaw: 54, sunHeight: 48, side: -0.22 },
  { ...base, id: 'techvent', at: [56, 0, -14], width: 11, pitch: 34, look: 1, sky: '#66c3ea', shade: '#1c6da0', sun: '#ffffff', sunYaw: 52, sunHeight: 56 },
  { ...base, id: 'nujum', at: [73, 0, -19], look: 2.6, width: 9.5, height: 9.5, yaw: 22, pitch: 20, side: -0.22, sky: '#5ac6d6', shade: '#1a7488', sun: '#ffffff', sunYaw: 50, sunHeight: 56 },
  { ...base, id: 'nursad', at: [64, 0, -30], look: 3.4, height: 11, yaw: -24, pitch: 16, sky: '#5fcfbd', shade: '#1b8379', sun: '#fffbe8', sunYaw: 42, sunHeight: 52, side: 0.22 },
  { ...base, id: 'mailflow', at: [52, 0, -44], sky: '#a6dc9c', shade: '#3f8f52', sun: '#fff8dc', sunYaw: 30, sunHeight: 46, yaw: 24, side: -0.22 },
  { ...base, id: 'passport', at: [35, 0, -44], width: 11, yaw: -36, sky: '#ffc06e', shade: '#c0692a', sun: '#fff0cc', sunYaw: -6, sunHeight: 38, side: 0.22 },
  { ...base, id: 'linkedin', at: [34, 0, -29], look: 2.4, sky: '#ff9d75', shade: '#b94a3c', sun: '#ffe7bf', sunYaw: 8, sunHeight: 32, yaw: 24, side: -0.22 },
  { ...base, id: 'trade', at: [49, 0, -29], yaw: -24, look: 2.2, sky: '#f98a90', shade: '#a83262', sun: '#ffd9b0', sunYaw: -34, sunHeight: 26, side: 0.22 },
  { ...base, id: 'skills', at: [52, 0, -27], look: 0, width: 50, height: 36, yaw: -14, pitch: 46, side: 0.24, sky: '#d99be0', shade: '#7a3aa0', sun: '#ffd0b8', sunYaw: -62, sunHeight: 24, fog: [60, 150] },
  { ...base, id: 'work', at: [52, 0, -28], look: 3, width: 42, height: 24, yaw: 16, pitch: 17, side: -0.2, sky: '#4b2a8c', shade: '#1f0f52', sun: '#ff9f86', sunPower: 1.7, fill: 1.1, sunYaw: -112, sunHeight: 14, night: 0.75, fog: [30, 120] },
  { ...base, id: 'contact', at: [0, 0, 0], look: 1, width: 16, height: 13, yaw: 0, pitch: 34, side: 0, rise: 0.27, sky: '#12175a', shade: '#060a38', sun: '#93a4ff', sunPower: 0.8, fill: 0.7, sunYaw: -140, sunHeight: 34, night: 1, fog: [20, 60] },
]
