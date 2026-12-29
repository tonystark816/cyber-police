import { clamp } from './common.js'
// 0 and 1 are north/south and east/west green. 2 and 3 are amber.
// Both approaches stay red for the last two seconds of each half cycle.
export function phaseAt(t) {
  const axis = Math.floor(t / 16) % 2,
    age = t % 16
  return age < 12 ? axis : age < 14 ? axis + 2 : 4
}
export function lightIndex(phase, axis) {
  return phase === axis ? 2 : phase === axis + 2 ? 1 : 0
}
export function stopGap(phase, axis, dist, speed) {
  if (phase === axis || dist <= 18 || dist > 49) return Infinity
  if (phase === axis + 2 && dist - 18 < (speed * speed) / 12) return Infinity
  return dist - 18
}
// The pedestrian moves along a painted crossing parallel to green traffic.
// The dwell on each curb is analytic so distant intersections need no simulation.
export function crossing(a, t, out) {
  const local = (t + 64 - a.axis * 16) % 64,
    reverse = local >= 32
  const u = clamp(((local % 32) - 0.65) / 11.25, 0, 1)
  const sign = reverse ? -1 : 1
  const offset = (u - 0.5) * 30 * sign
  const side = 14.25 * a.side
  out.x = a.x + (a.axis ? offset : side)
  out.z = a.z + (a.axis ? side : offset)
  out.yaw = (a.axis ? Math.PI / 2 : 0) + (reverse ? Math.PI : 0)
  out.stride = u === 0 || u === 1 ? 0 : Math.sin(u * Math.PI * 48)
  out.height = 0.22 * clamp((Math.abs(offset) - 12.45) / 0.65, 0, 1)
  return out
}
