import { clamp, damp } from './common.js'
import { ground } from './network.js'

export function resetDynamics(p) {
  Object.assign(p, {
    air: 0,
    vertical: 0,
    flight: 0,
    jumpDistance: 0,
    landed: 0,
    lean: 0,
    leanRate: 0,
    airPitch: 0,
    landing: 0,
  })
}

// The chassis is integrated in world metres. Rapier collision shapes use height
// above the local road so the horizontal barriers still work on mountain grades.
export function support(p, x, z, dt, lateral) {
  const floor = ground(x, z),
    rise = floor - p.pos.y
  const travel = Math.hypot(x - p.pos.x, z - p.pos.z)
  const next = p.vertical - 9.81 * dt
  const gap = next * dt - rise
  const wasFlying = p.flight > 0
  p.landed = 0
  p.landing = damp(p.landing, 0, 9, dt)
  if (gap > 0 && (wasFlying || (gap > 0.00024 && Math.abs(p.speed) > 8 && Math.abs(x) > 430))) {
    if (!wasFlying) {
      p.jumpDistance = 0
      p.airPitch = Math.atan(p.grade)
    }
    p.vertical = next
    p.flight += dt
    p.jumpDistance += travel
    p.air = gap
    p.airPitch = damp(
      p.airPitch,
      Math.atan2(next, Math.max(8, Math.abs(p.speed))) * Math.sign(p.speed),
      4,
      dt,
    )
  } else {
    if (wasFlying && p.flight > 0.16) {
      p.landed = p.jumpDistance
      p.landing = clamp((p.grade * p.speed - next) * 0.008, 0, 0.064)
    }
    p.vertical = wasFlying ? p.grade * p.speed : rise / dt
    p.air = p.flight = 0
  }
  p.pos.set(x, floor + p.air, z)
  if (p.model === 2) {
    // Gravity and cornering force define the balance angle. Rider correction
    // weakens at speed, and the front tire cannot supply roll torque in flight.
    const speed = Math.abs(p.speed)
    const target = clamp(Math.atan2(lateral, 9.81), -0.62, 0.62)
    const response = clamp(12 - speed * 0.09, 8.5, 12)
    if (!p.air)
      p.leanRate += (Math.sin(target - p.lean) * response * response - 1.65 * response * p.leanRate) * dt
    else p.leanRate *= Math.exp(-1.1 * dt)
    p.lean = clamp(p.lean + p.leanRate * dt, -0.68, 0.68)
    if (Math.abs(p.lean) >= 0.68) p.leanRate = 0
  }
}
