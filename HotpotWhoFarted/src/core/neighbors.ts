import { Seat, type Table } from './seat.ts'

// Only visible head turns are passed in. No future target or patrol timer is available.
export class Neighbor extends Seat {
  style: 'greedy' | 'careful'
  private wait: number
  private reaction = 0
  private portions = 0
  private royale: boolean
  departure = -1
  constructor(index = 0, royale = false) {
    super()
    this.royale = royale
    this.style = index % 2 ? 'careful' : 'greedy'
    this.wait = royale ? (index ? 1.65 : 0.65) : index === 0 ? 4.25 : 0.55
  }
  decide(dt: number, warned: boolean) {
    if (this.out || this.automatic) return
    const greedy = this.style === 'greedy'
    this.reaction = warned ? this.reaction + dt : 0
    this.wait -= dt
    if (warned && (!this.holding || this.reaction >= (greedy || this.heat === 2 ? 0.72 : 0.27))) {
      this.holding = false
      this.wait = this.royale ? Math.max(this.wait, 0.44) : 0.44
      return
    }
    if (this.wait > 0) return
    if (this.holding) {
      this.holding = false
      this.wait = greedy ? 1.55 : 2.45 + (this.bursts % 3) * 0.35
      if (this.royale) this.wait += greedy ? 1.3 : 1.08
    } else if (this.risk > (greedy ? 0.48 : 0.24)) {
      this.eat(2)
      this.wait = 1.1
    } else if (this.gas < 12) {
      // The rear booth has its own servings and never steals the foreground hit target.
      this.eat(this.portions++ % 2 ? 1 : 0)
      this.wait = 0.9
    } else {
      this.holding = true
      // A cautious diner still gets tempted by the last bite on a plate.
      this.wait = greedy
        ? this.bursts % 2
          ? this.royale
            ? 1.95
            : 3.2
          : 1.65
        : this.spice
          ? 0.88
          : this.bursts % 5 === 4
            ? 3.42
            : 1.22
    }
  }
}

export const personalities = ['shy', 'complainer', 'sleuth', 'doubter'] as const
export type Personality = (typeof personalities)[number]
export class Visitor {
  kind: Personality
  x = 17.45
  elapsed = -1
  pointed = false
  private firstBursts = 0
  constructor(kind: Personality) {
    this.kind = kind
  }
  get reacting() {
    return this.elapsed >= 0
  }
  get distracted() {
    return this.reacting && this.kind === 'doubter' && this.elapsed < 1.75
  }
  get stopped() {
    return (
      this.reacting &&
      this.elapsed < (this.kind === 'shy' ? 0.71 : this.kind === 'sleuth' ? 2.15 : 1.75)
    )
  }
  step(dt: number, tables: Record<Table, Seat>, active: Table[]): Table | undefined {
    const bursts = active.reduce((n, id) => n + tables[id].bursts, 0)
    const source = strongest(active, (id) => tables[id].air.odor)
    if (!this.stopped) this.x -= dt * (this.reacting && this.kind === 'shy' ? 6.8 : 4.15)
    if (!this.reacting) {
      if (this.x > 10.2 || this.x < 7.6 || tables[source].air.odor < 0.12) return
      this.elapsed = 0
      this.firstBursts = bursts
      if (this.kind === 'complainer') return source
      return
    }
    this.elapsed += dt
    if (this.kind === 'sleuth' && this.stopped && !this.pointed && bursts > this.firstBursts) {
      this.pointed = true
      return strongest(active, (id) => tables[id].released)
    }
  }
}

function strongest(active: Table[], measure: (id: Table) => number) {
  return active.reduce((best, id) => (measure(id) > measure(best) ? id : best))
}

// Ignore reports on expired seats and revisit another fresh trace after two stops.
export function investigate(
  tables: Record<Table, Seat>,
  active: Table[],
  report?: Table,
  repeated?: Table,
): Table {
  if (report && active.includes(report)) return report
  const alternate = repeated
    ? active.filter((id) => id !== repeated && tables[id].air.odor > 0.16)
    : []
  return strongest(alternate.length ? alternate : active, (id) => {
    const air = tables[id].air
    return air.odor + air.suspicion * 0.68
  })
}
