import * as T from 'three'
import { type Game, escortTime } from '../core/game.ts'
import { exitAge } from './particles.ts'
import { personalities, type Personality } from '../core/neighbors.ts'
import { entrance, shirtColor, rowDepth, seatX, seatZ, backgroundSeats } from './seats.ts'
import { head, glance } from './actors.ts'
import { apron, complexion, type Look } from './portraits.ts'
import {
  bar,
  batch,
  bevel,
  box,
  clamp,
  cyl,
  gem,
  group,
  mix,
  shadow,
  sign,
  type Obj,
} from './mesh.ts'

const { sin, PI } = Math
const red = '#c83424',
  white = '#ffefd5'
type Point = [number, number, number]
function smooth(n: number) {
  const u = clamp(n)
  return u * u * (3 - 2 * u)
}

// Hands and elbows are positioned in the torso frame. Sleeves follow the upper arm.
function limb(parent: Obj, color: string | T.Material, width: number) {
  const part = bevel(parent, color, 0, 0, 0, width, 1, width)
  const delta = new T.Vector3(),
    up = new T.Vector3(0, 1, 0)
  return (a: Point, b: Point) => {
    delta.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    part.scale.y = delta.length() + 0.12
    part.position.set(...a).addScaledVector(delta, 0.5)
    part.quaternion.setFromUnitVectors(up, delta.normalize())
  }
}
function figure(parent: Obj, look: Look, shirt: string, size: number, table?: 4 | 5) {
  const staff = look === 'captain',
    competitor = table !== undefined,
    skin = complexion(look)
  const root = group(parent),
    body = group(root),
    clothes = group(body)
  root.scale.setScalar(size)
  const shade = shadow(parent, 0, 0.015, 0, 1.02, 0.53)
  // Don't recolor a material shared with other guests. Keep only the changeable
  // torso and sleeves outside the static trim batch.
  const fabric = competitor
    ? new T.MeshLambertMaterial({ color: shirt, flatShading: true })
    : undefined
  bevel(fabric ? body : clothes, fabric ?? shirt, 0, 0.932, 0, 1.44, 1.846, 0.918)
  cyl(clothes, skin, 0, 1.92, 0, 0.34, 0.42)
  cyl(clothes, staff ? white : competitor ? '#ffe098' : '#4c2b34', 0, 1.825, 0, 0.46, 0.143, 0.482)
  if (staff) {
    for (const s of [-1, 1])
      bar(clothes, red, [s * 0.43, 1.36, 0.492], [s * 0.54, 1.86, 0.183], 0.116)
    bevel(clothes, red, 0, 0.81, 0.464, 1.11, 1.31, 0.112)
    bevel(clothes, '#902620', 0, 0.16, 0, 1.57, 0.22, 1.02)
    bevel(clothes, red, 0, -0.28, 0.47, 1.52, 1.08, 0.15)
    apron(clothes)
  } else if (competitor) {
    for (const s of [-1, 1])
      bar(clothes, '#ffe098', [s * 0.4, 1.73, 0.374], [s * 0.086, 1.375, 0.468], 0.096)
    const trim = table === 4 ? '#076369' : '#653987'
    box(clothes, trim, 0, 0.34, 0.46, 1.33, 0.112, 0.024)
    sign(clothes, '0' + table, 0, 0.932, 0.47, 0.765, 0.536, trim)
  } else {
    bar(clothes, '#412f34', [0.589, 1.789, 0.41], [-0.614, 0.29, 0.465], 0.135, 0.099)
    bevel(clothes, '#63352b', -0.59, 0.273, 0.439, 0.96, 0.705, 0.355)
    bevel(clothes, '#f3bf60', -0.59, 0.36, 0.625, 0.142, 0.142, 0.095)
  }
  batch(clothes)
  const face = head(body, staff ? 0.79 : 0.855, look)
  face.root.position.set(0, 2.565, 0.03)
  const arms = [-1, 1].map((s) => {
    const upper = limb(body, fabric ?? shirt, 0.546),
      fore = limb(body, skin, 0.355)
    const hand = group(body)
    bevel(hand, skin, 0, 0, 0, 0.429, 0.449, 0.447)
    return {
      hand,
      pose: (elbow: Point, palm: Point) => {
        upper([s * 0.718, 1.545, 0], elbow)
        fore(elbow, palm)
        hand.position.set(...palm)
      },
    }
  })
  const legs = [-1, 1].map((s) => {
    const leg = group(root, s * 0.36, 0.098, 0)
    const knee = competitor ? group(leg, 0, -0.98, 0) : leg
    const shoeY = competitor ? -0.896 : -1.876
    if (competitor) {
      bevel(leg, '#334456', 0, -0.48, 0, 0.61, 1.08, 0.634)
      bevel(knee, '#354554', 0, -0.401, 0, 0.555, 0.986, 0.557)
    } else bevel(leg, staff ? '#322329' : '#334456', 0, -0.927, 0, 0.624, 1.981, 0.659)
    bevel(knee, staff ? '#251d1c' : '#402729', 0, shoeY, 0.164, 0.632, 0.32, 1.035)
    box(knee, staff ? '#4d342d' : '#eecfa6', 0, shoeY - 0.142, 0.16, 0.592, 0.072, 0.946)
    batch(knee)
    return { leg, knee }
  })
  function place(x: number, y: number, z: number, angle: number, stride: number, standing = true) {
    root.position.set(x, y, z)
    root.rotation.y = angle
    shade.visible = standing && root.visible
    shade.position.set(x, 0.017, z)
    legs.forEach(({ leg, knee }, i) => {
      leg.rotation.z = 0
      if (competitor) knee.rotation.x = 0
      leg.visible = standing
      leg.rotation.x = i ? stride : -stride
    })
  }
  function show(visible: boolean) {
    root.visible = visible
    shade.visible = visible
  }
  return { root, body, face, arms, legs, place, show, fabric }
}

