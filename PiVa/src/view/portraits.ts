import * as T from 'three'
import { bar, bevel, box, cyl, gem, group, mesh, type Obj } from './mesh.ts'

// Static parts only. Facial movement and gameplay signals stay in actors.ts.
export type Look = 'regular' | 'captain' | 'silver' | 'bun' | 'roundSpecs' | 'bob' | 'crop' | 'cap'
const complexions: Record<Look, string> = {
  regular: '#ffc18b',
  captain: '#f0a879',
  silver: '#f0b887',
  bun: '#ffc19a',
  roundSpecs: '#dfa174',
  bob: '#ffd3a0',
  crop: '#d89160',
  cap: '#efb887',
}
export function complexion(look: Look) {
  return complexions[look]
}
type Slice = [height: number, rx: number, rz: number, x?: number, z?: number]
// Stack asymmetric rings to sculpt the jaw, crown, fringe and sleeves.
// Keeping a flat front on the central rings makes the mobile eyebrows legible.
function surface(parent: Obj, c: string, rings: Slice[], outline: number[][]) {
  const n = outline.length,
    pts: number[] = [],
    tri: number[] = []
  for (const [height, w, d, x = 0, z = 0] of rings) {
    for (const [a, b] of outline) pts.push(x + w * a, height, z + d * b)
  }
  const last = (rings.length - 1) * n
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    for (let k = 0; k < last; k += n) tri.push(i + k, j + k, i + n + k, j + k, j + n + k, i + n + k)
    if (i > 0 && i < n - 1) tri.push(0, j, i, last, i + last, j + last)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  geo.setIndex(tri)
  const flat = geo.toNonIndexed()
  geo.dispose()
  flat.computeVertexNormals()
  return mesh(parent, flat, c, 0, 0, 0)
}
const contour = [
  [-0.61, 1],
  [0.61, 1],
  [0.876, 0.77],
  [1, 0.36],
  [1, -0.28],
  [0.82, -0.73],
  [0.49, -0.968],
  [-0.49, -0.968],
  [-0.82, -0.73],
  [-1, -0.28],
  [-1, 0.36],
  [-0.876, 0.77],
]
const oval = Array.from({ length: 12 }, (_, i) => [
  Math.sin((i * Math.PI) / 6),
  Math.cos((i * Math.PI) / 6),
])
export function cut(parent: Obj, color: string, rings: Slice[]) {
  return surface(parent, color, rings, oval)
}
function lock(parent: Obj, c: string, base: number[], ridge: number[], tip: number[]) {
  const [x, y, z, rx, rz] = base,
    [a, b, d, w, h] = ridge
  return cut(parent, c, [
    [tip[1], 0.017, 0.015, tip[0], tip[2]],
    [b, w, h, a, d],
    [y, rx, rz, x, z],
  ])
}
function eyespec(g: Obj, color: string, radius: number, round: boolean) {
  for (const s of [-1, 1]) {
    if (round) {
      const shape = new T.TorusGeometry(radius, 0.032, 5, 14)
      mesh(g, shape, color, s * 0.316, 0.006, 0.814)
    } else {
      for (const q of [-1, 1]) {
        box(g, color, s * 0.323, q * 0.185, 0.818, 0.556, 0.046, 0.048)
        box(g, color, s * 0.323 + q * 0.261, 0, 0.818, 0.043, 0.388, 0.048)
      }
    }
    bar(g, color, [s * 0.57, 0.04, 0.81], [s * 0.856, 0.063, 0.029], 0.044)
  }
  box(g, color, 0, 0.022, 0.808, 0.148, 0.053, 0.06)
}
function cap(g: Obj, c: string, trim: string) {
  const hat = group(g, 0, 0.609, -0.015)
  hat.rotation.x = -0.122
  cut(hat, c, [
    [0, 1.016, 1.016],
    [0.216, 0.992, 0.978],
    [0.415, 0.736, 0.724],
    [0.513, 0.456, 0.407],
    [0.55, 0.127, 0.126],
  ])
  cut(hat, trim, [
    [0.005, 1.023, 1.024],
    [0.072, 1.018, 1.019],
  ])
  // A projecting peak gives a readable direction even when the head is very small.
  const peak = group(hat, 0, 0.018, 0.848)
  peak.rotation.x = -0.011
  cyl(peak, '#5b2220', 0, -0.041, 0, 0.801, 0.066, 0.788, 16).scale.z = 0.801 * 0.591
  cyl(peak, c, 0, 0.009, 0, 0.828, 0.061, 0.814, 16).scale.z = 0.828 * 0.591
  cyl(hat, trim, 0, 0.572, 0, 0.116, 0.067)
  cyl(hat, trim, 0, 0.257, 0.974, 0.191, 0.049, 0.19, 12).rotation.x = Math.PI / 2
  // Tiny four-petal mark on the cap.
  for (const s of [-1, 1])
    for (const q of [-1, 1]) gem(hat, c, s * 0.059, 0.261 + q * 0.059, 1.014, 0.054, 0.054, 0.024)
}
export function portrait(base: Obj, look: Look) {
  const c = complexion(look)
  const main = look === 'regular',
    staff = look === 'captain',
    old = look === 'silver'
  const dark = main
    ? '#292330'
    : look === 'bun'
      ? '#39252a'
      : look === 'bob'
        ? '#7b382a'
        : old
          ? '#929093'
          : '#29212a'
  const accent = main ? '#433544' : look === 'bob' ? '#a65132' : old ? '#cac0ae' : '#402b2c'
  const wide = main || look === 'roundSpecs'
  const jaw = staff ? 0.425 : wide ? 0.519 : 0.492
  surface(
    base,
    c,
    [
      [-0.81, jaw * 0.67, 0.418, 0, 0.036],
      [-0.708, jaw, 0.578, 0, 0.04],
      [-0.492, wide ? 0.735 : 0.675, 0.704, 0, 0.018],
      [-0.206, wide ? 0.83 : 0.78, 0.733],
      [0.215, 0.848, 0.731],
      [0.523, 0.81, 0.659],
      [0.768, 0.61, 0.486],
      [0.832, 0.33, 0.31],
    ],
    contour,
  )
  for (const s of [-1, 1]) {
    const ear = group(base, s * 0.87, -0.104, 0.017)
    ear.rotation.z = -s * 0.19
    gem(ear, c, 0, 0, 0, 0.159, 0.229, 0.149)
    gem(ear, '#d78060', s * 0.044, 0.006, 0.104, 0.082, 0.135, 0.064)
    if (look === 'bun' || look === 'bob')
      gem(ear, look === 'bun' ? '#70c8ac' : '#f9ba45', s * 0.025, -0.191, 0, 0.083, 0.11, 0.086)
  }
  // Restrained nose and cheek colour, so the far eye remains visible at three quarters.
  gem(
    base,
    staff ? '#e7875e' : old ? '#d97c57' : '#f6a06b',
    0,
    -0.117,
    0.739,
    staff || old ? 0.124 : 0.082,
    staff ? 0.118 : 0.072,
    staff ? 0.135 : 0.073,
  )
  if (main) {
    gem(base, '#733935', -0.46, -0.291, 0.736, 0.028, 0.028, 0.018)
    gem(base, '#823523', -0.392, -0.275, 0.734, 0.017, 0.017, 0.013)
  }
  if (look === 'silver' || look === 'roundSpecs')
    eyespec(base, old ? '#503c33' : '#22242e', 0.251, old)
  if (staff || old) {
    for (const s of [-1, 1]) {
      const whisker = gem(
        base,
        old ? '#dad2c7' : '#392026',
        s * 0.106,
        -0.239,
        0.77,
        0.13,
        0.039,
        0.037,
      )
      whisker.rotation.z = -s * 0.245
    }
  }
  // A fitted occipital layer keeps the silhouettes continuous at profile.
  const hairBack = group(base, 0, 0, -0.22)
  surface(
    hairBack,
    dark,
    [
      [-0.52, 0.62, 0.44, 0, -0.035],
      [-0.22, 0.846, 0.585],
      [0.29, 0.89, 0.655],
      [0.693, 0.842, 0.689],
      [0.926, 0.522, 0.433],
    ],
    contour,
  )
  if (old) {
    for (const s of [-1, 1]) {
      gem(base, accent, s * 0.8, 0.192, 0.019, 0.182, 0.399, 0.52)
      gem(base, dark, s * 0.812, 0.07, 0.29, 0.109, 0.212, 0.201)
      gem(base, accent, s * 0.342, 0.79, -0.172, 0.311, 0.101, 0.34)
    }
    return
  }
  if (look === 'captain' || look === 'cap') {
    for (const s of [-1, 1]) {
      lock(
        base,
        dark,
        [s * 0.714, 0.649, 0.22, 0.186, 0.398],
        [s * 0.81, 0.264, 0.344, 0.083, 0.209],
        [s * 0.821, 0.023, 0.34],
      )
    }
    if (staff) cap(base, '#c63023', '#ffd27a')
    else {
      cut(base, '#376d6e', [
        [0.48, 1, 1],
        [0.875, 0.962, 0.95],
        [1.18, 0.655, 0.623],
        [1.229, 0.39, 0.41],
      ])
      cyl(base, '#5d9995', 0, 0.581, 0, 1.032, 0.3, 1.024)
      box(base, '#ffd7a3', -0.292, 0.589, 0.992, 0.262, 0.19, 0.054)
      gem(base, '#e5e3c9', -0.111, 1.267, -0.043, 0.238, 0.166, 0.216)
    }
    return
  }
  const crest = group(base)
  cut(crest, dark, [
    [0.458, 0.939, 0.894],
    [0.752, 0.963, 0.925],
    [0.97, 0.797, 0.803],
    [1.121, 0.427, 0.512, -0.132, -0.068],
    [1.143, 0.172, 0.34, -0.16, -0.108],
  ])
  if (main) {
    // Offset part and a wind-swept forelock rather than repeated blocks.
    lock(
      crest,
      '#342937',
      [-0.072, 1.176, 0.038, 0.449, 0.459],
      [-0.397, 0.88, 0.406, 0.634, 0.526],
      [-0.989, 0.541, 0.287],
    )
    lock(
      crest,
      '#392c39',
      [0.33, 1.07, 0.332, 0.286, 0.193],
      [0.042, 0.824, 0.746, 0.541, 0.269],
      [-0.475, 0.329, 0.762],
    )
    lock(
      crest,
      '#282330',
      [0.388, 0.965, 0.541, 0.223, 0.171],
      [0.299, 0.765, 0.753, 0.299, 0.209],
      [0.047, 0.434, 0.77],
    )
    lock(
      crest,
      '#302534',
      [0.526, 1.011, 0.302, 0.219, 0.221],
      [0.701, 0.73, 0.604, 0.292, 0.293],
      [0.871, 0.268, 0.53],
    )
    lock(
      crest,
      '#241f2a',
      [-0.444, 0.973, 0.461, 0.26, 0.29],
      [-0.669, 0.621, 0.597, 0.292, 0.307],
      [-0.708, 0.083, 0.463],
    )
    lock(
      crest,
      accent,
      [-0.285, 1.246, 0.112, 0.021, 0.022],
      [-0.094, 1.123, 0.192, 0.214, 0.212],
      [0.186, 0.97, 0.138],
    )
    lock(
      crest,
      '#342b40',
      [0.496, 1.309, -0.167, 0.024, 0.014],
      [0.154, 1.113, -0.085, 0.211, 0.167],
      [-0.092, 0.965, 0.026],
    )
    lock(
      crest,
      '#443347',
      [-0.372, 1.029, 0.559, 0.024, 0.022],
      [-0.567, 0.934, 0.816, 0.131, 0.039],
      [-0.819, 0.797, 0.742],
    )
    for (const s of [-1, 1])
      lock(
        crest,
        dark,
        [s * 0.71, 0.735, 0.132, 0.24, 0.341],
        [s * 0.784, 0.292, 0.33, 0.117, 0.204],
        [s * 0.795, 0.006, 0.33],
      )
  } else if (look === 'bun') {
    gem(crest, dark, 0.124, 1.261, -0.361, 0.531, 0.437, 0.498)
    cyl(crest, '#ca3940', 0.124, 1.07, -0.361, 0.377, 0.112)
    bar(crest, '#f8c46a', [-0.58, 1.02, -0.278], [0.717, 1.42, -0.398], 0.053)
    gem(crest, '#44ae96', 0.71, 1.42, -0.398, 0.108, 0.108, 0.108)
    for (const s of [-1, 1])
      lock(
        crest,
        dark,
        [s * 0.374, 1.02, 0.351, 0.353, 0.331],
        [s * 0.659, 0.646, 0.526, 0.296, 0.341],
        [s * 0.759, -0.28, 0.435],
      )
  } else if (look === 'bob') {
    // Let the bob fall over the nape when seen from behind.
    bevel(crest, dark, 0, -0.165, -0.467, 1.52, 1.342, 0.77, 0.202)
    for (const s of [-1, 1]) {
      bevel(crest, dark, s * 0.823, 0.021, 0.063, 0.361, 1.572, 1.024, 0.237)
      lock(
        crest,
        accent,
        [s * 0.214, 1.044, 0.419, 0.257, 0.311],
        [s * 0.42, 0.712, 0.668, 0.48, 0.276],
        [s * 0.748, 0.013, 0.59],
      )
    }
  } else {
    for (let i = -2; i <= 2; i++) {
      const clump = gem(
        crest,
        i % 2 ? dark : accent,
        i * 0.334,
        0.747 - 0.044 * Math.abs(i),
        0.548,
        0.351,
        0.32,
        0.373,
      )
      clump.rotation.z = -0.42
    }
  }
}

