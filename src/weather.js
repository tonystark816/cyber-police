import { damp } from './common.js'
export function climate(scene, audio) {
  let rain = 0.77,
    flash = 0,
    next = 0,
    thunder = Infinity
  const update = (dt, time, setting) => {
    const target = setting < 0 ? 0.58 + 0.4 * Math.sin(time * 0.027 + 0.47) : setting
    rain = damp(rain, target, 0.77, dt)
    if (rain > 0.905 && time > next) {
      next = time + 8 + Math.random() * 15
      flash = 1
      thunder = time + 0.45 + Math.random() * 0.8
    }
    if (time > thunder) {
      audio.thunder?.()
      audio.beep(45, 0.87, 0.25)
      thunder = Infinity
    }
    flash = Math.max(0, flash - dt * 3.4)
    update.flash = flash
    return rain
  }
  return update
}
