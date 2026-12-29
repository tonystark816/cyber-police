import { clamp } from './common.js'
import { ground } from './network.js'

// Order follows the wheel pivots (left front, left rear, right front, right rear).
// Road height defines the base plane. Each spring solves displacement relative to it,
// so steep climbs do not use up suspension travel or cause the car to float.
export function suspension() {
  return {
    contacts: Array.from({ length: 4 }, () => ({
      height: 0,
      offset: 0,
      stroke: 0,
      velocity: 0,
      load: 1,
    })),
    pitch: 0,
    roll: 0,
    bank: 0,
    heave: 0,
    grip: 1,
  }
}

export function wheelHeight(x, z) {
  const rough = 0.0022 * Math.sin(2.6 * x + 0.68 * z) * Math.sin(1.79 * z - 0.33 * x)
  const joint = x > 429 && x < 713 ? Math.max(0, 1 - Math.abs(((x - 434 + 36) % 36) - 18) * 3) : 0
  return ground(x, z) + rough + joint * 0.014
}

export function settle(p, dt = 0, acceleration = 0, lateral = 0) {
  const a = p.ride,
    contacts = a.contacts
  const c = Math.cos(p.yaw),
    s = Math.sin(p.yaw)
  const bike = p.model === 2,
    suv = p.model === 1
  const halfTrack = bike ? 0 : suv ? 0.938 : 0.91,
    axle = bike ? 0.933 : 1.43
  const span = suv ? 0.126 : bike ? 0.084 : 0.078
  const omega = suv ? 10.4 : p.model === 3 ? 16.6 : 13.2
  const stiffness = omega * omega,
    damping = omega * 1.49
  for (let i = 0; i < 4; i++) {
    const x = i < 2 ? -halfTrack : halfTrack,
      z = i % 2 ? axle : -axle
    const pt = contacts[i]
    pt.height = wheelHeight(p.pos.x + c * x + s * z, p.pos.z - s * x + c * z)
  }
  const [fl, rl, fr, rr] = contacts
  p.grade = (fl.height + fr.height - rl.height - rr.height) / (4 * axle)
  a.bank = bike ? 0 : Math.atan((fr.height + rr.height - fl.height - rl.height) / (4 * halfTrack))
  if (p.air > 0) {
    for (const wheel of contacts) {
      wheel.offset = -Math.min(span, p.air)
      wheel.velocity = wheel.stroke = wheel.load = 0
    }
    a.pitch = a.roll = a.heave = 0
    a.grip = 0
    return
  }
  const pitch = Math.atan(p.grade)
  const dive = clamp(acceleration * 0.00155, -0.035, 0.029) * (suv ? 1.5 : 1)
  const sway = bike ? 0 : clamp(-lateral * 0.00215, -0.056, 0.056) * (suv ? 1.45 : 1)
  let variation = 0
  for (let i = 0; i < 4; i++) {
    const x = i < 2 ? -halfTrack : halfTrack,
      z = i % 2 ? axle : -axle
    const pt = contacts[i]
    pt.offset = clamp(
      pt.height - p.pos.y + z * Math.sin(pitch) - x * Math.sin(a.bank) * Math.cos(pitch),
      -span,
      span,
    )
    const target = clamp(pt.offset - z * dive + x * sway, -span, span)
    if (!dt) {
      pt.stroke = target
      pt.velocity = 0
    } else {
      const force = (target - pt.stroke) * stiffness - pt.velocity * damping
      pt.velocity = clamp(pt.velocity + force * dt, -1.8, 1.8)
      pt.stroke = clamp(pt.stroke + pt.velocity * dt, -span, span)
    }
    pt.load = clamp(1 + (pt.offset - pt.stroke) * 5.4 - pt.velocity * 0.084, 0.25, 1.75)
    variation += (pt.load - 1) ** 2
  }
  a.grip = clamp(1 - variation * 0.042, 0.88, 1)
  a.pitch = (fl.stroke + fr.stroke - rl.stroke - rr.stroke) / (4 * axle)
  a.roll = bike ? 0 : (fr.stroke + rr.stroke - fl.stroke - rl.stroke) / (4 * halfTrack)
  a.heave = (fl.stroke + fr.stroke + rl.stroke + rr.stroke) * 0.25
}
