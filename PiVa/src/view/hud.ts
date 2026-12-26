import { labels, limits } from '../core/match.ts'
import { roundedPath } from './shapes.ts'
import { receiptDelay, receiptWait } from './particles.ts'
import { bubblePose, paintBubble } from './bubble.ts'
import { hallScreen, screen } from './camera.ts'
import { Game, menu, meal } from '../core/game.ts'
import { desktopAreas, type Layout } from './layout.ts'
import { paintSeats, paintPortrait } from './portrait.ts'
export { inside } from './layout.ts'
export { desktopAreas as areas }
export type Hit = { id: number; x: number; y: number; w: number; h: number }
export function dishAt(dishes: Hit[], x: number, y: number) {
  // Empty saucers mask nearby clickable ellipses, especially at the foreshortened bend.
  let found: Hit | undefined
  let nearest = 1
  for (const p of dishes) {
    const d = ((x - p.x) / p.w) ** 2 + ((y - p.y) / p.h) ** 2
    if (d >= 1) continue
    if (p.id < 0) return undefined
    if (d < nearest) {
      nearest = d
      found = p
    }
  }
  return found
}

export function paint(
  ctx: CanvasRenderingContext2D,
  g: Game,
  muted: boolean,
  hover: Hit | undefined,
  onButton: boolean,
  best: number,
  endTime: number,
  layout: Layout,
) {
  const { areas, portrait, room, shelf } = layout
  ctx.clearRect(0, 0, layout.width, layout.height)
  const t = g.clock,
    cream = '#fff0c1',
    dark = '#251511',
    jade = '#143c32'
  function rect(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    color: string | CanvasGradient,
    border?: string,
    sw = 3,
  ) {
    roundedPath(ctx, x, y, w, h, r)
    ctx.fillStyle = color
    ctx.fill()
    if (border) {
      ctx.lineWidth = sw
      ctx.strokeStyle = border
      ctx.stroke()
    }
  }
  function text(
    s: string,
    x: number,
    y: number,
    size: number,
    color = cream,
    stroke = 0,
    align: CanvasTextAlign = 'center',
  ) {
    ctx.font = '900 ' + size + 'px "Microsoft YaHei","PingFang SC",sans-serif'
    ctx.textAlign = align
    ctx.textBaseline = 'middle'
    ctx.lineJoin = 'round'
    if (stroke) {
      ctx.lineWidth = stroke
      ctx.strokeStyle = dark
      ctx.strokeText(s, x, y)
    }
    ctx.fillStyle = color
    ctx.fillText(s, x, y)
  }
  function gradient(y: number, h: number, start: string, end: string) {
    const c = ctx.createLinearGradient(0, y, 0, y + h)
    c.addColorStop(0, start)
    c.addColorStop(1, end)
    return c
  }
  function button(
    x: number,
    y: number,
    w: number,
    h: number,
    label: string,
    down = false,
    lit = false,
  ) {
    ctx.save()
    ctx.translate(x, y)
    rect(-3, 6, w + 6, h + 12, 32, '#492210')
    rect(0, 0, w, h + 6, 30, gradient(0, h, '#ffeeb1', '#d59342'), '#fee1a4', 5)
    ctx.translate(0, down ? 9 : 0)
    rect(8, 7, w - 16, h - 7, 24, '#8e2513')
    rect(
      8,
      5,
      w - 16,
      h - 17,
      24,
      gradient(0, h, lit ? '#ff7b32' : '#ed4c22', down ? '#ac1c0c' : '#bf2a14'),
      '#ffb25d',
      3,
    )
    text(label, w / 2, h / 2 + 3, h > 100 ? 53 : 38, '#892610')
    text(label, w / 2, h / 2 - 2, h > 100 ? 53 : 38, '#fff2bc')
    ctx.restore()
  }

  const match = g.match,
    mode = match.mode
  const seconds = match.seconds(g.gameTime)
  const royale = mode === 'royale'
  const ink = { rect, text, gradient }
  if (portrait) paintPortrait(ctx, g, layout, ink, best)
  else {
    rect(20, 25, 288, 78, 19, '#351e15')
    rect(20, 19, 288, 76, 19, jade, cream, 4)
    text('得分', 45, 57, 32, cream, 0, 'left')
    text(String(g.score).padStart(4, '0'), 285, 55, 49, cream, 0, 'right')
    if (g.waiting) {
      rect(326, 25, 170, 78, 19, '#351e15')
      rect(326, 19, 170, 76, 19, jade, cream, 4)
      text('‹ 主菜单', 411, 56, 31)
      rect(512, 22, 146, 69, 18, '#752615', cream, 3)
      text(labels[mode], 585, 57, 30, '#ffde81')
      if (mode !== 'endless') {
        rect(982, 19, 405, 76, 19, jade, cream, 4)
        text(
          royale
            ? '三桌开战 · 每 ' + limits.round + ' 秒淘汰末位'
            : limits.timed + ' 秒冲分 · 被抓就结算',
          1185,
          43,
          24,
        )
        text(royale ? '本轮占 70%   累计占 30%' : '开吃或放屁后开始计时', 1185, 75, 21, '#bbf9cb')
      }
    } else if (mode !== 'endless') {
      const urgent = seconds <= 5 && !g.over
      rect(325, 25, 326, 78, 19, '#351e15')
      rect(325, 19, 326, 76, 19, urgent ? '#aa301a' : jade, cream, 4)
      text(
        royale
          ? match.playoff
            ? '末位加赛'
            : match.round === 1
              ? '首轮淘汰'
              : '决胜轮'
          : '限时挑战',
        411,
        58,
        30,
      )
      text(String(seconds).padStart(2, '0'), 552, 55, 49, urgent ? '#fff877' : '#ffe286')
      text('秒', 610, 60, 26)
      if (royale) {
        rect(982, 24, 405, 78, 19, '#351e15')
        rect(982, 19, 405, 76, 19, jade, cream, 4)
        paintSeats(g, ink, 1051, 57, 134, true)
      }
    }
    paintBubble(ctx, g, text)
  }
  const gas = g.gasDisplay
  ctx.save()
  if (portrait) {
    ctx.translate(629, layout.top + 58)
    ctx.scale(107 / 92, 107 / 92)
    ctx.translate(-1449, -58)
  }
  for (const [x, y, w, h] of [desktopAreas.sound, desktopAreas.pause]) {
    rect(x, y + 5, w, h, 38, dark)
    rect(x, y, w, h, 38, jade, cream, 4)
  }
  ctx.fillStyle = cream
  if (g.phase === 'paused') {
    ctx.beginPath()
    ctx.moveTo(1530, 39)
    ctx.lineTo(1558, 58)
    ctx.lineTo(1530, 76)
    ctx.fill()
  } else for (let i = 0; i < 2; i++) ctx.fillRect(1526 + i * 20, 42, 10, 32)
  ctx.strokeStyle = cream
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(1427, 51)
  ctx.lineTo(1436, 51)
  ctx.lineTo(1446, 41)
  ctx.lineTo(1446, 75)
  ctx.lineTo(1436, 65)
  ctx.lineTo(1427, 65)
  ctx.fill()
  if (muted) text('×', 1459, 57, 29)
  else
    for (const r of [12, 20]) {
      ctx.beginPath()
      ctx.arc(1447, 58, r, -0.86, 0.86)
      ctx.stroke()
    }

  ctx.restore()
  const h = g.heat
  const strength = h * (g.holding ? 2 : 0.6)
  const [x, y, w, height] = areas.vent
  button(
    x + strength * Math.sin(t * 51),
    y + strength * Math.cos(t * 42),
    w,
    height,
    g.automatic ? '自动放屁' : '按住放屁',
    g.holding,
    onButton,
  )
  const urgent = g.countdown || h
  const bob = Math.abs(Math.sin(t * (urgent ? 10 : 3.1)))
  let alert = ''
  if (g.automatic) alert = '憋不住了！不计分'
  else if (g.countdown) alert = g.countdown + ' 秒后自动放！'
  else if (h && !g.holding) alert = '缓一缓…'
  else if (h === 2) alert = '快松手！'
  else if (h === 1) alert = '悠着点！'
  else if (g.holding) alert = '噗…… +' + g.score
  else if (g.stuffed > 0) alert = '吃撑了！'
  else if (g.phase === 'playing' && !gas) alert = '攒气中…'
  if (alert && !g.over) {
    ctx.save()
    if (portrait)
      ctx.translate(
        x + w / 2,
        y - (height >= 152 ? 28 : height >= 135 ? 13 : 0) - bob * (5 + h * 3),
      )
    else ctx.translate(1389, 556 - bubblePose(g).radius - bob * (6 + h * 3))
    ctx.rotate(-0.051 + Math.sin(t * 23) * h * 0.014)
    text(alert, 0, 0, g.automatic ? 32 : h && !g.countdown ? 45 : 37, '#ffe242', 10)
    ctx.restore()
  }
  ctx.save()
  ctx.translate(room.x, room.y)
  ctx.scale(room.scale, room.scale)
  const left = -room.x / room.scale
  const right = (layout.width - room.x) / room.scale
  const ventShift = portrait ? screen(1, 3.124, -2.27, layout.view).y - 551 : 0
  if (g.phase === 'oops' && endTime < receiptDelay) {
    ctx.save()
    ctx.translate(Math.max(left + 110, 129), 448 + ventShift - 56 * endTime)
    ctx.rotate(-0.234)
    text('噗嘭！', 0, 0, 50 + 13 * Math.sin((Math.PI * endTime) / receiptDelay), '#ffdf67', 10)
    ctx.restore()
    ctx.restore()
    return
  }
  if (g.holding) {
    const u = (t * 1.6) % 1
    ctx.save()
    ctx.translate(Math.max(left + 75, 124 - u * 52), 525 + ventShift - u * 100)
    ctx.rotate(-0.27)
    ctx.globalAlpha = Math.min(1, (1 - u) * 3)
    text(h === 2 ? '噗！！' : '噗~', 0, 0, 37 + u * 13, '#fff3a7', 7)
    ctx.restore()
  }
  const guest = g.visitor
  const rear = g.target !== 3
  const inspecting = g.turning || g.looking
  if (guest?.reacting && guest.x >= 7.5 && guest.elapsed < 2.32 && !inspecting) {
    const words =
      guest.kind === 'shy'
        ? '喂？这儿信号不好…'
        : guest.kind === 'complainer'
          ? '服务员！锅底糊了？'
          : guest.kind === 'sleuth'
            ? guest.pointed
              ? '又来了！服务员！'
              : '哪桌传来的？'
            : '我也没吃豆子啊…'
    const speaker = hallScreen(guest.x, 4.52, -7.246, layout.view)
    const cx = Math.min(right - 155, Math.max(916, speaker.x)),
      cy = speaker.y - 51 - 5 * Math.sin(guest.elapsed * 6),
      w = words.length * 26 + 38
    rect(cx - w / 2, cy - 27, w, 54, 18, '#fff2cd', '#45241b', 3)
    ctx.beginPath()
    ctx.moveTo(cx + 4, cy + 22)
    ctx.lineTo(cx + 28, cy + 22)
    ctx.lineTo(Math.min(cx + 50, speaker.x + 11), cy + 41)
    ctx.fillStyle = '#fff2cd'
    ctx.fill()
    text(words, cx, cy, 25, '#4e2619')
  }
  for (const id of match.rivals) {
    const bot = g.rivals[id]
    if (bot.departure >= 0 || g.phase === 'won') continue
    if (guest && guest.x >= 6.1 && guest.x < (id === 4 ? 10.7 : 12.5)) continue
    if (!bot.out && !bot.holding) continue
    if (portrait && inspecting && id === 5 && !bot.out) continue
    const botY = portrait ? hallScreen(7, 3.22, -12, layout.view).y : 201
    ctx.save()
    ctx.translate(id === 4 ? 780 : 1058, botY + 6 * Math.sin(t * 12))
    ctx.rotate(0.134)
    text(
      bot.out ? (bot.out === 'bottom' ? '垫底！' : '完了！') : '噗～',
      0,
      0,
      33,
      id === 4 ? '#b4ffe1' : '#efceff',
      7,
    )
    ctx.restore()
  }
  if (inspecting) {
    ctx.save()
    const waiterY = portrait ? hallScreen(10.95, 4.4, -9.24, layout.view).y : 153
    ctx.translate(rear ? 956 : 981, waiterY + 7 * Math.sin(t * 19))
    ctx.rotate(-0.23)
    text(
      g.looking ? '!' : g.inspectorAir.mood === 'calm' ? '?' : '?!',
      0,
      0,
      g.looking ? 76 : 65,
      rear ? '#8df9df' : g.looking ? '#ff6439' : '#ffe444',
      10,
    )
    ctx.restore()
  }
  ctx.restore()
  let prompt = '',
    color = '#143c32ed'
  if (g.phase === 'won') {
    prompt = '最后一桌！你是火锅屁王！'
  } else if (inspecting && rear) {
    const other = g.tables[g.target],
      name = '0' + g.target + ' 桌'
    prompt = other.out
      ? name + (other.out === 'caught' ? '被抓现行！' : '出局了！')
      : !h && gas > 0 && !g.automatic
        ? '查 ' + name + '，趁现在！'
        : '他在查 ' + name + '！'
    color = '#086164'
  } else if (g.looking) {
    prompt = '盯着你呢！先别放'
    color = '#a42618'
  } else if (g.turning) {
    prompt = '他要查你了！'
    color = '#bc371b'
  } else if (match.until > g.gameTime) prompt = match.notice
  else if (g.escortId) {
    const reason = g.rivals[g.escortId].out
    prompt =
      '0' +
      g.escortId +
      ' 桌，' +
      (reason === 'caught' ? '打包带走！' : reason === 'bottom' ? '垫底买单！' : '裤子没保住！')
    color = '#086164'
  } else if (g.pending) prompt = '0' + g.pending + ' 桌出局！'
  else if (g.visitor?.distracted) prompt = '服务员被引开了！'
  else if (g.report) prompt = '有人叫服务员了！'
  else if (g.remaining > 0) prompt = g.message
  else if (g.phase === 'ready')
    prompt = gas
      ? portrait
        ? '点菜补气，或按住放屁开局'
        : '点菜补气，或按空格直接开局'
      : '点击红薯或牛肉，开吃！'
  else if (g.automatic) prompt = '没憋住，这下可藏不住了！'
  else if (g.countdown) prompt = '快找机会放一点！'
  else if (g.stuffed > 0) prompt = '吃撑了 · 放慢点！'
  else if (g.round === 0 && !g.holding) prompt = '按住放屁得分，回头前松手'
  else if (g.holding && h === 0) prompt = '松手就停，小心被抓！'
  else if (royale && seconds <= 5)
    prompt = match.playoff ? '加赛只比新增分数！' : '末位淘汰，注意红底分数！'
  else if (royale && match.round > 1 && g.gameTime < match.until + 4)
    prompt = portrait ? '混合分 = 本轮七成 + 累计三成' : '右上角混合分 = 本轮七成 + 累计三成'
  else if (g.recovery > 0) prompt = '酸梅汤 · 加快恢复'
  else if (g.spice > 0) prompt = '爆辣加劲 · 小心失控'
  if (portrait) {
    if (color !== '#143c32ed') rect(0, shelf + 5, layout.width, 73, 0, color)
    const line = prompt || (g.holding ? '噗…… 松手就停！' : '点盘夹菜，服务员回头前松手')
    text(line, layout.width / 2, shelf + 43, Math.min(35, 734 / line.length), '#fff2c9')
  } else if (prompt) {
    const width = prompt.length * 26 + 55
    const cx = g.looking || g.turning ? 817 : 778
    rect(cx - width / 2, 464, width, 56, 22, color, '#ffe2ab', 2.5)
    text(prompt, cx, 492, 25, '#fff2c9')
  }
  if (hover && !g.over && g.phase !== 'paused') {
    ctx.save()
    ctx.translate(room.x, room.y)
    ctx.scale(room.scale, room.scale)
    const dish = menu[g.plates[hover.id].food]
    const tx = Math.max(left + 180, Math.min(right - 180, 1024, hover.x)),
      ty = hover.y - hover.h - 41
    rect(tx - 162, ty - 22, 324, 49, 16, '#342322ee', '#ffd097', 2)
    const effect =
      dish.gas && g.full
        ? '气满了'
        : dish.gas && g.sinceSolid + 1e-8 < meal.interval
          ? '连吃会撑！'
          : dish.effect
    text(dish.name + '  ' + effect, tx, ty + 3, 20)
    ctx.strokeStyle = '#ffdc63'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.ellipse(hover.x, hover.y + hover.h * 0.41, hover.w, hover.h * 0.51, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }
  if (endTime < receiptWait(g)) return
  if (g.over || g.phase === 'paused') {
    const paused = !g.over
    const positive = g.phase === 'won' || g.phase === 'time'
    rect(0, 0, layout.width, layout.height, 0, '#1c100db0')
    ctx.save()
    const { x: rx, y: ry, scale } = layout.receipt
    ctx.translate(rx, ry)
    ctx.scale(scale, scale)
    rect(488, 197, 624, 587, 27, '#2d1512')
    rect(488, 180, 624, 586, 27, '#fff1c9', '#a06537', 6)
    rect(503, 195, 594, 556, 18, '#fff1c9', '#d69a58', 2)
    text('火 锅 屁 王   ·   ' + labels[mode] + '   ·   03 号桌', 800, 243, 25, '#874027')
    const titles = {
      won: '火锅屁王！',
      bottom: '垫底买单！',
      draw: '这锅平分！',
      time: '时间到！',
      caught: '被抓现行！',
      oops: '裤子先投降了！',
    }
    const notes = {
      won: '「别人都走了，这锅你慢慢吃。」',
      bottom: match.playoff
        ? '加赛新增分数垫底，淘汰出局。'
        : '第 ' + match.round + ' 轮混合分 ' + match.value(3, g.tables) / 10 + '，末位出局。',
      draw: g.out ? '最后几桌一起翻车，谁也没赢。' : '加赛还是同分，谁也不买单！',
      time: '坚持了 ' + limits.timed + ' 秒，服务员也该下班了！',
      caught: g.caughtOnAuto ? '没憋住，自动放屁时被逮个正着！' : '「先生，锅底可没这个味儿。」',
      oops: '「锅还在沸，您先回家一趟吧。」',
    }
    const result =
      g.phase === 'ready' || g.phase === 'playing' || g.phase === 'paused' ? undefined : g.phase
    const hint = g.automatic
      ? '自动放屁已暂停，继续后接着放'
      : g.countdown
        ? '已暂停，倒计时也停了'
        : royale
          ? '按混合分淘汰，本轮占七成，累计占三成'
          : portrait
            ? '继续后，按住红色按钮放屁'
            : '继续后，按住空格或按钮放屁'
    text(result ? titles[result] : '暂时离席', 800, 318, 55, paused || positive ? jade : '#b82c18')
    text(result ? notes[result] : hint, 800, 386, 27, '#63371b')
    ctx.save()
    ctx.setLineDash([9, 7])
    ctx.strokeStyle = '#a86c3b'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(550, 426)
    ctx.lineTo(1050, 426)
    ctx.stroke()
    ctx.restore()
    text('本局  ' + g.score + ' 分', 800, 478, 42, jade)
    text(labels[mode] + '最佳  ' + best + ' 分', 800, 524, 22, '#895432')
    button(617, 556, 366, 93, paused ? '继续吃锅' : '再来一局')
    if (portrait) rect(645, 672, 310, 72, 17, '#ffe2a1', '#b7834a', 2)
    else rect(665, 681, 270, 56, 17, '#ffe2a1', '#b7834a', 2)
    text(
      paused && !g.waiting ? '结束并回主菜单' : '返回主菜单',
      800,
      709,
      portrait ? 29 : 25,
      '#61341a',
    )
    ctx.restore()
  }
}
