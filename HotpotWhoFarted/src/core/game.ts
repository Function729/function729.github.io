import { Match, type Mode, type Result } from './match.ts'
import { Atmosphere } from './atmosphere.ts'
import { Seat, menu, gasRules, type Table } from './seat.ts'
import { Neighbor, Visitor, personalities, investigate } from './neighbors.ts'
export { menu, meal } from './seat.ts'
// Pure simulation. Distances are measured along the conveyor, times in seconds.
export const servings = [0, 1, 2, 0, 1, 0, 2] as const
export const belt = { start: -1.6, bend: 9.33, radius: 1.75, speed: 0.94, count: servings.length }
export const straight = belt.bend - belt.start,
  arc = Math.PI * belt.radius
export const length = straight * 2 + arc
export const STEP = 1 / 60
export const check = { brake: 0.34, snap: 0.28, watch: 0.8 }
export const turnTime = check.brake + check.snap
export const escortTime = 3.35
export const vacantTime = 5
const entranceTime = 4

export type Phase = 'ready' | 'playing' | 'paused' | 'caught' | 'oops' | Result
export type Cue = 'eat' | 'step' | 'warning' | 'caught' | 'oops'
export class Game extends Seat {
  phase: Phase = 'ready'
  private resumePhase: 'ready' | 'playing' = 'ready'
  get waiting() {
    return this.phase === 'ready' || (this.phase === 'paused' && this.resumePhase === 'ready')
  }
  clock = 0
  gameTime = 0
  match: Match
  rivals: Record<4 | 5, Neighbor>
  constructor(mode: Mode = 'endless') {
    super()
    this.match = new Match(mode)
    this.rivals = { 4: new Neighbor(0, mode === 'royale'), 5: new Neighbor(1, true) }
  }
  get neighbor() {
    return this.rivals[4]
  }
  get tables() {
    return { 3: this, 4: this.rivals[4], 5: this.rivals[5] }
  }
  get active(): Table[] {
    return [3, ...this.match.rivals.filter((id) => !this.rivals[id].out)]
  }
  get pending() {
    return this.match.rivals.find((id) => this.rivals[id].out && this.rivals[id].departure < 0)
  }
  get escortId() {
    return this.match.rivals.find((id) => {
      const t = this.rivals[id].departure
      return t >= 0 && t < escortTime
    })
  }
  get departure() {
    return this.neighbor.departure
  }
  roomAir = new Atmosphere()
  target: Table = 3
  report?: Table
  visitor?: Visitor
  private visits = 0
  private visitors = 0
  private replacements = 0
  // The next diner only becomes a live seat after the walk and sit are complete.
  get arrival() {
    if (this.match.mode === 'royale') return 0
    return Math.max(0, (this.departure - escortTime - (vacantTime - entranceTime)) / entranceTime)
  }
  get guestIndex() {
    return this.replacements + (this.arrival > 0 ? 1 : 0)
  }
  // Negative during the reaction beat. The lift only starts outside a locked check.
  get carrying() {
    return this.escortId !== undefined
  }
  get inspectorAir() {
    return this.tables[this.target].air
  }
  get face() {
    if (this.out || this.heat === 2 || this.countdown || (this.stuffed > 0 && !this.holding))
      return 'dismayed'
    return this.holding ? 'squeeze' : 'normal'
  }
  cues: Cue[] = []
  message = ''
  remaining = 0
  plates = Array.from({ length: belt.count }, (_, i) => ({
    id: i,
    distance: (i * length) / belt.count,
    food: servings[i],
    taken: false,
  }))
  round = 0
  patrol = 0
  stopAt = 2.45
  get turn() {
    return this.patrol - this.stopAt
  }
  get looking() {
    return this.turn >= turnTime && this.turn < turnTime + check.watch
  }
  get turning() {
    return this.turn >= 0 && this.turn < turnTime
  }
  get over() {
    return this.phase !== 'ready' && this.phase !== 'playing' && this.phase !== 'paused'
  }
  get tense() {
    return this.heat > 0 || this.holding || this.turning || this.looking
  }
  say(text: string, duration = 1.35) {
    this.message = text
    this.remaining = duration
  }
  take(id: number) {
    const p = this.plates.find((p) => p.id === id)
    if (!p || p.taken || this.holding || !(this.phase === 'ready' || this.phase === 'playing'))
      return false
    if (this.phase === 'ready' && p.food === 2) {
      this.say('先来一盘肉或红薯！')
      return false
    }
    const dish = menu[p.food]
    const meal = this.eat(p.food)
    if (!meal) {
      this.say('气满了，留点给下一桌！')
      return false
    }
    const { rushed, gained } = meal
    this.phase = 'playing'
    p.taken = true
    this.say(
      rushed
        ? '吃撑了！更容易失控'
        : dish.gas && gained < dish.gas
          ? dish.name + '  补气 +' + gained + ' · 已满'
          : dish.name + '  ' + dish.effect,
    )
    this.cues.push('eat')
    return true
  }
  press() {
    if (this.over || this.phase === 'paused' || this.holding) return false
    if (this.gas <= 0) {
      this.say('气还没攒够，先夹菜！')
      return false
    }
    this.phase = 'playing'
    this.holding = true
    if (this.looking && this.target === 3) this.finish('caught')
    return this.holding
  }
  release() {
    if (!this.automatic) this.holding = false
  }
  pause() {
    if (this.phase !== 'playing' && this.phase !== 'ready') return
    this.resumePhase = this.phase
    this.release()
    this.phase = 'paused'
  }
  resume() {
    if (this.phase === 'paused') this.phase = this.resumePhase
  }
  private finish(reason: 'caught' | 'oops' | Result) {
    this.phase = reason
    this.stopVent()
    if (reason === 'won') {
      this.visitor = undefined
      this.patrol = 0
    }
    if (reason === 'caught' || reason === 'oops') {
      if (!this.out) this.eliminate(reason)
      this.cues.push(reason)
    }
  }
  // Only animate the dining room while players choose a mode.
  animateRoom(dt = STEP) {
    this.clock += dt
    for (const p of this.plates) {
      p.distance += dt * belt.speed
      if (p.distance >= length) {
        p.distance -= length
        p.taken = false
      }
    }
  }
  tick(dt = STEP) {
    if (this.phase === 'paused' || this.over) return
    this.animateRoom(dt)
    this.remaining = Math.max(0, this.remaining - dt)
    if (this.phase === 'ready') {
      this.refill(dt, gasRules.readyLimit)
      return
    }
    this.gameTime += dt
    this.floor(dt)
    const inspecting = this.looking || this.turning
    const heat = this.heat
    const reason = this.advance(
      dt,
      inspecting && this.target === 3,
      this.looking && this.target === 3,
      this.match.refillRate,
    )
    if (this.heat !== heat && this.holding) this.cues.push('warning')
    let amount = this.released
    if (reason) this.eliminate(reason)
    if (this.released && this.gas === 0) this.say('等它慢慢涨，或再吃一盘！')
    for (const id of this.match.rivals) {
      const b = this.rivals[id]
      if (b.out) {
        b.air.step(dt, 0, false)
        continue
      }
      const warned = inspecting && this.target === id
      b.decide(dt, warned)
      const failure = b.advance(
        dt,
        warned,
        this.looking && this.target === id,
        this.match.refillRate,
      )
      amount += b.released
      if (failure) b.eliminate(failure)
    }
    this.roomAir.step(dt, amount, false)
    const result = this.match.resolve(this.gameTime, this.tables)
    if (this.report && this.tables[this.report].out) this.report = undefined
    if (result === 'draw') this.finish(result)
    else if (reason) this.finish(reason)
    else if (result) this.finish(result)
  }