export function forearm(g: Obj, color: string, start: number[], end: number[], width: number) {
  const a = new T.Vector3(...start),
    b = new T.Vector3(...end)
  const d = b.clone().sub(a),
    h = d.length(),
    r = width * 0.5
  const joint = group(g, a.x, a.y, a.z)
  joint.quaternion.setFromUnitVectors(joint.up, d.normalize())
  cut(joint, color, [
    [-r * 0.87, r * 0.42, r * 0.42],
    [-r * 0.53, r * 0.836, r * 0.836],
    [0.052, r, r],
    [h * 0.79, r * 0.89, r * 0.91],
    [h, r * 0.828, r * 0.85],
  ])
}

// A chilli patch, sewn piping and cuffs keep the player's warm yellow silhouette recognisable.
export function jersey(g: Obj) {
  const teal = '#154c43',
    ivory = '#fff0bb'
  cut(g, '#f0ab28', [
    [0, 1.31, 0.745],
    [1.02, 1.389, 0.967],
    [1.77, 1.374, 0.893],
    [2.011, 1.253, 0.814],
    [2.245, 0.72, 0.612],
  ])
  const collar = group(g, 0, 2.262, 0.055)
  collar.rotation.x = 0.133
  cyl(collar, teal, 0, 0, 0, 0.756, 0.186, 0.816)
  cyl(collar, ivory, 0, 0.073, 0, 0.768, 0.044)

  const badge = group(g, 0.717, 1.543, 0.794)
  badge.rotation.y = 0.368
  badge.rotation.x = -0.114
  cyl(badge, teal, 0, 0, 0, 0.346, 0.05, 0.346, 12).rotation.x = Math.PI / 2
  cyl(badge, ivory, 0, 0, 0.037, 0.294, 0.047, 0.294, 12).rotation.x = Math.PI / 2
  const pepper = group(badge, 0, 0.024, 0.083)
  pepper.rotation.z = -0.67
  cut(pepper, '#cb321d', [
    [-0.228, 0.012, 0.014, -0.106, 0],
    [-0.123, 0.067, 0.042, -0.031, 0],
    [0.02, 0.11, 0.044, 0.023, 0],
    [0.133, 0.065, 0.037, 0.015, 0],
  ])
  bar(pepper, teal, [0.029, 0.121, 0], [-0.019, 0.211, 0], 0.052)
}
export function sleeve(parent: Obj, x: number, y: number, z: number, r: number, lean: number) {
  const cuff = group(parent, x, y, z)
  cuff.rotation.z = lean
  cut(cuff, '#f0ab28', [
    [-0.06, r * 0.99, r * 0.99],
    [0.39, r * 1.104, r * 1.104],
    [0.889, r * 0.952, r * 0.94],
    [1.12, r * 0.44, r * 0.41],
  ])
  cyl(cuff, '#154c43', 0, -0.042, 0, r * 1.024, 0.176, r * 1.023, 12)
  cyl(cuff, '#ffecb4', 0, 0.058, 0, r * 1.038, 0.052, r * 1.038, 12)
}
export function apron(g: Obj) {
  for (const s of [-1, 1]) {
    const fold = bevel(g, '#f7d8ac', s * 0.219, 1.716, 0.392, 0.345, 0.328, 0.116)
    fold.rotation.z = -s * 0.76
    gem(g, '#7f1a13', s * 0.138, 1.546, 0.518, 0.151, 0.116, 0.083)
    box(g, '#efae52', s * 0.539, 0.956, 0.491, 0.038, 0.837, 0.026)
  }
  gem(g, '#ce2517', 0, 1.523, 0.57, 0.084, 0.085, 0.081)
  box(g, '#922317', 0, -0.287, 0.572, 0.927, 0.418, 0.051)
  box(g, '#f1ab58', 0, -0.075, 0.61, 0.927, 0.048, 0.041)
  box(g, '#ffe7b0', 0.241, 1.127, 0.531, 0.263, 0.034, 0.045)
  const knot = group(g, 0, 0.187, -0.572)
  for (const s of [-1, 1]) {
    gem(knot, '#9b2518', s * 0.246, 0.006, 0, 0.273, 0.186, 0.154)
    bar(knot, '#b52e1b', [0, 0, -0.014], [s * 0.241, -0.522, -0.13], 0.19, 0.088)
  }
}
