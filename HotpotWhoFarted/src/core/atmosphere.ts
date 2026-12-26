// A separate instance per table guides inspections. The room instance drives background reactions.
export class Atmosphere {
  odor = 0
  suspicion = 0
  step(dt: number, released: number, observing: boolean) {
    this.odor = Math.min(1, Math.max(0, this.odor + released * 0.036 - dt * 0.065))
    const evidence = observing ? Math.max(0, this.odor - 0.075) * 1.65 : 0
    this.suspicion = Math.max(0, Math.min(1, this.suspicion + dt * (evidence - 0.032)))
  }
  get mood() {
    return this.suspicion > 0.58 ? 'stern' : this.suspicion > 0.16 ? 'doubt' : 'calm'
  }
}