  private newPatrol() {
    this.round++
    this.patrol = 0
    this.report = undefined
    const suspicion = Math.max(...this.active.map((id) => this.tables[id].air.suspicion))
    this.stopAt = Math.max(4.7, 6.6 - this.round * 0.12 - 1.18 * suspicion)
    if (!this.pending)
      this.visitor = new Visitor(personalities[this.visitors++ % personalities.length])
  }
  private floor(dt: number) {
    for (const id of this.match.rivals) {
      const b = this.rivals[id]
      if (b.departure < 0) continue
      const lifted = b.departure < escortTime
      b.departure += dt
      if (lifted && b.departure >= escortTime) this.newPatrol()
      if (b.departure < escortTime) return
      if (this.match.mode !== 'royale' && b.departure >= escortTime + vacantTime) {
        this.rivals[id] = new Neighbor(++this.replacements)
        if (this.target === id) this.visits = 0
      }
    }
    if (this.visitor) {
      const call = this.visitor.step(dt, this.tables, this.active)
      if (call && this.turn < 0) {
        this.report = call
      }
      if (this.visitor.x < -1.5) this.visitor = undefined
    }
    if (this.visitor?.distracted && this.turn < 0) return
    const before = this.turn
    // A report speeds up walking but does not shorten the stop, turn or gaze.
    this.patrol += dt * (this.report && this.turn < -1.35 ? 1.55 : 1)
    if (before < 0 && this.turn >= 0) {
      const table = this.round
        ? investigate(
            this.tables,
            this.active,
            this.report,
            this.visits >= 2 ? this.target : undefined,
          )
        : 3
      this.visits = this.target === table ? this.visits + 1 : 1
      this.target = table
      this.report = undefined
      this.cues.push('step')
    }
    // A catch at a rear seat leaves the entire gaze window open to 03. An accident
    // elsewhere must not make a check of 03 disappear.
    const exiting = this.pending
    if (exiting && !this.looking && !this.turning && !this.visitor) {
      this.rivals[exiting].departure = 0
      this.patrol = 0
      return
    }
    if (this.turn >= turnTime + check.watch) this.newPatrol()
  }
}
