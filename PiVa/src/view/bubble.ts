import type { Game } from '../core/game.ts'
import { gasRules } from '../core/seat.ts'

// Keep the anchor fixed above the button. Only the bubble shakes, never the input target.
export function bubblePose(g: Game) {
  const t = g.clock
  const pressure = g.countdown ? 1 - g.countdown / gasRules.grace : 0
  const shake = g.countdown ? 4 + 8 * pressure : 0
  const pop = g.lastMeal === 2 ? 0 : Math.max(0, 1 - g.sinceMeal / 0.4)
  return {
    x: 1389 + shake * Math.sin(t * 61),
    y: 608 + 3 * Math.sin(t * 3.2) + 0.52 * shake * Math.cos(t * 47),
    radius: 61 + 31 * (g.gas / gasRules.capacity) + 5 * Math.sin(Math.PI * pop),
    tilt: 0.008 * shake * Math.sin(t * 41),
  }
}

export function paintBubble(
  ctx: CanvasRenderingContext2D,
  g: Game,
  text: (s: string, x: number, y: number, size: number, color: string, stroke: number) => void,
) {
  const { x, y, radius: r, tilt } = bubblePose(g)
  const t = g.clock
  const full = !!g.countdown
  const outline = '#0b3927'
  function disk(x: number, y: number, radius: number, fill: string | CanvasGradient) {
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.fillStyle = fill
    ctx.fill()
  }
  function gleam(
    x: number,
    y: number,
    radius: number,
    start: number,
    end: number,
    width: number,
    color: string,
  ) {
    ctx.beginPath()
    ctx.arc(x, y, radius, start, end)
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke()
  }
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(tilt)
  ctx.lineCap = 'round'
  const green = ctx.createRadialGradient(-r * 0.29, -r * 0.52, r * 0.08, 0, 0, r)
  green.addColorStop(0, '#b8ff65')
  green.addColorStop(0.38, '#69e344')
  green.addColorStop(0.82, '#0fa849')
  green.addColorStop(1, '#087840')
  disk(0, 4, r + 7, '#492210')
  disk(0, 0, r + 5, full ? '#ffda52' : '#fff1be')
  disk(0, 0, r + 1, outline)
  disk(0, 0, r - 2, g.gas ? green : '#347754')
  gleam(0, 0, r - 6, 0, Math.PI * 2, 3, '#d6ff9b9e')
  gleam(0, 0, r * 0.82, 3.76, 4.31, r * 0.105, '#fbffe7')
  disk(r * 0.49, -r * 0.61, r * 0.066, '#f4ffd8')
  gleam(0, 0, r * 0.82, 0.66, 1.64, 5, '#abff88bb')

  // Two little trails lift off the sides as the main bubble inflates.
  if (g.gas) {
    for (let i = 0; i < 4; i++) {
      const side = i % 2 ? 1 : -1
      const u = (t * 0.48 + i * 0.27) % 1
      const s = (i < 2 ? 13 : 9) * Math.sin(Math.PI * u)
      const bx = side * (r + 17 + 20 * u + 5 * Math.sin(t * 4 + i))
      const by = r * (0.76 - 1.42 * u)
      disk(bx, by, s * 1.26, outline)
      disk(bx, by, s, '#86ed4f')
      disk(bx - s * 0.28, by - s * 0.35, s * 0.27, '#fcffe9')
    }
  }
  if (full) {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 2; i++) {
        const slope = 0.39 + 0.27 * i
        const reach = 128 + 6 * Math.sin(t * 28) - i * 10
        ctx.beginPath()
        ctx.moveTo(side * 99, -99 * slope)
        ctx.lineTo(side * reach, -reach * slope)
        ctx.lineWidth = 12
        ctx.strokeStyle = '#532617'
        ctx.stroke()
        ctx.lineWidth = 6
        ctx.strokeStyle = '#ffe34c'
        ctx.stroke()
      }
    }
  }
  text(full ? '满气' : '气量', 0, -r * 0.34, 24 + 0.05 * r, full ? '#ffea66' : '#fffee6', 6)
  text(String(g.gasDisplay), 0, r * 0.22, 38 + 0.24 * r, '#ffffed', 8)
  ctx.restore()
}