function neighborSeat(parent: Obj, id: 4 | 5) {
  const startX = id === 4 ? seatX : backgroundSeats[1]
  const offset = startX - seatX
  const guest = figure(parent, 'crop', shirtColor(0), 0.725, id)
  let current = 0
  const grip = group(guest.arms[0].hand)
  for (const s of [-1, 1])
    bar(grip, '#2d1f24', [-0.38, 0.125 + s * 0.07, -0.04], [0.69, -0.088 + s * 0.022, 0.11], 0.043)
  const portions = [group(grip), group(grip), group(guest.arms[0].hand)]
  gem(portions[0], '#952655', 0.71, -0.082, 0.13, 0.216, 0.228, 0.212)
  cyl(portions[0], '#ffb13b', 0.704, -0.085, 0.26, 0.139, 0.055).rotation.x = 1.48
  box(portions[1], '#e84b38', 0.71, -0.238, 0.137, 0.264, 0.44, 0.081)
  cyl(portions[2], '#872836', 0.194, 0.02, 0.177, 0.247, 0.521, 0.198)
  cyl(portions[2], '#fff4c9', 0.194, 0.275, 0.177, 0.261, 0.038)
  const holdPoint = new T.Vector3()
  const escorts = [-1, 1].map(() => figure(parent, 'captain', white, 0.925))
  return (g: Game, endTime: number) => {
    const b = g.rivals[id],
      t = g.clock + endTime,
      age = exitAge(g, id, endTime),
      carrying = age >= 0 && age < escortTime
    const entering = id === 4 && g.arrival > 0
    const enabled = g.match.rivals.includes(id)
    guest.show(enabled && (age < escortTime || entering))
    escorts.forEach((actor) => actor.show(carrying && age < escortTime))
    if (!enabled) return
    const outfit = id === 4 ? g.guestIndex : 1
    if (current !== outfit) {
      current = outfit
      guest.fabric!.color.set(shirtColor(current))
    }
    if (age >= escortTime && !entering) return
    const turn = glance(t, startX, clamp((g.roomAir.odor - 0.19) * 4))
    if (entering) {
      const p = entrance(g.arrival)
      grip.visible = false
      portions.forEach((item) => (item.visible = false))
      guest.root.scale.setScalar(0.725)
      guest.place(p.x, p.height, p.z, p.yaw + turn.shoulders * p.settle, 0)
      guest.face.move(t, mix(-0.45, turn.eyes, p.settle), 0.18)
      guest.face.emote('normal')
      guest.face.mouth.scale.y = 0.058
      guest.face.root.rotation.set(
        0.046 + 0.12 * p.turn,
        mix(-0.27 * p.turn, turn.head, p.settle),
        0.024 * p.step,
      )
      guest.body.rotation.x = 0.238 * sin(PI * p.lower)
      guest.body.rotation.z = mix(0.049 * p.step, 0.021 * sin(t * 3), p.settle)
      for (let i = 0; i < 2; i++) {
        const s = i * 2 - 1,
          swing = s * p.step
        const { leg, knee } = guest.legs[i]
        leg.rotation.x = mix(-0.415 * swing, -1.47, p.lower)
        knee.rotation.x = mix(0.31 * Math.max(0, -swing), 1.47, p.lower)
        guest.arms[i].pose(
          [
            s * mix(0.82, 0.982, p.lower),
            mix(0.79, 1.039, p.lower),
            mix(-0.32 * swing, 0.514, p.lower),
          ],
          [
            s * mix(0.824, i ? 0.615 : 0.84, p.lower),
            mix(0.168, 1.478, p.lower),
            mix(0.221 - 0.627 * swing, 1.13, p.lower),
          ],
        )
      }
      return
    }
    const warned = g.target === id && (g.turning || g.looking)
    const bite = sin(PI * clamp(b.sinceMeal / 0.85))
    const lift = smooth((age - 0.23) / 0.512)
    const walk = clamp((age - 0.78) / (escortTime - 0.78))
    const bounce = Math.abs(sin(age * 9)) * 0.104
    const drift = offset * (1 - walk)
    const x = mix(seatX, 8.35, lift) + 11.46 * walk + drift
    const y = mix(0.8, 2.109, lift) + (carrying ? 0.29 * sin(lift * PI) + bounce * lift : 0)
    const alert = warned ? smooth(g.turn / 0.43) : b.out ? 1 : 0
    const rise = smooth((age - 0.115) / 0.574)
    const seatedAngle = PI + mix(turn.shoulders * (1 - bite), -0.61, alert)
    guest.root.scale.setScalar(mix(0.725, 0.927, lift))
    guest.place(
      x,
      y,
      mix(seatZ + rowDepth, -7.412, smooth((age - 0.401) / 0.43)),
      mix(seatedAngle, 0.13, rise),
      0,
      true,
    )
    guest.body.rotation.z = carrying
      ? -0.084 + 0.07 * sin(age * 9)
      : b.holding
        ? -0.134 + 0.035 * sin(t * 34)
        : 0.021 * sin(t * 3)
    guest.body.rotation.x = carrying ? -0.094 : bite * 0.058
    guest.face.root.rotation.y = mix(mix(turn.head * (1 - bite), -1.215, alert), -0.462, rise)
    guest.face.root.rotation.z = b.out ? 0.161 + 0.07 * sin(t * 5) : b.holding ? 0.105 : 0
    guest.face.root.rotation.x = b.out ? 0.134 : 0.046 + 0.175 * bite
    guest.face.move(t, warned ? -1 : turn.eyes, warned || b.holding ? 1 : 0.18)
    guest.face.emote(b.out || b.heat === 2 ? 'dismayed' : b.holding ? 'squeeze' : 'normal')
    guest.face.mouth.scale.y = 0.058 + 0.154 * bite
    grip.visible = !b.out && b.lastMeal !== 2
    portions.forEach((part, i) => {
      part.visible = !b.out && b.lastMeal === i && b.sinceMeal < 0.482
    })
    const reach = carrying ? smooth(age / 0.58) : 0
    for (let i = 0; i < 2; i++) {
      const s = i * 2 - 1,
        eat = i ? 0 : bite
      const hold = b.lastMeal === 2 ? 0.28 : 0.636
      guest.arms[i].pose(
        [
          s * mix(0.982, 1.105, reach),
          mix(1.039 + 0.432 * eat, 1.35, reach),
          mix(0.514, 0.155, reach),
        ],
        [
          s * mix(i ? 0.615 : mix(0.84, hold, eat), 1.767, reach),
          mix(1.478 + eat * 0.782, 1.515, reach),
          mix(1.13 - 0.405 * eat, 0.566, reach),
        ],
      )
      const { leg, knee } = guest.legs[i]
      leg.rotation.x = mix(-1.47, -0.688 + s * 0.377 * sin(t * 10), lift)
      leg.rotation.z = lift * (-0.306 + s * 0.17)
      knee.rotation.x = 1.47 * (1 - lift)
      if (!carrying) continue
      const helper = escorts[i]
      const gait = sin(age * 9 + s * 0.34)
      const close = smooth(age / 0.57)
      const sx = mix(i ? 10.95 : 4.246, 8.35 + s * 1.779, close) + 11.46 * walk + drift
      helper.place(
        sx,
        1.794 + 0.089 * Math.abs(gait),
        -7.958,
        mix(-s * 0.82, 0.212, close),
        0.464 * gait,
      )
      helper.face.root.rotation.y = mix(-s * 0.258, 0.523, close)
      helper.face.move(t, 1, 0.62)
      helper.face.react('stern', false)
      helper.arms[i].pose([s * 0.886, 0.865, 0.09], [s * 1.024, 0.271, 0.44 + s * gait * 0.452])
      // Keep the grasp attached while the diner flails and both escorts walk.
      holdPoint.set(s * 1.264, 1.247, 0.371)
      guest.body.localToWorld(holdPoint)
      helper.body.worldToLocal(holdPoint)
      const grasp = smooth((age - 0.42) / 0.31)
      helper.arms[1 - i].pose(
        [-s * 0.956, 0.917, 0.52],
        [
          mix(-s * 0.705, holdPoint.x, grasp),
          mix(1.284, holdPoint.y, grasp),
          mix(0.7, holdPoint.z, grasp),
        ],
      )
    }
  }
}

