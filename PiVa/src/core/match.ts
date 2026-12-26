import type { Seat, Table } from './seat.ts'

export const modes = ['endless', 'timed', 'royale'] as const
export type Mode = (typeof modes)[number]
export const labels = { endless: '无尽', timed: '限时', royale: '大逃杀' }
export const limits = { timed: 60, round: 20, playoff: 5 }
export type Result = 'time' | 'bottom' | 'won' | 'draw'
type Tables = Record<Table, Seat>
const seats = [3, 4, 5] as const

// Each decision uses one snapshot, after all seats have played the last tick.
export class Match {
  mode: Mode
  rivals: (4 | 5)[]
  deadline: number
  round = 1
  private start = { 3: 0, 4: 0, 5: 0 }
  playoff?: Table[]
  notice = ''
  until = 0

  constructor(mode: Mode) {
    this.mode = mode
    this.rivals = mode === 'royale' ? [4, 5] : [4]
    this.deadline = mode === 'timed' ? limits.timed : mode === 'royale' ? limits.round : Infinity
  }
  get refillRate() {
    return this.mode === 'royale' ? (this.round === 1 ? 3 : 4) : 1
  }
  seconds(now: number) {
    return Math.max(0, Math.ceil(this.deadline - now - 1e-8))
  }
  // Use integer tenths so ties and the displayed standings always agree.
  value(id: Table, tables: Tables) {
    const total = tables[id].score
    const gained = total - this.start[id]
    return this.playoff ? 10 * gained : 7 * gained + 3 * total
  }
  private resetScores(tables: Tables) {
    for (const id of seats) this.start[id] = tables[id].score
  }
  private announce(now: number, message: string) {
    this.notice = message
    this.until = now + 2.4
  }
  resolve(now: number, tables: Tables): Result | undefined {
    if (this.mode === 'endless') return
    if (this.mode === 'timed') return this.seconds(now) === 0 ? 'time' : undefined
    const alive = seats.filter((id) => !tables[id].out)
    if (!alive.length) return 'draw'
    if (tables[3].out) return
    if (alive.length === 1) return 'won'
    const candidates = this.playoff ? alive.filter((id) => this.playoff!.includes(id)) : alive
    if (candidates.length > 1 && this.seconds(now) > 0) return
    if (candidates.length > 1) {
      const lowest = Math.min(...candidates.map((id) => this.value(id, tables)))
      const tied = candidates.filter((id) => this.value(id, tables) === lowest)
      if (tied.length > 1 && !this.playoff) {
        this.playoff = tied
        this.resetScores(tables)
        this.deadline = now + limits.playoff
        this.announce(now, '末位同分！加赛只比新得分')
        return
      }
      if (tied.length === alive.length) return 'draw'
      for (const id of tied) tables[id].eliminate('bottom')
      if (tables[3].out) return 'bottom'
      if (alive.length - tied.length === 1) return 'won'
      this.announce(now, '0' + tied[0] + ' 桌垫底出局！决胜轮开始')
    } else this.announce(now, '加赛结束！决胜轮开始')
    this.round++
    this.playoff = undefined
    this.resetScores(tables)
    this.deadline = now + limits.round
  }
}
