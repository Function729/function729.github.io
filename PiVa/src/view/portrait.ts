import type { Game } from '../core/game.ts'
import { menu } from '../core/seat.ts'
import { limits } from '../core/match.ts'
import { paintBubble } from './bubble.ts'
import type { Layout } from './layout.ts'

type Ink = {
  rect: (
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    color: string | CanvasGradient,
    border?: string,
    sw?: number,
  ) => void
  text: (
    s: string,
    x: number,
    y: number,
    size: number,
    color?: string,
    stroke?: number,
    align?: CanvasTextAlign,
  ) => void
  gradient: (y: number, h: number, start: string, end: string) => CanvasGradient
}

export function paintSeats(
  g: Game,
  { rect, text }: Ink,
  first: number,
  y: number,
  step: number,
  vertical: boolean,
) {
  const { match, tables } = g
  const playing = match.playoff || g.active
  const lowest = Math.min(...playing.map((id) => match.value(id, tables)))
  const same = playing.every((id) => match.value(id, tables) === lowest)
  for (const id of [3, 4, 5] as const) {
    const x = first + (id - 3) * step
    const score = match.value(id, tables)
    const out = tables[id].out
    const safe = !playing.includes(id)
    const danger = !same && score === lowest && !out && !safe
    const tint = out ? '#bec9b7' : danger ? '#fff4af' : id === 3 ? '#ffdd71' : '#bff9e1'
    const name = id === 3 ? '03 我' : '0' + id + ' 桌'
    const value = out ? '出局' : safe ? '晋级' : String(score / 10)
    if (danger) rect(x - step / 2 + 5, y - 32, step - 10, 64, 13, '#962d1c')
    if (vertical) {
      text(name, x, y - 15, 21, tint)
      text(value, x, y + 16, out || safe ? 23 : 32, tint)
    } else {
      text(name, x - 57, y, 26, tint)
      text(value, x + 49, y, out || safe ? 29 : 35, tint)
    }
  }
}

export function paintPortrait(
  ctx: CanvasRenderingContext2D,
  g: Game,
  l: Layout,
  ink: Ink,
  best: number,
) {
  const { rect, text, gradient } = ink
  const { top, header, shelf, areas, guide, height } = l
  const { match } = g
  const seconds = match.seconds(g.gameTime)
  const royale = match.mode === 'royale'
  const timed = match.mode === 'timed'
  const expanded = header - top > 180
  const cream = '#fff1bc',
    gold = '#ffdc78',
    jade = '#123c31'
  const row = top + 59
  const mode = royale
    ? g.waiting
      ? '大逃杀'
      : match.playoff
        ? '末位加赛'
        : match.round === 1
          ? '首轮淘汰'
          : '决胜轮'
    : timed
      ? '限时挑战'
      : '无尽模式'
  const urgent = seconds <= 5 && !g.over
  // The two top rows never overlap the waiter, even with a large top inset.
  rect(0, 0, 800, header + 5, 0, '#542615')
  rect(0, 0, 800, header, 0, gradient(top, header - top, '#1b5546', '#0a322a'))
  rect(0, header - 6, 800, 4, 0, '#e6b35c')
  if (g.waiting) {
    rect(24, top + 19, 184, 76, 21, '#0c332c', '#e7c780', 3)
    text('‹ 主菜单', 116, row, 32)
    text(mode, 395, row, 48, gold)
  } else {
    text('得分', 37, row, 30, cream, 0, 'left')
    text(String(g.score).padStart(4, '0'), 120, row - 1, 48, gold, 0, 'left')
    rect(278, row - 29, 3, 58, 0, '#b19150')
    if (timed || royale) {
      text(mode, 358, row, 30)
      rect(432, row - 34, 122, 68, 17, urgent ? '#af2919' : '#092e27')
      text(seconds + ' 秒', 493, row, 35, urgent ? '#ffea70' : gold)
    } else text(mode, 419, row, 39, gold)
  }
  const subRow = header - (expanded ? 49 : 42)
  if (expanded) rect(32, top + 111, 736, 2, 0, '#d7bd7955')
  if (royale && !g.waiting) paintSeats(g, ink, 152, subRow, 248, false)
  else {
    const rule = royale
      ? '每 ' + limits.round + ' 秒淘汰末位  ·  本轮七成 + 累计三成'
      : timed
        ? g.waiting
          ? limits.timed + ' 秒冲分  ·  第一口菜或第一次放屁后计时'
          : '被抓就结算  ·  本次最佳 ' + best + ' 分'
        : g.waiting
          ? '满气 3 秒自动放屁  ·  自动放屁不计分'
          : '03 桌  ·  本次最佳 ' + best + ' 分'
    text(rule, 400, subRow, 29, '#ffe6ad')
  }

  const [vx, vy, , vh] = areas.vent
  rect(0, shelf, 800, height - shelf, 0, gradient(shelf, height - shelf, '#954324', '#491c13'))
  rect(0, shelf, 800, 81, 0, jade)
  rect(0, shelf, 800, 5, 0, '#f8cb73')
  rect(0, shelf + 78, 800, 3, 0, '#eab152')
  if (guide) {
    // A printed food key replaces the information that would need a mouse hover.
    const y = shelf + 151
    rect(23, y - 54, 754, 116, 20, '#542314')
    rect(23, y - 57, 754, 112, 20, gradient(y - 57, 112, '#fff2c9', '#ffdf9c'), '#f7b157', 3)
    for (const x of [267, 540]) rect(x, y - 38, 2, 76, 0, '#d19a58')
    for (const i of [0, 1, 2] as const) {
      const x = [146, 404, 655][i]
      const dish = menu[i]
      text(dish.name, x, y - 20, 32, '#582315')
      text(
        ['补气 +' + menu[0].gas, '补气 +' + menu[1].gas + ' · 易失控', '加快恢复'][i],
        x,
        y + 22,
        26,
        i === 1 ? '#af3017' : jade,
      )
    }
  }
  const cy = vy + vh / 2
  ctx.save()
  ctx.translate(vx * 0.5 + 5, cy)
  const size = Math.min(1.05, vh / 134)
  ctx.scale(size, size)
  ctx.translate(-1389, -608)
  paintBubble(ctx, g, text)
  ctx.restore()
}
