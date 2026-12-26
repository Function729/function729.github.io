import { portrait, complexion, jersey, sleeve, apron, forearm, type Look } from './portraits.ts'
import { Game, check, escortTime } from '../core/game.ts'
import { bar, batch, bevel, box, clamp, cyl, gem, group, mix, shadow, type Obj } from './mesh.ts'
const hair = '#281f24',
  ink = '#291b21',
  skin = complexion('regular'),
  white = '#ffefd5',
  red = '#c83424'
const { sin, PI } = Math

export function turnAngle(elapsed: number) {
  const u = clamp((elapsed - check.brake) / check.snap)
  return u * u
}

export function head(g: Obj, size: number, look: Look) {
  const root = group(g),
    base = group(root)
  const player = look === 'regular'
  // Scale the entire rig together so eyelids, glasses and the cap keep their fit.
  root.scale.set(size * (look === 'captain' ? 0.805 : player ? 0.85 : 0.87), size, size * 0.935)
  portrait(base, look)
  batch(base)
  const eyes = group(root, 0, 0.025, 0.741)
  const brows: Obj[] = [],
    pupils: Obj[] = []
  for (const s of [-1, 1]) {
    bevel(eyes, white, s * 0.321, 0, 0, 0.415, 0.184, 0.032, 0.24)
    box(eyes, ink, s * 0.321, 0.084, 0.015, 0.414, 0.028, 0.022)
    const iris = group(eyes, s * 0.321, 0, 0.034)
    bevel(iris, ink, 0, 0, 0, 0.135, 0.17, 0.036, 0.235)
    if (player) gem(iris, '!#fff6dc', 0.026, 0.028, 0.021, 0.022, 0.021, 0.014)
    pupils.push(iris)
    brows.push(bevel(root, ink, s * 0.33, 0.235, 0.759, 0.451, player ? 0.092 : 0.08, 0.05, 0.24))
  }
  const mouth = box(root, ink, 0.07, -0.343, 0.735, 0.233, 0.041, 0.027)
  const drop = group(root, -0.681, -0.072, 0.705)
  const lip = group(root, 0, -0.351, 0.753)
  gem(drop, '#5bbce9', 0, 0, 0, 0.061, 0.092, 0.057)
  cyl(drop, '#80daff', 0, 0.085, 0, 0.004, 0.17, 0.052, 6)
  drop.visible = false
  function move(t: number, side: number, worry: number, blink = true) {
    eyes.scale.y = blink && t % 3.87 < 0.108 ? 0.09 : 1
    for (let i = 0; i < 2; i++) {
      const s = i * 2 - 1
      pupils[i].position.x = s * 0.321 + side * 0.121
      brows[i].rotation.z = s * (0.11 + 0.17 * worry)
      brows[i].position.y = 0.235 + s * worry * 0.047
    }
    mouth.rotation.z = -worry * 0.16
    mouth.scale.x = 0.233 * (1 + worry * 0.46)
    lip.position.y = -0.351 + 0.012 * sin(t * 36)
    lip.scale.y = 1 + 0.21 * sin(t * 31)
    drop.visible = player && worry > 0.58
    drop.position.y = -0.09 - worry * 0.067 + 0.029 * sin(t * 4)
  }
  const squeeze = group(root)
  const dismayed = group(root)
  const cheeks = group(root)
  for (const s of [-1, 1]) {
    for (const dy of [-1, 1])
      bar(
        squeeze,
        ink,
        [s * 0.486, 0.043 + dy * 0.148, 0.758],
        [s * 0.158, 0.024, 0.758],
        0.066,
        0.045,
      )
    bar(dismayed, ink, [s * 0.462, -0.039, 0.763], [s * 0.204, 0.143, 0.763], 0.083, 0.044)
    for (let i = 0; i < 3; i++)
      box(
        cheeks,
        '#db6149',
        s * (0.316 + 0.079 * i),
        -0.17,
        0.745,
        0.031,
        0.101,
        0.027,
      ).rotation.z = -0.42
  }
  // Keep the worried eyes, but let the tightly pressed lip quiver on its own.
  const bends = [-0.038, 0.033, -0.019, 0.034, -0.041]
  for (let i = 0; i < bends.length; i++) {
    const x = (i - 2) * 0.119
    gem(lip, ink, x, bends[i], 0, 0.035, 0.035, 0.02)
    if (i) bar(lip, ink, [x - 0.119, bends[i - 1], 0], [x, bends[i], 0], 0.066, 0.03)
  }
  for (const part of [squeeze, dismayed, lip, cheeks]) {
    batch(part)
    part.visible = false
  }
  function emote(expression: Game['face']) {
    squeeze.visible = expression === 'squeeze'
    dismayed.visible = expression === 'dismayed'
    lip.visible = dismayed.visible
    cheeks.visible = player && expression !== 'normal'
    eyes.visible = expression === 'normal'
    mouth.visible = !dismayed.visible
    for (const b of brows) b.visible = eyes.visible
    if (dismayed.visible) drop.visible = true
  }
  function react(mood: Game['air']['mood'], watching: boolean) {
    const stern = mood === 'stern'
    const doubtful = mood === 'doubt'
    eyes.scale.y *= stern ? 0.58 : doubtful ? 0.76 : 1
    brows[0].position.y = doubtful ? 0.37 : stern ? 0.152 : 0.227
    brows[1].position.y = doubtful ? 0.15 : stern ? 0.152 : 0.227
    brows[0].rotation.z = stern ? -0.47 : doubtful ? 0.26 : -0.075
    brows[1].rotation.z = stern ? 0.47 : doubtful ? 0.27 : 0.074
    mouth.scale.x = stern ? 0.477 : doubtful ? 0.17 : 0.257
    mouth.scale.y = doubtful ? 0.135 : stern ? 0.078 : 0.048
    mouth.rotation.z = doubtful ? -0.24 : 0
    cheeks.visible = stern && watching
  }
  return { root, move, mouth, emote, react }
}

