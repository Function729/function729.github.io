import { camera, projection } from './camera.ts'
// All dimensions are logical canvas units. The room always starts from the same
// 1600 x 900 projection, so input can invert precisely the crop used by Three.
export type Frame = { x: number; y: number; scale: number }
const identity = { x: 0, y: 0, scale: 1 }
export const desktopAreas = {
  vent: [1216, 724, 345, 132],
  sound: [1413, 22, 72, 72],
  pause: [1505, 22, 72, 72],
  retry: [617, 556, 366, 93],
  menu: [665, 681, 270, 56],
  home: [326, 19, 170, 76],
}
export const inside = ([l, t, w, h]: number[], x: number, y: number) =>
  x >= l && x <= l + w && y >= t && y <= t + h

export function local(frame: Frame, x: number, y: number) {
  return { x: (x - frame.x) / frame.scale, y: (y - frame.y) / frame.scale }
}

function transform([x, y, w, h]: number[], frame: Frame) {
  return [frame.x + x * frame.scale, frame.y + y * frame.scale, w * frame.scale, h * frame.scale]
}

export function layoutFor(cssWidth: number, cssHeight: number, insetTop = 0, insetBottom = 0) {
  if (cssWidth > cssHeight)
    return {
      portrait: false,
      width: 1600,
      height: 900,
      top: 0,
      bottom: 0,
      header: 0,
      shelf: 0,
      guide: false,
      room: identity,
      view: camera,
      hero: { x: -14 * 1.25, y: -30 * 1.25, scale: 1.25 },
      board: identity,
      receipt: identity,
      sound: { x: 75, y: 72 },
      areas: desktopAreas,
    }
  const width = 800,
    height = Math.round((cssHeight * width) / cssWidth)
  const top = Math.round((insetTop * width) / cssWidth),
    bottom = Math.round((insetBottom * width) / cssWidth)
  const usable = height - top - bottom
  const head = usable >= 1190 ? 202 : 176
  const header = top + head
  const guide = usable >= 1410
  const controls = Math.min(334, Math.max(198, usable * 0.204))
  const shelf = height - bottom - controls - (guide ? 148 : 0) - 82
  const scale = Math.min(0.738, (shelf - header) / 900)
  // Steepen the view on long screens. This separates the two serving lanes
  // and brings the back tables into view instead of showing an empty wall.
  const extra = (shelf - header) / scale - 900
  const view = projection(0.31 + Math.min(0.235, Math.max(0, extra / 1730)))
  const room = {
    x: Math.max(width / 2 - 800 * scale, Math.min(0, width / 2 - 690 * scale)),
    y: shelf - 890 * scale,
    scale,
  }
  const k = Math.min(1.05, usable / 1290)
  const board = { x: width / 2 - 1140 * k, y: height - bottom - 872 * k, scale: k }
  const heroHeight = board.y + 55 * k - top
  const heroScale = Math.min(1.35, Math.max(0.505, heroHeight / 676))
  const hero = {
    x: Math.min(0, width / 2 - 416 * heroScale),
    y: top + heroHeight * 0.55 - 356 * heroScale,
    scale: heroScale,
  }
  const zoom = Math.min(1.13, usable / 635)
  const receipt = { x: width / 2 - 800 * zoom, y: top + usable / 2 - 482 * zoom, scale: zoom }
  const ventH = Math.min(162, Math.round(controls * 0.56))
  const ventY = height - bottom - (controls + ventH) / 2
  return {
    portrait: true,
    width,
    height,
    top,
    bottom,
    header,
    shelf,
    guide,
    room,
    view,
    hero,
    board,
    receipt,
    sound: { x: 68, y: top + 68 },
    areas: {
      vent: [297, ventY, 453, ventH],
      sound: [583, top + 12, 92, 92],
      pause: [690, top + 12, 92, 92],
      home: [22, top + 12, 190, 92],
      retry: transform(desktopAreas.retry, receipt),
      menu: transform([645, 672, 310, 72], receipt),
    },
  }
}
export type Layout = ReturnType<typeof layoutFor>
