import { Mesh, MeshLambertMaterial } from 'three'
import { Game, arc, belt, length, straight, servings } from '../core/game.ts'
import { camera, screen } from './camera.ts'
import { batch, bevel, box, cyl, gem, group, shadow, type Obj } from './mesh.ts'
const { PI } = Math
export function track(d: number) {
  const r = belt.radius,
    k = d - straight,
    z = 5.28
  if (k < 0) return { x: belt.start + d, z, a: 0 }
  if (k < arc)
    return { x: belt.bend + Math.sin(k / r) * r, z: z - r + Math.cos(k / r) * r, a: k / r }
  return { x: belt.bend - (k - arc), z: z - r * 2, a: PI }
}
function food(root: Obj, type: number) {
  if (type === 0) {
    for (let i = 0; i < 3; i++) {
      const y = group(root, (i - 1) * 0.325, i === 1 ? 0.371 : 0.243, i === 1 ? -0.169 : 0.105)
      y.rotation.x = 1.044
      y.rotation.z = (i - 1) * 0.603
      y.rotation.y = i
      cyl(y, i === 1 ? '#8f3347' : '#933663', 0, 0, 0, 0.239, 0.543, 0.205, 8)
      cyl(y, '#ffb328', 0, 0.279, 0, 0.211, 0.03, 0.212, 8)
    }
  } else if (type === 1) {
    for (let i = 0; i < 5; i++) {
      const piece = group(
        root,
        i < 3 ? (i - 1) * 0.321 : (i - 3.5) * 0.331,
        i < 3 ? 0.204 : 0.447,
        0,
      )
      piece.rotation.y = 0.48
      piece.rotation.x = 1.546
      cyl(piece, '#df4634', 0, 0, 0, 0.17, 0.771, 0.17, 12)
      for (let j = 0; j < 3; j++)
        cyl(piece, '#ffc4a0', 0, 0.369 - 0.322 * j, 0, 0.173, 0.059, 0.173, 12)
      cyl(piece, '#ffb495', 0, 0.398, 0, 0.17, 0.024)
      cyl(piece, '#b22a1d', 0, 0.414, 0, 0.108, 0.023)
    }
  } else {
    cyl(root, '#f7c397', 0, 0.095, 0, 0.267, 0.115)
    cyl(root, '#923047', 0, 0.472, 0, 0.332, 0.699, 0.262, 10)
    cyl(root, '#ffe9d9', 0, 0.827, 0, 0.351, 0.07, 0.337, 10)
    cyl(root, '#611d2a', 0, 0.872, 0, 0.306, 0.02, 0.307, 10)
    box(root, '#f8b5a2', -0.103, 0.501, 0.276, 0.055, 0.531, 0.067).rotation.x = 0.095
    gem(root, '#96ae36', 0.128, 0.924, 0.119, 0.172, 0.07, 0.093)
  }
  batch(root)
}
function rail(
  g: Obj,
  y: number,
  point: typeof track,
  span: number,
  pieces: number,
  arrows: number,
) {
  for (let i = 0; i < pieces; i++) {
    const { x, z, a } = point(((i + 0.5) * span) / pieces)
    const lane = group(g, x, y, z)
    lane.rotation.y = a
    box(lane, '#3b3431', 0, 0, 0, 0.469, 0.126, 1.88)
    for (const s of [-1, 1]) {
      box(lane, '#593e35', 0, 0.014, s * 0.985, 0.49, 0.135, 0.095)
      box(lane, '#ddc1a6', 0, 0.088, s * 1.039, 0.502, 0.087, 0.134)
    }
    if (i % 3 === 0) box(lane, '#211e1d', 0, 0.067, 0, 0.033, 0.014, 1.863)
  }
  for (let j = 0; j < arrows; j++) {
    const { x, z, a } = point(((j + 0.5) * span) / arrows)
    const arrow = group(g, x, y + 0.093, z)
    arrow.rotation.y = a
    for (const s of [-1, 1])
      box(arrow, j % 2 ? '#e4ad55' : '#f1d29a', 0, 0, s * 0.138, 0.104, 0.019, 0.405).rotation.y =
        -s * 0.77
  }
  batch(g)
}
function saucer(scene: Obj) {
  const root = group(scene)
  shadow(root, 0.022, 0.013, 0.06, 0.957, 0.929)
  cyl(root, '#b67d50', 0, 0.114, 0, 0.864, 0.192, 0.699)
  cyl(root, '#fff0cb', 0, 0.2, 0, 0.89, 0.087, 0.842)
  cyl(root, '#f3c993', 0, 0.251, 0, 0.756, 0.025)
  cyl(root, '#fff4d6', 0, 0.271, 0, 0.707, 0.015)
  batch(root)
  return root
}