export function createPlayer(parent: Obj) {
  const seat = group(parent, 8 + (3.72 - 8) * 1.16, 0, -2.14)
  seat.scale.setScalar(1.16)
  bevel(seat, '#862a22', 0, 2.77, -1, 3.36, 2.45, 0.71)
  const body = group(seat, 0, 2.65, 0),
    torso = group(body)
  jersey(torso)
  cyl(torso, skin, 0, 2.505, 0.05, 0.536, 0.535)
  const face = head(body, 1.253, 'regular')
  face.root.position.set(0.03, 3.534, 0.03)
  const arm = group(body, -1.23, 1.94, 0.04)
  sleeve(arm, -0.43, -0.956, 0.086, 0.557, -0.42)
  forearm(arm, skin, [-0.375, -0.756, 0.043], [-0.51, -1.34, 0.46], 0.696)
  const elbow = group(arm, -0.51, -1.35, 0.51)
  forearm(elbow, skin, [0, 0, 0], [0.524, 0.86, 0.898], 0.635)
  const grip = group(elbow, 0.56, 0.91, 0.94)
  bevel(grip, skin, -0.02, 0, 0, 0.68, 0.622, 0.593, 0.212)
  for (let i = 0; i < 3; i++)
    bevel(
      grip,
      skin,
      0.123 - i * 0.038,
      0.084 - 0.153 * i,
      0.274,
      0.468 - i * 0.039,
      0.172,
      0.202,
    ).rotation.z = -0.183
  bevel(grip, '#ffc794', 0.095, 0.24, 0.286, 0.55, 0.211, 0.259, 0.234).rotation.z = -0.331
  for (let i = 0; i < 2; i++)
    bar(
      grip,
      hair,
      [-0.582, 0.377 + i * 0.164, 0.063 + i * 0.143],
      [1.74, -0.27 + i * 0.043, 0.39 + i * 0.06],
      0.049,
    )
  const bite = group(grip, 1.74, -0.27, 0.4)
  const yam = group(grip, 1.74, -0.28, 0.4)
  gem(yam, '#9b3862', 0, -0.071, 0, 0.243, 0.23, 0.21)
  cyl(yam, '#ffb03d', 0, -0.07, 0.145, 0.154, 0.052).rotation.x = 1.48
  const tea = group(grip, 1.69, -0.21, 0.38)
  cyl(tea, '#862a3c', 0, -0.1, 0, 0.226, 0.516, 0.182)
  cyl(tea, '#ffdfaf', 0, 0.17, 0, 0.232, 0.053)
  box(bite, '#df503c', 0, -0.35, 0, 0.29, 0.715, 0.073).rotation.z = 0.1
  box(bite, '#ffe0ae', 0.052, -0.35, 0.04, 0.048, 0.713, 0.015).rotation.z = 0.15
  sleeve(torso, 1.619, 1.054, 0.064, 0.563, 0.44)
  forearm(torso, skin, [1.567, 1.243, 0.108], [1.841, 0.453, 0.561], 0.72)
  forearm(torso, skin, [1.842, 0.513, 0.55], [1.08, 0.549, 0.62], 0.65)
  batch(torso)
  return (g: Game, menu = false) => {
    const t = g.clock,
      danger = g.heat,
      check = g.looking || g.turning || g.phase === 'caught'
    const teaser = menu && t % 5.6 > 3.8 && t % 5.6 < 4.65
    const nibble = sin(PI * clamp((menu ? (t % 5.6) - 1.6 : g.sinceMeal) / 0.66))
    const jitter = g.holding ? 0.016 * (1 + danger) * sin(t * 38) : 0
    body.rotation.z = 0.013 * sin(t * 1.72) + jitter + (g.holding ? -0.064 : 0)
    body.position.y = 2.61 + 0.026 * sin(t * 2.7) - 0.14 * Number(g.holding)
    body.rotation.y = 0.108 + 0.065 * Number(check)
    face.root.rotation.y = 0.15 + (check ? 0.26 : 0) + 0.07 * sin(t * 1.24)
    face.root.rotation.x = 0.066 + 0.162 * nibble + 0.04 * sin(t * 2.1)
    face.root.rotation.z = g.holding ? -0.083 : g.stuffed > 0 ? 0.086 : check ? -0.035 : 0.037
    face.move(t + 1, check || g.holding ? 1 : 0.75 * sin(t * 1.7), g.tense || menu ? 1 : 0.32)
    face.emote(teaser ? 'squeeze' : g.face)
    face.mouth.scale.y = 0.043 * (1 + nibble * 3 + (g.holding ? 1.5 : 0))
    arm.rotation.z = -0.07 * nibble
    elbow.rotation.z = 0.45 * nibble + (check ? 0.03 : 0.054 * sin(t * 2.3))
    elbow.position.y = -1.155 + nibble * 0.68
    elbow.position.x = -0.51 + 0.14 * nibble
    elbow.position.z = 0.51 - 0.24 * nibble
    bite.visible = (g.lastMeal === 1 && g.sinceMeal < 0.34) || g.sinceMeal > 1.3
    yam.visible = g.lastMeal === 0 && g.sinceMeal < 0.34
    tea.visible = g.lastMeal === 2 && g.sinceMeal < 0.55
    tea.rotation.z = -0.42 * elbow.rotation.z
    bite.rotation.z = 0.07 * sin(t * 3) - elbow.rotation.z
  }
}

