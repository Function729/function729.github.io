import { PerspectiveCamera, Vector3 } from 'three'

// A single pinhole projection for the room, both counters and every moving dish.
// The virtual screen is 16 x 9, with 100 HUD units per scene unit at focus.
const focal = 30.5
const target = new Vector3(8, 6.67, 4.55)
export function projection(down = 0.31) {
  const camera = new PerspectiveCamera(
    (2 * Math.atan(4.5 / focal) * 180) / Math.PI,
    16 / 9,
    0.5,
    90,
  )
  camera.position
    .copy(target)
    .add(new Vector3(0, down, Math.sqrt(1 - down * down)).multiplyScalar(focal))
  camera.lookAt(target)
  camera.updateMatrixWorld()
  return camera
}
export const camera = projection()

const point = new Vector3()
export function screen(x: number, y: number, z: number, view = camera) {
  point.set(x, y, z).project(view)
  return { x: (1 + point.x) * 800, y: (1 - point.y) * 450 }
}

// Stage units for the aisle rig. Convert positions once when attaching it.
export const hallScale = 1.5,
  hallDepth = 4.05
export function hallScreen(x: number, y: number, z: number, view = camera) {
  return screen(8 + (x - 8) * hallScale, y * hallScale, hallDepth + z * hallScale, view)
}
