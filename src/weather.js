import { damp } from './common.js'
export function climate(scene, audio) {
  let rain = 0.77,
    flash = 0,
    next = 0
  const base = scene.fog.color.clone()
  return (dt, time, setting) => {
    let target = setting < 0 ? 0.58 + 0.4 * Math.sin(time * 0.027 + 0.47) : setting
    rain = damp(rain, target, 0.77, dt)
    if (rain > 0.905 && time > next) {
      next = time + 7 + Math.random() * 16
      flash = 1
      audio.beep(45, 0.87, 0.25)
    }
    flash = Math.max(0, flash - dt * 3.4)
    scene.fog.color.copy(base).multiplyScalar(0.8 + rain * 0.26 + flash * 2.46)
    return rain
  }
}
