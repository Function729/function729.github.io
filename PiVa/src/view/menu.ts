import { modes, limits, type Mode } from '../core/match.ts'
import { roundedPath } from './shapes.ts'

import { local, type Layout } from './layout.ts'
const cx = 1140,
  width = 614,
  height = 132
const rows = [
  { y: 350, title: '无尽模式', detail: '躲过巡查，挑战最高分' },
  { y: 506, title: '限时挑战', detail: limits.timed + ' 秒冲分，被抓提前结算' },
  { y: 662, title: '大逃杀', detail: '三桌同场，每 ' + limits.round + ' 秒淘汰末位' },
]
export function modeAt(px: number, py: number, layout?: Layout) {
  const { x, y } = layout ? local(layout.board, px, py) : { x: px, y: py }
  if (Math.abs(x - cx) > width / 2) return
  return modes.find((_, i) => Math.abs(y - rows[i].y) <= height / 2)
}
export const menuSoundAt = (x: number, y: number, layout?: Layout) =>
  (x - (layout?.sound.x ?? 75)) ** 2 + (y - (layout?.sound.y ?? 72)) ** 2 <=
  (layout?.portrait ? 48 : 42) ** 2

export class MainMenu {
  selected: Mode
  constructor(mode: Mode = 'endless') {
    this.selected = mode
  }
  move(step: number) {
    this.selected = modes[(modes.indexOf(this.selected) + step + modes.length) % modes.length]
  }
}