// The far counter has two complete bends. Distances use the same local units as
// the foreground rail. Only the player's conveyor creates clickable ellipses.
const backScale = 0.612
const backRadius = 1.75,
  run = (16.15 + 0.15) / backScale,
  curve = PI * backRadius
export const backLength = 2 * (run + curve)
export function backTrack(distance: number) {
  const d = ((distance % backLength) + backLength) % backLength
  const returning = d >= run + curve
  const k = returning ? d - run - curve : d
  const u = Math.max(0, k - run) / backRadius
  const forward = Math.min(k, run) + backRadius * Math.sin(u)
  return {
    x: returning ? run - forward : forward,
    z: -backRadius + (returning ? -1 : 1) * backRadius * Math.cos(u),
    a: (returning ? PI : 0) + u,
  }
}
export function backConveyor(scene: Obj) {
  const rear = group(scene, -0.15, 1.808, -13.3)
  rear.scale.setScalar(backScale)
  rail(group(rear), 0, backTrack, backLength, 224, 33)
  // Reuse the four plate meshes around the loop, including the empty ones.
  const plates = [0, 1, -1, 2, 1, 0, 2, -1, 1, 0, 1, -1, 0, 2, 0, 1, -1]
  const models = [0, 1, 2, -1].map((type) => {
    const model = saucer(rear)
    if (type >= 0) food(group(model, 0, 0.282, 0), type)
    batch(model)
    // The rear dishes use a quieter palette than the player's clickable food.
    model.traverse((o) => {
      if (o instanceof Mesh && o.material instanceof MeshLambertMaterial)
        o.material.color.setRGB(0.65, 0.66, 0.67)
    })
    model.removeFromParent()
    return model
  })
  const stream = plates.map((type) => {
    const dish = models[type < 0 ? 3 : type].clone()
    rear.add(dish)
    return dish
  })
  return (time: number) => {
    stream.forEach((plate, i) => {
      const { x, z, a } = backTrack(time * 1.35 + (i * backLength) / stream.length + 0.74)
      plate.position.set(x, 0.107, z)
      plate.rotation.y = a
    })
  }
}
// Two empty ceramic plates occupy gaps in the stream. They mask overlapping food hitboxes.
export const emptySlots = [1.5, 4.5]
export function conveyor(scene: Obj) {
  const g = group(scene)
  const y = 2.92
  rail(g, y, track, length, 96, 15)
  const servingPlate = () => {
    const plate = saucer(scene)
    plate.scale.setScalar(0.918)
    return plate
  }
  const empties = emptySlots.map(servingPlate)
  const dishes = servings.map((type) => {
    const root = servingPlate()
    const meal = group(root, 0, 0.282, 0)
    food(meal, type)
    return { root, meal }
  })
  const hits: { id: number; x: number; y: number; w: number; h: number }[] = []
  return (g: Game, view = camera, portrait = false) => {
    const project = (x: number, y: number, z: number) => screen(x, y, z, view)
    hits.length = 0
    function hit(root: Obj, id: number, food?: number) {
      const { x, y, z } = root.position
      const s = root.scale.x
      const center = project(x, y + s * (id < 0 ? 0.24 : food === 2 ? 0.565 : 0.424), z)
      const w =
        project(x + s * (id < 0 ? 0.83 : 0.91), y + 0.24 * s, z).x - project(x, y + 0.24 * s, z).x
      const h =
        id < 0
          ? (project(x, y + 0.22 * s, z + 0.8 * s).y - project(x, y + 0.22 * s, z - 0.8 * s).y) *
            0.5
          : w * (portrait ? (food === 2 ? 0.93 : 0.81) : food === 2 ? 0.78 : 0.604)
      hits.push({ id, ...center, w, h })
    }
    empties.forEach((root, i) => {
      const { x, z } = track(
        (g.plates[0].distance + (emptySlots[i] * length) / belt.count) % length,
      )
      root.position.set(x, y + 0.107, z)
      hit(root, -1)
    })
    g.plates.forEach((p, i) => {
      const { x, z, a } = track(p.distance),
        { root, meal } = dishes[i]
      root.position.set(x, y + 0.107, z)
      root.rotation.y = a * 0.073
      meal.visible = !p.taken
      hit(root, p.taken ? -1 : p.id, p.food)
    })
    return hits
  }
}
