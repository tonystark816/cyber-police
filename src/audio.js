import music from './midnight.mp3'
import { clamp } from './common.js'
export class Sound {
  constructor(options) {
    this.options = options
  }
  start() {
    if (this.ctx) {
      this.ctx.resume()
      this.song.play().catch(() => {})
      return
    }
    const ctx = (this.ctx = new AudioContext())
    const gain = (target) => {
      const g = ctx.createGain()
      g.gain.value = 0
      g.connect(target)
      return g
    }
    this.fx = gain(ctx.destination)
    this.amb = gain(ctx.destination)
    this.song = new Audio(music)
    this.song.loop = true
    this.song.volume = this.options.music * 0.44
    this.song.play().catch(() => {})
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate),
      data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const noise = (bus, freq, type = 'lowpass', q = 0.9) => {
      const n = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter(),
        level = gain(bus)
      filter.type = type
      filter.frequency.value = freq
      filter.Q.value = q
      n.buffer = buffer
      n.loop = true
      n.connect(filter)
      filter.connect(level)
      n.start()
      return level.gain
    }
    this.pan = ctx.createStereoPanner()
    this.pan.connect(this.amb)
    this.passing = noise(this.pan, 845, 'bandpass', 0.87)
    this.rain = noise(this.amb, 2160)
    this.wind = noise(this.amb, 410)
    this.tire = noise(this.fx, 1120, 'bandpass', 9)
    this.bang = noise(this.fx, 195)
    this.storm = noise(this.amb, 132, 'lowpass', 1.4)
    this.rotor = noise(this.amb, 240)
    this.radio = ctx.createStereoPanner()
    this.radio.connect(this.fx)
    this.warn = gain(this.radio)
    this.siren = ctx.createOscillator()
    this.siren.type = 'triangle'
    this.siren.connect(this.warn)
    this.siren.start()
    this.engine = gain(this.fx)
    this.motors = [0.5, 1, 2, 3, 4].map((k, i) => {
      const o = ctx.createOscillator(),
        vol = gain(this.engine)
      o.type = i === 1 ? 'triangle' : 'sine'
      vol.gain.value = [0.14, 0.42, 0.25, 0.12, 0.066][i]
      o.connect(vol)
      o.start()
      return { o, k }
    })
    this.gear = 1
    this.tick = 0
  }
  beep(freq = 800, duration = 0.12, vol = 0.14) {
    if (!this.ctx) return
    const ctx = this.ctx,
      t = ctx.currentTime,
      o = ctx.createOscillator(),
      g = ctx.createGain()
    o.frequency.value = freq
    g.gain.value = vol
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    o.connect(g)
    g.connect(this.fx)
    o.start()
    o.stop(t + duration)
  }
  thunder() {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    this.storm.cancelScheduledValues(t)
    this.storm.setTargetAtTime(1.4, t, 0.05)
    this.storm.setTargetAtTime(0, t + 0.22, 0.56)
  }
  update(p, active, rain, nearby) {
    if (!this.ctx) return
    const t = this.ctx.currentTime,
      options = this.options
    const set = (control, value, tau = 0.07) => control.setTargetAtTime(value, t, tau)
    this.song.volume = document.hidden ? 0 : options.music * (active ? 0.52 : 0.28)
    set(this.fx.gain, document.hidden ? 0 : options.effects)
    set(this.amb.gain, document.hidden ? 0 : options.ambient)
    let speed = Math.abs(p.speed)
    set(this.rain, rain * 0.205)
    set(this.pan.pan, nearby?.pan || 0, 0.11)
    set(this.passing, active && nearby?.level ? nearby.level : 0)
    const a = p.patrol
    set(this.siren.frequency, 780 + 246 * Math.sin(t * 5.2), 0.026)
    set(this.radio.pan, a?.pan || 0)
    set(this.warn.gain, active && a?.level ? 0.104 * clamp(1 - a.nearest / 120, 0, 1) : 0)
    set(this.rotor, active && a?.air ? 0.36 + 0.21 * Math.sin(t * 58) : 0, 0.012)
    set(this.wind, 0.069 + (active ? speed * 0.006 : 0))
    set(
      this.tire,
      active && speed > 4 && !p.walk
        ? clamp((Math.abs(p.slip) - 2) * 0.077 + (p.braking ? 0.13 : 0), 0, 0.35)
        : 0,
    )
    set(this.bang, active ? p.impact * 1.4 : 0, 0.018)
    set(
      this.engine.gain,
      active && !p.walk ? 0.144 + p.throttle * 0.213 + (p.boosting ? 0.064 : 0) : 0,
      0.045,
    )
    if (p.walk && speed > 0 && active && t > this.tick) {
      this.beep(106, 0.105, 0.16)
      this.tick = t + 1.36 / speed
    }
    if (this.gear !== p.gear && active) {
      this.beep(68, 0.14, 0.19)
      this.gear = p.gear
    }
    for (const { o, k } of this.motors)
      set(o.frequency, k * (p.rpm / 29.5 + Math.sin(t * 24) * 0.58), 0.038)
  }
}
