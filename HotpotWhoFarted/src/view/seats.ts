import { clamp, mix } from './mesh.ts'
// Shared by the counter, backrests, diners and the 04 exit animation.
export const rowDepth = -0.98
export const seatZ = -11.011
export const seatX = 6.78
export const backgroundSeats = [1.23, 9.874, 12.708, 15.055] as const

// A fixed rotation is repeatable on restart and cannot roll the same color twice.
const outfits = ['#108f9e', '#9357d3', '#e07429', '#347fcc', '#86a238', '#d14e80']
export function shirtColor(index: number) {
  return outfits[index % outfits.length]
}

function blend(t: number, start: number, end: number) {
  const u = clamp((t - start) / (end - start))
  return u * u * (3 - 2 * u)
}

// Travel through the aisle, curve into the gap on the right, then sidestep
// in front of the backrest. The hip drops only once it is over the cushion.
export function entrance(t: number) {
  const from = 17.75,
    gap = seatX + 1.54
  const forward = clamp(t / 0.61)
  const brake = forward < 0.82 ? forward : 0.82 + 0.18 * (1 - ((1 - forward) / 0.18) ** 2) * 0.5
  const cross = blend(t, 0.728, 0.914)
  const lower = blend(t, 0.865, 1)
  const approach = blend(t, 0.47, 0.785)
  const x = mix(from, gap, brake / 0.91) - (gap - seatX) * cross
  const z = mix(-9.33, seatZ + rowDepth - 0.277, approach) + 0.277 * lower
  const yaw = -Math.PI * (0.5 + 0.5 * blend(t, 0.47, 0.67)) + 0.318 * Math.sin(Math.PI * cross)
  const stride = 1 - blend(t, 0.728, 0.9)
  const cycle = t * 32.8
  const step = Math.sin(cycle) * stride
  const height = mix(1.448, 0.8, lower) + 0.068 * Math.abs(Math.sin(cycle)) * stride
  return {
    x,
    z,
    yaw,
    height,
    step,
    lower,
    settle: blend(t, 0.88, 1),
    turn: blend(t, 0.39, 0.57) * (1 - blend(t, 0.58, 0.744)),
  }
}
