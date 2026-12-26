import * as T from 'three'
import { bar, batch, bevel, box, cyl, gem, group, mesh, shadow, sign, type Obj } from './mesh.ts'
import type { Game } from '../core/game.ts'
import { backConveyor } from './conveyor.ts'
import { rowDepth, seatX, seatZ, backgroundSeats } from './seats.ts'
import { diner } from './actors.ts'
const wood = '#8b442a',
  cream = '#ffedcd',
  brick = '#af3324'
const { sin, cos, PI } = Math
function lantern(roomSet: Obj, x: number, z: number, y: number) {
  bar(roomSet, '#402525', [x, y, z], [x, 11, z], 0.05)
  cyl(roomSet, '#7c3121', x, y + 0.16, z, 0.196, 0.427)
  cyl(roomSet, brick, x, y - 0.236, z, 0.334, 0.51, 0.84, 10)
  cyl(roomSet, '#ed5c31', x, y - 0.517, z, 0.86, 0.074, 0.867)
  cyl(roomSet, '!#ffe19a', x, y - 0.568, z, 0.817, 0.032)
  gem(roomSet, '!#fff5b4', x, y - 0.59, z, 0.338, 0.18, 0.338)
}

export function restaurant(scene: Obj, hall: Obj) {
  const roomSet = group(hall)
  const guests: ReturnType<typeof diner>[] = []
  box(roomSet, '#976653', 8, -0.091, -4, 40, 0.172, 24)
  for (let i = 0; i < 11; i++) {
    box(roomSet, '#68463e', i * 2.7 - 5, 0, -4, 0.016, 0.005, 24)
    box(roomSet, '#68463e', 8, 0, -15 + i * 2.7, 40, 0.005, 0.022)
  }
  const wall = group(roomSet, 0, 0.115, -3.39)
  box(wall, '#f3c299', 8, 4.76, -14.4, 28, 12, 0.32)
  box(wall, '#294f42', 8, 0.86, -14.06, 22, 2.4, 0.18)
  for (let i = 0; i < 4; i++) box(wall, '#64916d', 8, 0.012 + i * 0.545, -13.952, 22, 0.013, 0.012)
  for (let i = -1; i < 32; i++) box(wall, '#71916e', i * 0.553, 1.02, -13.95, 0.016, 2.04, 0.012)
  box(wall, wood, 8, 2.08, -13.91, 22, 0.152, 0.35)
  for (const x of [1.73, 6.41, 10.22, 14.58]) {
    box(wall, wood, x, 4.56, -13.944, 0.153, 12, 0.204)
  }
  for (const x of [3.95, 12.37]) {
    box(wall, '#5d3525', x, x < 8 ? 2.74 : 3.13, -13.93, 2.44, 1.81, 0.24)
    box(wall, '#ffe2ab', x, x < 8 ? 2.74 : 3.13, -13.797, 2.23, 1.61, 0.034)
    for (let i = 0; i < 3; i++) {
      const pl = group(wall, x + (i - 1) * 0.52, (x < 8 ? 2.53 : 3.08) + 0.15 * sin(i * 2), -13.678)
      pl.rotation.z = x < 8 ? -0.65 : 0.55
      gem(pl, x < 8 ? '#d9351c' : '#719b26', 0, 0, 0, 0.24, 0.566, 0.091)
      gem(pl, '#456221', 0, 0.372, 0, 0.117, 0.232, 0.078)
    }
  }
  const shop = sign(wall, '火锅屁王', 8.27, 3.719, -13.81, 3.28, 0.941, '#6c221b')
  for (const x of [1.25, 5.95, 10.64, 14.93]) lantern(roomSet, x, -10.65, 5.207)

  const row = group(hall, 0, 0, rowDepth)
  const furniture = group(row)
  // 05 replaces the regular guest only in the three-seat match.
  const regular = group(row)
  const fifthTag = group(row, backgroundSeats[1], 1.255, seatZ + 0.85)
  fifthTag.rotation.x = -0.16
  box(fifthTag, '#512919', 0, 0, 0, 0.906, 0.558, 0.066)
  sign(fifthTag, '05', 0, 0, 0.038, 0.868, 0.534, '#653987')
  const belt = backConveyor(row)
  // The wall counter has a lip for individual pots and a dark wood foot rail.
  box(furniture, '#793823', 8, 0.784, -14.19, 19.5, 1.56, 4.024)
  box(furniture, '#542c22', 8, 0.154, -12.106, 19.5, 0.205, 0.149)
  box(furniture, '#aa592f', 8, 1.539, -14.364, 21, 0.209, 4.92)
  box(furniture, '#ba804b', 8, 1.674, -14.364, 21, 0.087, 4.92)
  box(furniture, '#ffa969', 8, 1.594, -11.89, 19.5, 0.045, 0.056)
  for (let i = 0; i < 16; i++) {
    box(furniture, '#642f23', -0.8 + i * 1.194, 0.821, -12.169, 0.033, 1.177, 0.032)
  }
  for (const [x, look, color] of [
    [backgroundSeats[0], 'silver', '#dc6b39'],
    [seatX, 'crop', '#108f9e'],
    [backgroundSeats[1], 'bun', '#599473'],
    [backgroundSeats[2], 'roundSpecs', '#4c668c'],
    [backgroundSeats[3], 'bob', '#c06651'],
  ] as const) {
    const z = seatZ
    const chair = group(furniture, x, 0, z)
    const legSet = x === backgroundSeats[1] ? group(regular, x, 0, z) : chair
    const competitor = look === 'crop'
    for (const s of [-1, 1]) {
      box(chair, '#50251d', s * 0.57, 0.729, 0.526, 0.112, 1.453, 0.122)
      box(chair, '#50251d', s * 0.57, 0.343, -0.422, 0.115, 0.682, 0.122)
    }
    bevel(chair, '#8e2921', 0, 0.714, 0, 1.452, 0.261, 1.19)
    for (const s of [-1, 1]) {
      if (competitor) continue
      const leg = s * 0.326
      bevel(legSet, '#44313a', leg, 0.931, -0.422, 0.462, 0.39, 1.04)
      bevel(legSet, '#40313b', leg, 0.54, -0.708, 0.403, 0.932, 0.435)
      bevel(legSet, '#322126', leg, 0.141, -0.795, 0.432, 0.276, 0.688)
    }
    shadow(row, x, 0.019, z, 0.88, 0.67)
    bevel(chair, '#6b281c', 0, 1.229, 0.693, 1.512, 0.719, 0.162)
    bevel(chair, '#a73725', 0, 1.239, 0.773, 1.353, 0.553, 0.09)
    for (const s of [-1, 1]) gem(chair, '#d89744', s * 0.538, 1.236, 0.822, 0.047, 0.047, 0.021)
    cyl(furniture, '#503530', x, 1.829, -12.174, 0.396, 0.217, 0.315)
    cyl(furniture, '#e5af7e', x, 1.951, -12.174, 0.419, 0.036)
    cyl(furniture, '#c73d1b', x, 1.975, -12.174, 0.36, 0.022)
    cyl(furniture, cream, x - 0.671, 1.832, -12.157, 0.179, 0.214, 0.103)
    if (competitor) {
      const tag = group(chair, 0, 1.255, 0.85)
      tag.rotation.x = -0.16
      box(tag, '#512919', 0, 0, 0, 0.906, 0.558, 0.066)
      sign(tag, '04', 0, 0, 0.038, 0.868, 0.534, '#076369')
    } else guests.push(diner(x === backgroundSeats[1] ? regular : row, x, z, color, look))
  }
  batch(furniture)
  batch(roomSet)
  const g = group(scene)
  g.scale.x = 1.16
  g.position.x = 8 * (1 - 1.16)
  // Counter, wood end and metal rails
  box(g, '#773d29', 8, 1.369, 2.7, 23, 2.738, 8.35)
  box(g, '#cc8d51', 8, 2.753, 2.9, 22, 0.099, 8.67)
  for (let i = 0; i < 13; i++) box(g, '#ac693b', 8, 2.804, -1.25 + i * 0.747, 22, 0.003, 0.022)
  box(g, '#773a26', 8, 2.6, -1.51, 22, 0.52, 0.21)
  bevel(g, '#efe0c8', 5.04, 2.849, 0.298, 13, 0.098, 3.515, 0.025)
  const num = group(g, 7.035, 3.3, -0.672)
  num.rotation.x = -0.247
  num.rotation.y = -0.23
  box(num, '#663f24', 0, 0, 0, 0.864, 0.733, 0.119)
  sign(num, '03', 0, 0, 0.061, 0.828, 0.701, '#972e1c')
  cyl(g, cream, 1.23, 3.139, -0.318, 0.455, 0.453, 0.276)
  cyl(g, '#b74516', 1.23, 3.373, -0.318, 0.369, 0.014)
  const hotpot = group(g, 4.342, 2.907, -0.554)
  hotpot.scale.y = 1.16
  shadow(hotpot, 0, 0.008, 0, 1.864, 1.49)
  hotpot.scale.z = 0.879
  cyl(hotpot, '#94817b', 0, 0.248, 0, 1.652, 0.492, 1.5, 26)
  cyl(hotpot, '#60483e', 0, 0.094, 0, 1.562, 0.107, 1.543, 26)
  cyl(hotpot, '#ffe5bc', 0, 0.491, 0, 1.682, 0.085, 1.67, 26)
  cyl(hotpot, '#6f3a24', 0, 0.536, 0, 1.552, 0.015, 1.55, 26)
  for (const s of [-1, 1]) {
    bevel(hotpot, '#bd9881', s * 1.742, 0.412, 0, 0.555, 0.178, 0.625)
    bevel(hotpot, '#634335', s * 1.776, 0.476, 0, 0.298, 0.074, 0.338)
    const soup = mesh(
      hotpot,
      new T.CircleGeometry(1.509, 24, s < 0 ? PI / 2 : -PI / 2, PI),
      s < 0 ? '#d33112' : '#ffce77',
      0,
      0.55,
      0,
    )
    soup.rotation.x = -PI / 2
  }
  box(hotpot, '#d3b695', 0, 0.534, 0, 0.09, 0.19, 3.05)
  for (let i = 0; i < 18; i++) {
    const a = PI * 0.15 + i * 2.4,
      r = 0.57 + (i % 3) * 0.338,
      x = cos(a) * r,
      z = sin(a) * r
    if (x < 0)
      gem(hotpot, i % 3 ? '#fe4a0f' : '#8c140d', x, 0.608, z, 0.22, 0.102, 0.107).rotation.y = a
    else if (i % 2 === 0) bevel(hotpot, '#fff0c1', x, 0.633, z, 0.364, 0.266, 0.39).rotation.y = a
    else gem(hotpot, '#779b28', x, 0.625, z, 0.14, 0.08, 0.157)
  }
  batch(g)
  const puffs = Array.from({ length: 10 }, (_, i) => {
    const puff = gem(scene, '#fff', 0, 0, 0, 1, 1, 1)
    puff.material = new T.MeshBasicMaterial({
      color: 0xfff5df,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    })
    return puff
  })
  return (game: Game, menu = false) => {
    shop.visible = !menu
    const t = game.clock
    fifthTag.visible = game.match.mode === 'royale'
    regular.visible = !fifthTag.visible
    belt(t)
    guests.forEach((update) => update(game))
    puffs.forEach((v, i) => {
      const u = (t * 0.57 + i * 0.277) % 1
      v.position.set(
        3.69 + sin(i * 18) * 1.05 + cos(u * 5 + i) * 0.16,
        3.53 + u * 1.44,
        -0.18 + cos(i) * 0.63,
      )
      v.scale.set(0.108 + u * 0.197, 0.16 + u * 0.35, 0.105)
      ;(v.material as T.MeshBasicMaterial).opacity = 0.148 * sin(PI * u)
    })
  }
}
