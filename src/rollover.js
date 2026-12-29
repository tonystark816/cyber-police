import { crashRoad } from './crashRoad.js'
import { clamp } from './common.js'
import { ground } from './network.js'

// During a lateral trip the regular tire controller releases the chassis.
// The Rapier world uses road-relative Y, including on the elevated spans.
export function rollover(R, world, car, p, dt) {
  const deck = crashRoad(R, world, car)
  const hull = car.collider(0)
  function end() {
    if (!p.tumble) return
    deck.clear()
    car.setAngvel({ x: 0, y: 0, z: 0 }, true)
    car.lockRotations(true, true)
    car.setEnabledTranslations(true, false, true, true)
    car.setAngularDamping(0)
    hull.setHalfExtents({ x: 0.86, y: 0.31, z: 2.09 })
    hull.setMass(1470)
    hull.setFriction(0.1)
    car.recomputeMassPropertiesFromColliders()
    p.tumble = null
  }
  function trip(sideLoss, approach) {
    const suv = p.model === 1
    if (p.model === 2 || !p.hit || approach < 21 || Math.abs(sideLoss) < (suv ? 9 : 12) || p.air > 0.2)
      return
    const center = suv ? 0.91 : 0.68
    const a = car.translation(),
      v = car.linvel()
    const spin = clamp(sideLoss * (suv ? 0.55 : 0.47), -9, 9)
    p.tumble = { center, side: Math.sign(sideLoss), time: 0, q: car.rotation() }
    deck.align(a, true)
    hull.setHalfExtents({ x: 0.86, y: center - 0.18, z: 2.09 })
    hull.setMass(1470)
    hull.setFriction(0.58)
    car.recomputeMassPropertiesFromColliders()
    car.setEnabledTranslations(true, true, true, true)
    car.lockRotations(false, true)
    car.setAngularDamping(0.46)
    car.setTranslation({ x: a.x, y: center + 0.035 + p.air + deck.offset(a.x, a.z), z: a.z }, true)
    car.setLinvel({ x: v.x, y: Math.min(4.2, Math.abs(sideLoss) * 0.24), z: v.z }, true)
    car.setAngvel({ x: Math.sin(p.yaw) * spin, y: -spin * 0.09, z: Math.cos(p.yaw) * spin }, true)
    p.boosting = p.braking = false
    p.landed = p.landing = p.throttle = p.slip = 0
    p.ride.pitch = p.ride.roll = p.ride.heave = 0
    for (const wheel of p.ride.contacts) wheel.load = wheel.offset = 0
  }
  function step() {
    const t = p.tumble
    t.time += dt
    deck.align(car.translation())
    const v = car.linvel()
    v.y -= 9.81 * dt
    car.setLinvel(v, true)
    world.step()
    const a = car.translation(),
      q = car.rotation(),
      vel = car.linvel()
    t.q = q
    p.air = Math.max(0, a.y - t.center - deck.offset(a.x, a.z))
    p.pos.set(a.x, ground(a.x, a.z) + p.air, a.z)
    p.speed = -vel.x * Math.sin(p.yaw) - vel.z * Math.cos(p.yaw)
    p.hit = 0
    p.impact = Math.max(0, p.impact - dt * 1.85)
    p.rpm = Math.max(960, p.rpm - 2900 * dt)
    const w = car.angvel()
    return t.time >= 4 || (t.time > 1.6 && Math.hypot(w.x, w.y, w.z) < 0.32 && p.air < 0.5)
  }
  return { end, trip, step }
}