export function createWaiter(parent: Obj) {
  const skin = complexion('captain')
  const root = group(parent, 11, 0, -9.24)
  const actor = group(root),
    torso = group(actor, 0, 2.05, 0)
  actor.scale.setScalar(0.91)
  shadow(root, 0, 0.016, 0, 1.12, 0.52)
  bevel(torso, white, 0, 0.96, 0, 1.42, 1.83, 0.87)
  cyl(torso, skin, 0, 1.98, 0, 0.32, 0.41)
  bevel(torso, red, 0, 0.8, 0.41, 1.11, 1.31, 0.15)
  for (const s of [-1, 1]) {
    bar(torso, red, [s * 0.43, 1.36, 0.485], [s * 0.54, 1.86, 0.183], 0.115, 0.107)
    bevel(torso, white, s * 0.784, 1.29, 0, 0.53, 0.97, 0.72).rotation.z = s * 0.16
  }
  bevel(torso, '#a32a20', 0, 0.16, 0, 1.6, 0.24, 1.05)
  bevel(torso, red, 0, -0.3, 0.46, 1.52, 1.08, 0.16)
  box(torso, '#ffd880', 0.24, 1.13, 0.495, 0.39, 0.16, 0.035)
  bar(torso, skin, [-0.83, 0.96, 0], [-0.84, 0.045, 0.41], 0.34)
  bevel(torso, skin, -0.84, 0.03, 0.41, 0.42, 0.48, 0.42)
  bar(torso, skin, [0.846, 0.98, 0.14], [0.88, 0.75, 0.32], 0.32)
  bar(torso, skin, [0.88, 0.76, 0.32], [0.69, 0.95, 1.25], 0.32)
  bevel(torso, skin, 0.7, 0.95, 1.32, 0.42, 0.3, 0.49)
  cyl(torso, '#592920', 0.63, 1.15, 1.36, 0.88, 0.097)
  cyl(torso, '#db943f', 0.63, 1.213, 1.36, 0.895, 0.044)
  for (const x of [0.28, 0.96]) {
    cyl(torso, white, x, 1.39, 1.36, 0.328, 0.318, 0.188)
    cyl(torso, '#ba4b16', x, 1.555, 1.36, 0.27, 0.019)
    gem(torso, '#6e9a2c', x, 1.6, 1.4, 0.24, 0.13, 0.16)
  }
  apron(torso)
  batch(torso)
  const face = head(actor, 0.794, 'captain')
  face.root.position.set(0, 4.76, 0.04)
  const legs = [-1, 1].map((s) => {
    const leg = group(actor, s * 0.379, 2.085, 0)
    bevel(leg, hair, 0, -0.94, 0, 0.599, 2.034, 0.666)
    bevel(leg, '#221b19', 0, -1.93, 0.155, 0.61, 0.302, 1.05)
    return leg
  })
  return (g: Game) => {
    const t = g.clock,
      p = g.patrol,
      first = !g.round
    const leaving = !first && p < g.stopAt * 0.46
    root.visible =
      g.phase !== 'won' &&
      !g.carrying &&
      !(
        leaving &&
        g.match.rivals.some((id) => {
          const age = g.rivals[id].departure
          return age >= 0 && age < escortTime + 3
        })
      )
    if (!root.visible) return
    const rear = g.target !== 3
    const distracted = g.visitor?.distracted
    const facing = g.target === 5 ? -2.95 : rear ? -2.29 : -0.36
    const still = g.turn >= 0
    const ready = g.waiting
    const direction = distracted ? -1 : first || leaving ? 1 : -1
    const x = first
      ? mix(8.92, 10.95, p / g.stopAt)
      : leaving
        ? mix(10.95, 18.42, p / (g.stopAt * 0.46))
        : mix(18.42, 10.95, (p / g.stopAt - 0.46) / 0.54)
    root.position.x = distracted ? mix(x, 13.43, sin((PI * (g.visitor?.elapsed ?? 0)) / 1.75)) : x
    const profile = direction * 1.314
    const windup = g.turning ? sin(PI * clamp(g.turn / check.brake)) : 0
    const swung = turnAngle(g.turn)
    const shoulder = clamp((g.turn - check.brake * 0.46) / (check.brake * 0.54 + check.snap))
    const turnAway = leaving ? clamp(p / 0.24) : 1
    const walking = !ready && !still && !distracted
    actor.rotation.y = leaving
      ? mix(rear ? facing + 0.24 : -0.02, rear ? profile - 2 * PI : profile, turnAway)
      : mix(profile, rear ? facing + 0.26 : first ? 0.24 : -0.18, shoulder)
    const gait = ready ? 0.37 : still || distracted ? 0.13 : sin(t * 6.96) * 0.515
    legs[0].rotation.x = gait
    legs[1].rotation.x = -gait
    actor.position.y = (walking ? 0.063 * Math.abs(sin(t * 6.96)) : 0) - windup * 0.137
    torso.rotation.z = direction * windup * 0.109
    torso.rotation.x = -windup * 0.08
    // In world space: full side profile, a double take and a quick turn to the table.
    const gaze = leaving
      ? mix(facing, rear ? profile - 2 * PI : profile, turnAway)
      : mix(profile, facing, swung)
    face.root.rotation.y = gaze - actor.rotation.y
    face.root.rotation.z = still ? -windup * 0.22 - 0.083 * swung : 0.044 * sin(t * 3)
    face.root.rotation.x = 0.005 + swung * 0.045 - windup * 0.175
    const mood = g.inspectorAir.mood
    face.move(t + 0.54, still ? -1 : direction * 0.57, still ? 0.56 : 0.13, !still)
    face.react(mood, g.looking)
  }
}

