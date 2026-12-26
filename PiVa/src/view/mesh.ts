import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
export type Obj = T.Object3D
export const clamp = (n: number) => Math.max(0, Math.min(1, n))
export const mix = (a: number, b: number, q: number) => a + (b - a) * clamp(q)
export function group(parent: Obj, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}
const mats = new Map<string, T.Material>()
const shapes = new Map<string, T.BufferGeometry>()
function geometry(key: string, build: () => T.BufferGeometry) {
  if (!shapes.has(key)) shapes.set(key, build())
  return shapes.get(key)!
}
export function mesh(
  parent: Obj,
  geo: T.BufferGeometry,
  color: string | T.Material,
  x: number,
  y: number,
  z: number,
) {
  if (typeof color === 'string' && !mats.has(color)) {
    const c = color.replace('!', '')
    mats.set(
      color,
      color[0] === '!'
        ? new T.MeshBasicMaterial({ color: c })
        : new T.MeshLambertMaterial({ color: c, flatShading: true }),
    )
  }
  const m = new T.Mesh(geo, typeof color === 'string' ? mats.get(color) : color)
  m.position.set(x, y, z)
  parent.add(m)
  return m
}
export function box(
  g: Obj,
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const o = mesh(
    g,
    geometry('cube', () => new T.BoxGeometry()),
    c,
    x,
    y,
    z,
  )
  o.scale.set(w, h, d)
  return o
}
export function cyl(
  g: Obj,
  c: string,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  rb = r,
  n = 16,
) {
  const ratio = rb / r
  const o = mesh(
    g,
    geometry('c' + n + ',' + ratio, () => new T.CylinderGeometry(1, ratio, 1, n)),
    c,
    x,
    y,
    z,
  )
  o.scale.set(r, h, r)
  return o
}
export function gem(
  g: Obj,
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  detail = 0,
) {
  const o = mesh(
    g,
    geometry('gem' + detail, () => new T.DodecahedronGeometry(1, detail)),
    c,
    x,
    y,
    z,
  )
  o.scale.set(w, h, d)
  return o
}
export function bar(g: Obj, c: string, from: number[], to: number[], width: number, thick = width) {
  const a = new T.Vector3(...from),
    b = new T.Vector3(...to)
  const v = b.clone().sub(a),
    p = a.add(b).multiplyScalar(0.5)
  const o = box(g, c, p.x, p.y, p.z, width, v.length(), thick)
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize())
  return o
}
// Clipped rectangular cross section, with a second bevel at the jaw and crown.
export function bevel(
  g: Obj,
  c: string | T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  f = 0.17,
) {
  const geo = geometry('bevel' + f, () => {
    const k = 0.5 - f,
      ring = [
        [-k, 0.5],
        [k, 0.5],
        [0.5, k],
        [0.5, -k],
        [k, -0.5],
        [-k, -0.5],
        [-0.5, -k],
        [-0.5, k],
      ]
    const pts: number[] = [],
      idx: number[] = []
    for (const [yy, s] of [
      [-0.5, 0.78],
      [-0.36, 1],
      [0.34, 1],
      [0.5, 0.84],
    ])
      for (const [a, b] of ring) pts.push(a * s, yy, b * s)
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8
      for (let r = 0; r < 24; r += 8) idx.push(i + r, j + r, j + r + 8, i + r, j + r + 8, i + r + 8)
      if (i > 0 && i < 7) idx.push(0, j, i, 24, i + 24, j + 24)
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    geo.setIndex(idx)
    const result = geo.toNonIndexed()
    result.computeVertexNormals()
    geo.dispose()
    return result
  })
  const o = mesh(g, geo, c, x, y, z)
  o.scale.set(w, h, d)
  return o
}
export function shadow(
  g: Obj,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  opacity = 0.28,
) {
  const o = mesh(
    g,
    geometry('s', () => new T.CircleGeometry(1, 24)),
    new T.MeshBasicMaterial({ color: 0x331413, transparent: true, opacity, depthWrite: false }),
    x,
    y,
    z,
  )
  o.rotation.x = -Math.PI / 2
  o.scale.set(w, d, 1)
  return o
}
// Batch solid, static meshes into a single draw. Keep lights, decals and shadows separate.
export function batch(parent: Obj) {
  parent.updateWorldMatrix(true, true)
  const inv = parent.matrixWorld.clone().invert(),
    list: T.Mesh[] = [],
    parts: T.BufferGeometry[] = []
  parent.traverseVisible((node) => {
    if (!(node instanceof T.Mesh) || !node.material.isMeshLambertMaterial) return
    const geo = node.geometry.index ? node.geometry.toNonIndexed() : node.geometry.clone()
    geo.deleteAttribute('uv')
    geo.applyMatrix4(inv.clone().multiply(node.matrixWorld))
    const rgb = node.material.color,
      colors = new Float32Array(geo.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i)
    if (!geo.hasAttribute('color')) geo.setAttribute('color', new T.BufferAttribute(colors, 3))
    list.push(node)
    parts.push(geo)
  })
  if (!parts.length) return
  const combined = mergeGeometries(parts)
  if (!combined) throw Error('geometry')
  list.forEach((m) => m.removeFromParent())
  parts.forEach((p) => p.dispose())
  mesh(
    parent,
    combined,
    new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
    0,
    0,
    0,
  )
}
export function sign(
  g: Obj,
  text: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  bg: string,
  ink = '#ffe6a7',
) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = Math.round((512 * h) / w)
  const a = c.getContext('2d')!
  a.fillStyle = bg
  a.fillRect(0, 0, c.width, c.height)
  a.lineWidth = 5
  a.strokeStyle = ink
  a.strokeRect(11, 11, c.width - 22, c.height - 22)
  a.fillStyle = ink
  a.textAlign = 'center'
  a.textBaseline = 'middle'
  a.font = '900 ' + Math.min(c.height * 0.64, 435 / text.length) + 'px "Microsoft YaHei",sans-serif'
  a.fillText(text, 256, c.height * 0.54)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  return mesh(g, new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex }), x, y, z)
}
