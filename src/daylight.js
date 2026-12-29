import * as T from 'three'
import { clamp, V, TAU } from './common.js'
const smooth = (x) => {
  x = clamp(x, 0, 1)
  return x * x * (3 - 2 * x)
}
export function clockFace(hour) {
  const minutes = Math.floor(((hour + 24) % 24) * 60)
  return [Math.floor(minutes / 60), minutes % 60].map((n) => String(n).padStart(2, '0')).join(':')
}
// One minute of real time advances the clock two hours. Fixed hours are also selectable.
export function solar(hour) {
  const a = (TAU * (hour - 6)) / 24
  const altitude = Math.sin(a)
  return {
    day: smooth((altitude + 0.16) / 0.48),
    gold: Math.exp(-Math.pow((altitude - 0.04) * 4, 2)),
    sun: new V(Math.cos(a), altitude, -0.315).normalize(),
  }
}
export function lighting(scene, key, rim, hemi) {
  const night = new T.Color(0x40517e),
    blue = new T.Color(0xb6dafe),
    amber = new T.Color(0xff9671)
  const moonlight = new T.Color(0xb7e5ff),
    sunlight = new T.Color(0xfff1d4),
    edge = new T.Color(0xff4082)
  const direction = new V(4, 8, 3).normalize()
  return (hour, rain, flash) => {
    const { sun, day, gold } = solar(hour)
    scene.fog.color
      .copy(night)
      .lerp(blue, day)
      .lerp(amber, gold * 0.69)
      .multiplyScalar((0.82 + rain * 0.22 + flash * 2.6) * (1 - day * rain * 0.32))
    key.color
      .copy(moonlight)
      .lerp(sunlight, day)
      .lerp(amber, gold * 0.7)
    key.position.copy(direction).lerp(sun, day).normalize()
    key.intensity = 2.45 + day * (1.15 - rain * 1.5) + flash * 4
    rim.color.copy(edge).lerp(blue, day)
    rim.intensity = 2.45 - 1.6 * day
    hemi.intensity = 1.38 + 0.73 * day
    scene.environmentIntensity = 1.74 - 0.26 * day
    return { sun, day, gold }
  }
}