// One glance per side with a short hold. Offset both the start and the period
// per diner, so they do not all turn at once. The shoulders trail the eyes.
export function glance(time: number, x: number, sniff: number) {
  const half = 3.18 + 0.41 * sin(x * 2.83)
  const elapsed = time + x * 1.35
  const side = Math.floor(elapsed / half) % 2 === 0 ? 1 : -1
  const beat = elapsed % half
  const ease = (v: number) => {
    const u = clamp(v)
    return u * u * (3 - 2 * u)
  }
  const towardsAisle = x < 6 ? -1 : 1
  function pose(delay: number) {
    const t = beat - delay
    const hold = 1.09 + sniff * (side === towardsAisle ? 0.96 : 0.39)
    const turn = ease(t / (0.46 - sniff * 0.128)) * (1 - ease((t - hold) / 0.564))
    const curious = side === towardsAisle ? 1 : 1 - 0.18 * sniff
    return side * turn * curious + towardsAisle * sniff * (1 - turn) * 0.358
  }
  return {
    shoulders: 0.081 * sin(elapsed * 1.17) + pose(0.144) * (0.374 + 0.285 * sniff),
    head: pose(0.031) * (1.15 + 0.146 * sniff) + sin(elapsed * 1.76) * 0.073,
    eyes: pose(0) * 0.932,
  }
}

