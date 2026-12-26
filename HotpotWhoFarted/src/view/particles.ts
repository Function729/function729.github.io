import * as T from 'three'
import { type Game, escortTime } from '../core/game.ts'
import type { Seat } from '../core/seat.ts'
import { clamp, group, mesh, type Obj } from './mesh.ts'
import { rowDepth, seatX, seatZ, backgroundSeats } from './seats.ts'

// Pooled meshes live in the dining room so a passer can occlude the rear puffs.
const bubbleShape = new T.DodecahedronGeometry(1, 0)
const crumbShape = new T.IcosahedronGeometry(1, 0)
const sparkShape = new T.OctahedronGeometry(1)
const { sin, cos, PI } = Math
export const burstLife = 0.88
export const receiptDelay = 0.62
// A cutoff can catch an escort already walking out. Complete it before lifting the next diner.
function exitOrder(g: Game) {
  return g.match.rivals
    .filter((id) => g.rivals[id].out && g.rivals[id].departure < escortTime)
    .sort((a, b) => g.rivals[b].departure - g.rivals[a].departure)
}
export function receiptWait(g: Game) {
  if (g.phase !== 'won') return g.phase === 'oops' ? receiptDelay : 0
  return exitOrder(g).reduce((sum, id) => sum + escortTime - Math.max(0, g.rivals[id].departure), 0)
}
export function exitAge(g: Game, id: 4 | 5, endTime: number) {
  if (g.phase === 'won') {
    for (const seat of exitOrder(g)) {
      const start = Math.max(0, g.rivals[seat].departure)
      if (seat === id) return endTime < 0 ? -1 : start + endTime
      endTime -= escortTime - start
    }
  }
  return g.rivals[id].departure
}

function emitter(parent: Obj, side: number) {
  const clouds = Array.from({ length: 10 }, (_, i) => {
    const material = new T.MeshLambertMaterial({
      color: ['#c9ee52', '#90cf42', '#d9f973'][i % 3],
      flatShading: true,
      transparent: true,
      depthWrite: false,
    })
    const cloud = mesh(parent, bubbleShape, material, 0, 0, 0)
    const glint = mesh(cloud, crumbShape, '!#faffae', -0.32, 0.61, 0.618)
    glint.scale.set(0.214, 0.15, 0.125)
    cloud.visible = false
    return { cloud, glint, material, born: -100, id: 0, heat: 0 }
  })
  const blast = group(parent)
  const crumbs = Array.from({ length: 19 }, (_, i) => {
    const angle = (i * 2.39996) % PI
    const radius = 0.086 + (0.12 * ((i * 7) % 13)) / 12
    const speed = 2.2 + ((i * 73) % 17) * 0.32
    const bit = mesh(
      blast,
      crumbShape,
      ['#965024', '#60321a', '#cc7629', '#7e411f'][i % 4],
      0,
      0,
      0,
    )
    return {
      bit,
      radius,
      vx: side * (cos(angle) * speed * 0.81 + 1.53),
      vy: sin(angle) * speed + 0.36,
      vz: 0.6 + sin(i * 11) * 1.047,
    }
  })
  const sparks = Array.from({ length: 10 }, (_, i) => {
    const streak = mesh(blast, sparkShape, i % 2 ? '!#ffcb36' : '!#fff0a0', 0, 0, 0)
    const a = (2 * PI * i) / 10 + 0.12
    streak.rotation.z = a
    return { streak, x: cos(a), y: sin(a) }
  })
  let last: Seat | undefined,
    index = 0,
    next = 0,
    bursts = 0,
    boomAt = -1
  return (seat: Seat, failed: boolean, clock: number) => {
    if (seat !== last) {
      last = seat
      boomAt = -1
      index = bursts = 0
      for (const puff of clouds) puff.born = -100
    }
    const started = seat.bursts > bursts
    if (started) next = clock
    bursts = seat.bursts
    if (failed && boomAt < 0) boomAt = clock
    // An actual release starts the stream. A short tap still emits a single puff.
    if (!failed && (started || (seat.released > 0 && seat.holding)) && clock >= next) {
      const p = clouds[index % clouds.length]
      p.id = index++
      p.born = clock
      p.heat = seat.heat
      next = clock + (seat.heat === 2 ? 0.087 : 0.128)
    }
    for (const { cloud, glint, material, born, id, heat } of clouds) {
      const u = (clock - born) / 0.82
      cloud.visible = u >= 0 && u < 1 && !failed
      if (!cloud.visible) continue
      const wobble = sin(id * 2.39996)
      const radius =
        (id % 3 === 2 ? 0.126 : 0.284) * (1 + 0.15 * heat) * (0.32 + 0.85 * sin(PI * u))
      cloud.scale.set(radius * 1.13, radius, radius)
      cloud.position.set(
        side * (0.14 + u * (2.15 + 0.41 * wobble)),
        u * (0.61 + u + 0.58 * wobble),
        0.17 * cos(id * 1.744),
      )
      cloud.rotation.z = wobble + 0.6 * u
      material.opacity = 0.78 * (1 - clamp((u - 0.28) / 0.72))
      glint.visible = u < 0.665 && id % 3 !== 2
    }
    const age = clock - boomAt
    blast.visible = boomAt >= 0 && age >= 0 && age < burstLife
    if (!blast.visible) return
    for (const { bit, radius, vx, vy, vz } of crumbs) {
      const t = age + 0.035
      bit.position.set(vx * t, vy * t - 7.9 * t * t, vz * t)
      bit.rotation.set(vy * t, 7 * t, vx * t)
      const r = radius * (1 - clamp((age - 0.39) / 0.49))
      bit.scale.set(r * 1.25, r, r * 0.93)
    }
    const flash = clamp(age / 0.455)
    for (const [i, { streak, x, y }] of sparks.entries()) {
      const r = (i % 2 ? 1.52 : 1.04) * (0.195 + flash)
      streak.position.set(x * r, y * r, 0.03)
      streak.scale.set((i % 2 ? 0.69 : 0.47) * (1 - flash), 0.14 * (1 - flash), 0.056 * (1 - flash))
    }
  }
}

export function createParticles(room: Obj, hall: Obj) {
  const front = emitter(group(room, 0.917, 3.124, -2.27), -1)
  const rear = group(hall, seatX + 0.537, 1.31, seatZ + rowDepth + 0.54)
  rear.scale.setScalar(0.578)
  const back = emitter(rear, 1)
  const fifth = group(hall, backgroundSeats[1] + 0.537, 1.31, seatZ + rowDepth + 0.54)
  fifth.scale.setScalar(0.578)
  const extra = emitter(fifth, 1)
  return (g: Game, endTime: number) => {
    const now = g.clock + endTime
    front(g, g.phase === 'oops', now)
    fifth.visible = g.match.mode === 'royale'
    if (fifth.visible) extra(g.rivals[5], g.rivals[5].out === 'oops', now)
    back(g.neighbor, g.neighbor.out === 'oops', now)
  }
}