const travelers: Record<Personality, [Look, string]> = {
  shy: ['bun', '#7b507d'],
  complainer: ['bob', '#dd663e'],
  sleuth: ['roundSpecs', '#52744c'],
  doubter: ['cap', '#5b699a'],
}
function crossing(parent: Obj, kind: Personality) {
  const [look, shirt] = travelers[kind]
  const actor = figure(parent, look, shirt, 0.84)
  const phone = bevel(actor.arms[0].hand, '#302c37', 0.084, 0.244, -0.128, 0.126, 0.742, 0.398)
  return (g: Game) => {
    const v = g.visitor
    actor.show(v?.kind === kind)
    if (!v || v.kind !== kind) return
    const t = g.clock,
      shy = kind === 'shy',
      complaint = kind === 'complainer',
      detective = kind === 'sleuth'
    const wave = sin(t * 10),
      gait = v.stopped ? 0 : sin(t * (shy && v.reacting ? 10.3 : 7.8))
    const pose =
      smooth(v.elapsed / 0.217) *
      (shy ? 1 : smooth((v.stopped ? 1 : 0) + (detective ? 2.45 : 2.05) - v.elapsed))
    const turn = shy ? pose * 0.68 : pose
    actor.place(v.x, 1.64 + Math.abs(gait) * 0.082, -7.246, mix(-1.379, -0.148, turn), gait * 0.486)
    actor.body.rotation.x =
      v.reacting && shy ? 0.172 : !detective && !complaint && !shy ? 0.247 * pose : 0
    const glance = detective ? (v.pointed ? 0.57 : sin(t * 5) * 1.084) : complaint ? 0.733 : -0.162
    actor.face.root.rotation.y = pose * glance
    actor.face.root.rotation.x =
      pose * (shy ? -0.057 : detective ? 0.035 : complaint ? -0.216 : 0.51)
    actor.face.move(t, glance, pose)
    actor.face.emote(
      shy && pose > 0.5
        ? 'squeeze'
        : !complaint && !detective && pose > 0.5
          ? 'dismayed'
          : 'normal',
    )
    actor.face.mouth.scale.y = 0.047 + pose * (0.14 + wave * 0.072)
    phone.visible = shy && pose > 0.52
    for (let i = 0; i < 2; i++) {
      const s = i * 2 - 1
      let elbow: Point = [s * 0.791, 0.888, 0.435],
        palm: Point = [s * 0.34, 0.796, 0.778]
      if (shy) {
        elbow = [s * 1.036, 1.735, 0.613]
        palm = i ? [0.171, 2.428, 0.811] : [-0.904, 2.276, 0.368]
      } else if (complaint && i) {
        elbow = [1.196, 2.19, 0.155]
        palm = [1.241 + wave * 0.32, 3.126, 0.258]
      } else if (detective && i) {
        elbow = [0.836, 1.413, 0.765]
        palm = v.pointed ? [1.676, 1.882, 0.816] : [0.29, 2.015, 0.732]
      }
      actor.arms[i].pose(
        [
          mix(s * 0.849, elbow[0], pose),
          mix(0.772, elbow[1], pose),
          mix(gait * s * 0.283, elbow[2], pose),
        ],
        [
          mix(s * 0.854, palm[0], pose),
          mix(0.116, palm[1], pose),
          mix(0.146 + s * gait * 0.65, palm[2], pose),
        ],
      )
    }
  }
}

export function createAisle(parent: Obj) {
  const booth = neighborSeat(parent, 4)
  const fifth = neighborSeat(parent, 5)
  const passers = personalities.map((kind) => crossing(parent, kind))
  return (g: Game, endTime: number) => {
    booth(g, endTime)
    fifth(g, endTime)
    for (const update of passers) update(g)
  }
}