export function drawMenu(
  c: CanvasRenderingContext2D,
  menu: MainMenu,
  time: number,
  muted: boolean,
  layout: Layout,
) {
  const cream = '#fff2bd',
    ink = '#361711',
    wine = '#841e14',
    gold = '#ffc654',
    jade = '#0d392f'
  c.clearRect(0, 0, layout.width, layout.height)
  c.save()
  c.lineCap = c.lineJoin = 'round'
  c.textBaseline = 'middle'
  function fill(top: number, bottom: number, a: string, b: string) {
    const grad = c.createLinearGradient(0, top, 0, bottom)
    grad.addColorStop(0, a)
    grad.addColorStop(1, b)
    return grad
  }
  function box(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    color: string | CanvasGradient,
    border?: string,
    thickness = 3,
  ) {
    roundedPath(c, x, y, w, h, r)
    c.fillStyle = color
    c.fill()
    if (border) {
      c.strokeStyle = border
      c.lineWidth = thickness
      c.stroke()
    }
  }
  function disk(x: number, y: number, r: number, color: string, border?: string, thickness = 3) {
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fillStyle = color
    c.fill()
    if (border) {
      c.strokeStyle = border
      c.lineWidth = thickness
      c.stroke()
    }
  }
  function path(points: number[], color: string, thickness: number, inside?: string) {
    c.beginPath()
    c.moveTo(points[0], points[1])
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
    if (inside) {
      c.closePath()
      c.fillStyle = inside
      c.fill()
    }
    c.strokeStyle = color
    c.lineWidth = thickness
    c.stroke()
  }
  function label(
    text: string,
    x: number,
    y: number,
    size: number,
    color: string,
    align: CanvasTextAlign = 'center',
    bold = 900,
  ) {
    c.textAlign = align
    c.font = bold + ' ' + size + 'px "Microsoft YaHei","PingFang SC",sans-serif'
    c.fillStyle = color
    c.fillText(text, x, y)
  }
  function crown() {
    path([-30, 14, -37, -21, -14, -7, 0, -30, 14, -7, 37, -21, 30, 14], ink, 5, '#ffb32e')
    path([-28, 8, -31, -11, -13, 0, 0, -22, 13, 0, 31, -11, 28, 8], '#ffe479', 3, '#ffdd51')
    for (const s of [-1, 0, 1]) disk(s * 36, s ? -22 : -31, 5.5, '#fff37c', ink, 3)
    box(-31, 11, 62, 12, 4, '#ffa321', ink, 4)
    path([0, -6, 7, 2, 0, 10, -7, 2], wine, 2, '#f1431e')
  }
  function badge(i: number) {
    disk(0, 3, 48, ink)
    disk(0, 0, 48, i === 1 ? '#006a60' : i === 2 ? '#703978' : '#ab291b', ink, 4)
    disk(0, 0, 43, '#00000000', i === 1 ? '#73d3ad' : i === 2 ? '#efb4ff' : '#ffaf58', 2)
    if (i === 2) {
      c.translate(0, 3)
      c.scale(0.88, 0.88)
      c.rotate(-0.09)
      crown()
      return
    }
    if (i === 1) {
      box(-6, -32, 12, 12, 2, cream, ink)
      box(-12, -38, 24, 9, 3, gold, ink)
      path([18, -14, 25, -21], ink, 10)
      path([21, -25, 30, -16], gold, 6)
      disk(0, 5, 30, gold, ink, 4)
      disk(0, 5, 24, '#fff9d8', ink, 2)
      for (let j = 0; j < 4; j++) {
        path([0, -16, 0, -12], wine, 3)
        c.translate(0, 5)
        c.rotate(Math.PI / 2)
        c.translate(0, -5)
      }
      path([0, -9, 0, 5, 11, 10], wine, 5)
      disk(0, 5, 4, '#ef4a27')
      return
    }
    for (const x of [-14, 0, 14]) {
      c.beginPath()
      c.moveTo(x, -12)
      c.bezierCurveTo(x - 9, -22, x + 9, -21, x, -31)
      c.lineWidth = 5
      c.strokeStyle = cream
      c.stroke()
    }
    box(-17, 20, 34, 8, 2, gold, ink, 3)
    path([-31, 1, 31, 1, 26, 17, 17, 23, -17, 23, -26, 17], ink, 4, '#ff8033')
    path([-18, 9, -14, 15, -9, 15], cream, 4)
    box(-36, -6, 72, 10, 5, '#ffdc67', ink, 4)
  }
  const { board, portrait } = layout
  if (portrait) {
    c.fillStyle = fill(board.y - 200, layout.height, '#35140900', '#230806e0')
    c.fillRect(0, 0, layout.width, layout.height)
  } else {
    const shade = c.createLinearGradient(0, 0, 1600, 0)
    shade.addColorStop(0, '#2b0d0a24')
    shade.addColorStop(0.24, '#3f110500')
    shade.addColorStop(0.58, '#29100b93')
    shade.addColorStop(1, '#180804b5')
    c.fillStyle = shade
    c.fillRect(0, 0, 1600, 900)
    c.fillStyle = fill(680, 900, '#24080800', '#290b0999')
    c.fillRect(0, 680, 1600, 220)
  }
  // Timed with the guest squinting in the dining room. No gameplay events are emitted.
  const puff = (time % 5.6) - 3.8
  if (puff > 0 && puff < 1.38) {
    c.save()
    c.globalAlpha = Math.min(1, puff * 6, (1.38 - puff) * 3)
    if (portrait) c.translate(123 - 19 * puff, board.y - 25 - 74 * puff)
    else c.translate(149 - 23 * puff, 579 - 74 * puff)
    for (let i = 0; i < 4; i++) {
      const r = 10 + 12 * Math.sin(puff * 2.15 + i * 0.16)
      const x = -17 * i + 9 * Math.sin(7 * puff + i)
      const y = 19 * Math.cos(4 * puff + i) - i * 8
      disk(x, y, r, '#c7e84dbc', '#64812c', 2)
      disk(x - r * 0.25, y - r * 0.4, r * 0.16, '#f9ffb9')
    }
    c.rotate(-0.2)
    c.textAlign = 'center'
    c.font = '900 46px "Microsoft YaHei",sans-serif'
    c.strokeStyle = ink
    c.lineWidth = 9
    c.strokeText('噗～', -1, -61)
    c.fillStyle = cream
    c.fillText('噗～', -1, -61)
    c.restore()
  }
  // The title and three dishes hang from a lacquered wooden sign.
  c.save()
  c.translate(board.x, board.y)
  c.scale(board.scale, board.scale)
  if (!portrait)
    for (const x of [870, 1410]) {
      path([x, -10, x, 120], ink, 20)
      path([x, -10, x, 120], '#b17938', 12)
      path([x - 3, -10, x - 3, 120], '#efc378', 3)
      for (let y = 0; y < 76; y += 13) path([x - 6, y + 5, x + 6, y], '#6a411d', 3)
    }
  box(780, 76, 720, 768, 45, '#28100cbc')
  box(780, 59, 720, 770, 44, fill(59, 825, '#c24c24', '#732114'), ink, 9)
  box(794, 72, 692, 742, 33, fill(70, 806, '#185443', '#082d28'), gold, 5)
  box(806, 84, 668, 718, 24, '#00000000', '#bc9252', 2)
  for (const x of [823, 1457])
    for (const y of [102, 783]) {
      disk(x, y, 7, '#c48432', ink, 2)
      disk(x - 2, y - 2, 3, '#ffe690')
    }
  // Separate gold faces, red extrusion and ink silhouette for the four characters.
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < 4; i++) {
      c.save()
      c.translate(cx + (i - 1.5) * 129, 164 + [4, -4, -1, 0][i] + 2 * Math.sin(time * 2 + i))
      c.rotate([-0.085, 0.032, -0.05, 0.062][i])
      c.textAlign = 'center'
      c.font = '900 119px "Microsoft YaHei","PingFang SC",sans-serif'
      c.lineWidth = [25, 17, 4][pass]
      c.strokeStyle = [ink, '#af2912', i < 2 ? '#fff5cd' : '#ffde48'][pass]
      const ch = '火锅屁王'[i]
      c.strokeText(ch, 0, pass === 0 ? 8 : pass === 1 ? 4 : 0)
      if (pass === 2) {
        c.fillStyle = fill(-57, 58, '#ffffe4', i < 2 ? '#ffe89a' : '#ffc01b')
        c.fillText(ch, 0, 0)
      }
      c.restore()
    }
  }
  c.save()
  c.translate(1381, 89)
  c.rotate(0.28)
  c.scale(1.05, 1.05)
  crown()
  c.restore()
  for (const s of [-1, 1]) {
    path([cx + s * 104, 249, cx + s * 287, 249], '#ba9450', 2)
    const x = cx + s * 100
    path([x - 5, 249, x, 244, x + 5, 249, x, 254], gold, 2, gold)
  }
  label('选 择 模 式', cx, 250, 27, cream)
  rows.forEach((row, i) => {
    const active = menu.selected === modes[i]
    c.save()
    c.translate(cx, row.y)
    box(-width / 2, -height / 2 + 8, width, height, 23, ink)
    box(
      -width / 2,
      -height / 2,
      width,
      height,
      23,
      active ? '#a02a12' : '#c28642',
      active ? '#ffe47a' : '#f1cb85',
      4,
    )
    box(
      -width / 2 + 4,
      -height / 2 + 4,
      width - 8,
      height - 16,
      19,
      active ? fill(-66, 60, '#ed5026', '#bf2b12') : fill(-66, 60, '#fff7d8', '#ffdf9a'),
      active ? '#ff9654' : '#fff2c4',
      3,
    )
    c.save()
    c.translate(-232, -5)
    badge(i)
    c.restore()
    const color = active ? '#fff6cd' : '#502217'
    label(row.title, -159, -26, 39, color, 'left')
    label(row.detail, -158, 21, 24, active ? '#fff0c8' : '#7d4427', 'left', 700)
    const chevron = 247 + (active ? 4 * Math.sin(time * 5) : 0)
    path([chevron - 7, -20, chevron + 8, -5, chevron - 7, 10], active ? '#fff3af' : '#a34a24', 9)
    c.restore()
  })
  label('点盘夹菜   ·   按住放屁   ·   回头前松手', cx, 772, 24, '#ffe9b7', 'center', 700)
  c.restore()
  c.translate(layout.sound.x, layout.sound.y)
  if (portrait) c.scale(1.12, 1.12)
  disk(0, 4, 40, ink)
  disk(0, 0, 40, jade, cream, 4)
  path([-20, -6, -12, -6, -2, -15, -2, 15, -12, 6, -20, 6], cream, 3, cream)
  if (muted) {
    path([9, -6, 22, 6], cream, 4)
    path([22, -6, 9, 6], cream, 4)
  } else
    for (const r of [12, 22]) {
      c.beginPath()
      c.arc(-1, 0, r, -0.79, 0.79)
      c.strokeStyle = cream
      c.lineWidth = 4
      c.stroke()
    }
  c.restore()
}