export function diner(scene: Obj, x: number, z: number, color: string, look: Look) {
  const sensitive = look === 'silver'
  const fanGuest = look === 'bob' || look === 'bun'
  const skin = complexion(look)
  const seat = group(scene, x, 0.814, z)
  seat.scale.setScalar(0.874)
  seat.rotation.y = PI
  const pivot = group(seat)
  const root = group(pivot, 0, -0.75, 0)
  const body = group(root)
  bevel(body, color, 0, 1.54, 0, 1.43, 1.65, 1.03)
  cyl(body, skin, 0, 2.4, 0, 0.27, 0.4)
  const ribbon =
    look === 'silver'
      ? '#fbf2da'
      : look === 'cap'
        ? '#fff9ce'
        : look === 'bun'
          ? '#ba4237'
          : look === 'crop'
            ? '#d89f57'
            : look === 'roundSpecs'
              ? '#2a405a'
              : '#842445'
  cyl(body, ribbon, 0, 2.306, 0, 0.393, 0.147, 0.46)
  if (look === 'roundSpecs' || look === 'cap') {
    for (let i = 0; i < 2; i++)
      box(body, '#f3d9b8', 0, 1.793 + i * 0.135, -0.514, 1.239, 0.056, 0.028)
  }
  if (look === 'bun')
    for (const s of [-1, 1])
      bar(body, ribbon, [s * 0.354, 2.15, 0.402], [s * 0.263, 1.539, 0.527], 0.09)
  if (look === 'silver') bevel(body, '#ea8e49', 0, 1.93, -0.492, 1.256, 0.344, 0.063)
  if (look === 'bob')
    bar(body, '#743426', [-0.423, 2.174, -0.522], [0.471, 1.26, -0.528], 0.139, 0.047)
  const f = head(root, look === 'silver' ? 0.679 : look === 'bun' ? 0.584 : 0.628, look)
  f.root.position.y = 2.785
  for (const s of [-1, 1]) {
    const xx = s * 0.766
    bevel(body, color, xx, 1.93, 0, 0.535, 0.69, 0.74)
    bar(body, skin, [xx, 1.87, 0], [xx, 1.64, 0.75], 0.32)
  }
  batch(body)
  const hands = [-1, 1].map((s) => {
    const arm = group(root, 0.766 * s, 1.64, 0.75)
    const direction = arm.up.clone()
    const forearm = box(arm, skin, 0, 0, 0, 0.278, 1, 0.29)
    const palm = bevel(arm, skin, 0, 0, 0, 0.354, 0.38, 0.35)
    return (lift: number, wave: number) => {
      palm.position.set(
        -s * mix(0.27, 0.65, lift) + wave,
        mix(0.16, 1.01, lift),
        mix(0.33, -0.148, lift),
      )
      forearm.position.copy(palm.position).multiplyScalar(0.5)
      forearm.scale.y = palm.position.length()
      forearm.quaternion.setFromUnitVectors(arm.up, direction.copy(forearm.position).normalize())
    }
  })
  const onset = (sensitive ? 0.08 : fanGuest ? 0.23 : 0.17) + Math.abs(sin(x)) * 0.065
  return (g: Game) => {
    const t = g.clock + x,
      odor = g.roomAir.odor
    const sniff = clamp((odor - onset) * 5)
    const cover = clamp((odor - onset - 0.14) * 5)
    const recoil = clamp((odor - onset - 0.37) * 6)
    const turn = glance(g.clock, x, sniff)
    pivot.rotation.y = turn.shoulders
    f.root.rotation.y = turn.head
    f.root.rotation.z = 0.12 * sniff * sin(t * 3.1)
    f.root.rotation.x = 0.147 - 0.26 * recoil + 0.031 * sin(t * 2.4)
    f.move(t, turn.eyes, 0.2 + 0.78 * sniff)
    // Some recoil, some fan the air, the nearest diner uses both hands.
    f.emote(
      sensitive && recoil > 0.55 ? 'squeeze' : fanGuest && recoil > 0.74 ? 'dismayed' : 'normal',
    )
    pivot.rotation.x = -(fanGuest ? 0.119 : 0.183) * recoil
    pivot.rotation.z = fanGuest ? -0.079 * recoil : 0
    const fan = fanGuest ? cover * (0.8 + 0.22 * sin(t * 9)) : 0
    hands[0](sensitive ? recoil * 0.95 : fan, fanGuest ? fan * 0.49 * sin(t * 9) : 0)
    hands[1](fanGuest ? 0 : cover, 0)
  }
}
