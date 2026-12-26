import { Atmosphere } from './atmosphere.ts'

export const menu = [
  { name: '烤红薯', effect: '补气 +50', gas: 50 },
  { name: '爆辣牛肉', effect: '补气 +70 · 更易失控', gas: 70 },
  { name: '酸梅汤', effect: '加快恢复', gas: 0 },
] as const
export type Food = 0 | 1 | 2
export type Table = 3 | 4 | 5
export type Failure = 'caught' | 'oops'
export const meal = { interval: 3, duration: 4, extraRisk: 0.2, multiplier: 1.45 }
export const gasRules = { capacity: 100, readyLimit: 10, secondsPerPoint: 1, grace: 3, burst: 1 }

// Identical resource, risk and scoring rules for every seat. A smell is never a failure.
export class Seat {
  out?: Failure | 'bottom'
  eliminate(reason: Failure | 'bottom') {
    this.out = reason
    this.stopVent()
    this.released = 0
  }
  gas = 0
  private idleTime = 0
  private fullTime = 0
  private forcedTime = 0
  caughtOnAuto = false
  get full() {
    return this.gas >= gasRules.capacity - 1e-6
  }
  get gasDisplay() {
    return this.full
      ? gasRules.capacity
      : Math.min(gasRules.capacity - 1, Math.ceil(this.gas - 1e-7))
  }
  get countdown() {
    return this.full && !this.holding ? Math.ceil(gasRules.grace - this.fullTime - 1e-8) : 0
  }
  get automatic() {
    return this.forcedTime > 0
  }
  // Idle gas arrives in whole points. Only the small starting reserve can build before play.
  protected refill(dt: number, limit = gasRules.capacity) {
    if (this.gas >= limit) return
    this.idleTime += dt
    if (this.idleTime + 1e-8 < gasRules.secondsPerPoint) return
    this.idleTime -= gasRules.secondsPerPoint
    this.gas = Math.min(limit, this.gas + 1)
  }
  protected stopVent() {
    this.holding = false
    this.forcedTime = 0
  }
  risk = 0
  spice = 0
  recovery = 0
  points = 0
  holding = false
  sinceMeal = 10
  sinceSolid = 10
  stuffed = 0
  air = new Atmosphere()
  lastMeal = -1
  released = 0
  bursts = 0

  get score() {
    return Math.floor(this.points + 1e-6)
  }
  get heat() {
    return this.risk >= 0.75 ? 2 : this.risk >= 0.48 ? 1 : 0
  }
  eat(food: Food) {
    const dish = menu[food]
    if (this.holding || (dish.gas && this.full)) return null
    const rushed = dish.gas > 0 && this.sinceSolid + 1e-8 < meal.interval
    if (dish.gas > 0) this.sinceSolid = 0
    if (rushed) {
      this.stuffed = meal.duration
      this.risk = Math.max(this.risk, Math.min(0.94, this.risk + meal.extraRisk))
    }
    this.lastMeal = food
    this.sinceMeal = 0
    const prev = this.gasDisplay
    this.gas = Math.min(gasRules.capacity, this.gas + dish.gas)
    if (food === 1) this.spice = 3.8
    if (food === 2) {
      this.recovery = 4
      this.spice = 0
    }
    return { rushed, gained: this.gasDisplay - prev }
  }

  advance(dt: number, inspecting: boolean, watching: boolean, refillRate = 1): Failure | undefined {
    this.sinceMeal += dt
    this.sinceSolid += dt
    this.stuffed = Math.max(0, this.stuffed - dt)
    const previous = this.released
    this.released = 0
    if (!this.holding && this.full) {
      this.fullTime += dt
      if (this.fullTime + 1e-8 >= gasRules.grace) {
        this.forcedTime = gasRules.burst
        this.holding = true
      }
    } else if (!this.holding) this.refill(dt * refillRate)
    if (this.holding) {
      this.fullTime = this.idleTime = 0
      if (watching) {
        this.caughtOnAuto = this.automatic
        this.stopVent()
        return 'caught'
      }
    }
    const amount = this.holding ? Math.min(this.gas, 10 * dt) : 0
    this.released = amount
    if (!previous && amount) this.bursts++
    this.air.step(dt, amount, inspecting)
    if (this.holding) {
      this.gas -= amount
      this.risk +=
        (amount / 40) * (this.spice > 0 ? 1.52 : 1) * (this.stuffed > 0 ? meal.multiplier : 1)
      if (this.risk >= 1 - 1e-8) {
        this.stopVent()
        return 'oops'
      }
      if (this.automatic) {
        this.forcedTime -= dt
        if (this.forcedTime < 1e-8) this.stopVent()
      } else this.points += amount
      if (this.gas < 1e-6) {
        this.gas = 0
        this.stopVent()
      }
    } else {
      this.risk = Math.max(0, this.risk - (dt / 6) * (this.recovery > 0 ? 2.6 : 1))
    }
    this.spice = Math.max(0, this.spice - dt)
    this.recovery = Math.max(0, this.recovery - dt)
  }
}
