import type { Cue } from '../../core/game.ts'
// Small synthesized effects only, no samples or network requests.
export class Sound {
  muted = false
  private audio?: AudioContext
  private last = -10
  unlock() {
    try {
      this.audio ??= new AudioContext()
      if (this.audio.state === 'suspended') void this.audio.resume().catch(() => {})
    } catch {
      this.muted = true
    }
  }
  private tone(hz: number, end: number, duration: number, type: OscillatorType, level: number) {
    const c = this.audio
    if (!c || this.muted || c.state !== 'running') return
    const osc = c.createOscillator(),
      gain = c.createGain(),
      now = c.currentTime
    osc.type = type
    osc.frequency.value = hz
    osc.frequency.exponentialRampToValueAtTime(end, now + duration)
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(level, now + 0.009)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
    osc.connect(gain)
    gain.connect(c.destination)
    osc.start()
    osc.stop(now + duration)
  }
  play(cues: Cue[], holding: boolean) {
    for (const cue of cues) {
      if (cue === 'eat') this.tone(470, 980, 0.16, 'sine', 0.16)
      if (cue === 'step') this.tone(233, 94, 0.22, 'triangle', 0.29)
      if (cue === 'warning') this.tone(570, 860, 0.16, 'square', 0.045)
      if (cue === 'caught') this.tone(630, 113, 0.57, 'triangle', 0.19)
      if (cue === 'oops') this.tone(174, 35, 0.79, 'sawtooth', 0.155)
    }
    const now = this.audio?.currentTime ?? 0
    if (holding && now - this.last > 0.082) {
      this.last = now
      this.tone(100 + 22 * Math.sin(now * 18), 39, 0.115, 'sawtooth', 0.12)
    }
  }
}
