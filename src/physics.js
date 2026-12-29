import { rollover } from './rollover.js'
import { support, resetDynamics } from './dynamics.js'
import { suspension, settle } from './suspension.js'
import { ground, barriers, bridges, projectRoad, recoverAt } from './network.js'
import RAPIER from '@dimforge/rapier3d-compat'
import { V, damp, grid, clamp, SIZE, LIMIT } from './common.js'
export const start = [3.4, 20, 0]
export const step = 1 / 90
export async function physics() {
  await RAPIER.init()
  const R = RAPIER,
    world = new R.World({ x: 0, y: 0, z: 0 })
  world.timestep = step
  const wall = (x, z, w, d) =>
    world.createCollider(
      R.ColliderDesc.cuboid(w, 2, d).setTranslation(x, 1, z).setFriction(0.1).setRestitution(0.17),
    )
  for (let i = -4; i < 4; i++)
    for (let j = -4; j < 4; j++) wall((i + 0.5) * SIZE, (j + 0.5) * SIZE, 38.8, 38.8)
  for (let s of [-1, 1]) {
    let last = -430
    for (let z of bridges) {
      if (s === -1 && z === 0) continue
      const edge = z - 12.5
      wall(s * 429.25, (last + edge) / 2, 0.59, (edge - last) / 2)
      last = z + 12.5
    }
    wall(s * 429.25, (last + 430) / 2, 0.59, (430 - last) / 2)
    wall(0, s * 429.25, 430, 0.59)
  }
  barriers(([x, , z], [a, , b]) => {
    const yaw = -Math.atan2(b - z, a - x)
    world.createCollider(
      R.ColliderDesc.cuboid(Math.hypot(a - x, b - z) / 2 + 0.2, 10, 0.28)
        .setTranslation((x + a) / 2, 0.6, (z + b) / 2)
        .setRotation(rot(yaw))
        .setFriction(0.08)
        .setRestitution(0.14),
    )
  })
  function chassis(w, l) {
    const b = world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .enabledTranslations(true, false, true)
        .lockRotations()
        .setCcdEnabled(true),
    )
    world.createCollider(
      R.ColliderDesc.roundCuboid(w - 0.18, 0.31, l - 0.18, 0.18)
        .setFriction(0.1)
        .setRestitution(0.09)
        .setMass(1470),
      b,
    )
    return b
  }
  function trafficCar() {
    const b = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased())
    world.createCollider(R.ColliderDesc.roundCuboid(0.7, 0.4, 1.89, 0.18).setFriction(0.17), b)
    return b
  }
  const car = chassis(1.04, 2.27)
  let depleted = false,
    cut = 0
  const p = {
    pos: new V(),
    ride: suspension(),
    speed: 0,
    yaw: 0,
    steer: 0,
    throttle: 0,
    braking: false,
    boost: 1,
    boosting: false,
    gear: 1,
    rpm: 960,
    lights: true,
    slip: 0,
    impact: 0,
    grip: 1,
    power: 1,
  }
  const roll = rollover(R, world, car, p, step)
  function reset(x = start[0], z = start[1], yaw = 0) {
    roll.end()
    depleted = false
    cut = 0
    resetDynamics(p)
    p.doorTime = 0
    p.hit = 0
    p.signal = 0
    p.grade = 0
    p.yaw = yaw
    p.speed = p.steer = p.slip = p.impact = p.throttle = 0
    p.boost = 1
    p.brakeHeat = 0
    p.rpm = 960
    p.gear = 1
    p.boosting = p.braking = false
    car.setTranslation({ x, y: 0.52, z }, true)
    car.setLinvel({ x: 0, y: 0, z: 0 }, true)
    car.setRotation(rot(yaw), true)
    p.pos.set(x, ground(x, z), z)
    settle(p)
  }
  reset()
  const levels = [0, 15, 26, 36, 46, 55, 68]
  function drive(input, rain) {
    if (p.tumble) {
      if (roll.step()) {
        const charge = p.boost
        reset(...safeReset(p))
        p.boost = charge
      }
      return
    }
    let v = car.linvel(),
      s = Math.sin(p.yaw),
      c = Math.cos(p.yaw)
    let forward = -s * v.x - c * v.z,
      side = c * v.x - s * v.z,
      before = forward,
      spd = Math.abs(forward)
    const free = p.air > 0
    const brake = input.gas * forward < -0.55
    const grip = (1 - 0.22 * rain) * p.grip * p.ride.grip
    p.throttle = brake ? 0 : Math.abs(input.gas)
    p.braking = brake || input.brake
    p.steer = damp(p.steer, input.turn, Math.abs(input.turn) > 0.05 ? 9 : 14, step)
    // Disc heating follows braking power. Airflow and water carry heat away.
    const heating = !free && (brake || input.brake) ? spd * (brake ? 0.019 : 0.011) : 0
    p.brakeHeat = clamp(
      p.brakeHeat + step * (heating - p.brakeHeat * (0.19 + spd * 0.004 + rain * 0.13)),
      0,
      1,
    )
    if (p.boost <= 0) depleted = true
    if (p.boost > 0.15) depleted = false
    p.boosting =
      !free && !!input.boost && !depleted && p.boost > 0 && input.gas > 0 && !p.braking && forward > 1
    p.boost = clamp(p.boost + (p.boosting ? -0.36 : 0.083) * step, 0, 1)
    const g0 = p.gear
    p.gear =
      forward < -0.5
        ? -1
        : Math.max(
            1,
            levels.findIndex((x) => x > spd),
          )
    if (spd >= 68) p.gear = 6
    if (g0 > 0 && g0 < p.gear) cut = 0.095
    cut = Math.max(0, cut - step)
    const rpm = p.gear < 1 ? 1050 + spd * 352 : clamp(980 + (spd / levels[p.gear]) * 6810, 980, 7860)
    p.rpm = damp(p.rpm, rpm + p.throttle * 310, 14, step)
    const torque = (10.8 - 0.085 * spd) * p.power * (1 - 0.24 * (p.damage || 0)) * (cut > 0 ? 0.24 : 1)
    const accel = brake
      ? 19 * grip * (p.brakes || 1)
      : input.gas > 0
        ? torque + (p.boosting ? 9 : 0)
        : 7.7
    if (!free) forward += (input.gas * accel - (p.grade || 0) * 9.81) * step
    const drag = 0.00268 * forward * forward + (input.gas ? 0.17 : 1.9) + (input.brake && !free ? 12 : 0)
    forward = clamp(Math.sign(forward) * Math.max(0, Math.abs(forward) - drag * step), -13, 67)
    const yawRate = free
      ? 0
      : p.steer *
        (p.turnRate || 1) *
        Math.sign(forward) *
        Math.min(spd * 0.214, 2.26 / (1 + spd * 0.028)) *
        (input.brake ? 1.59 : 1)
    p.yaw += yawRate * step
    // Preserve lateral momentum through the change of basis. Wet tires scrub it more slowly.
    side += yawRate * forward * step
    if (!free) side *= Math.exp(-(input.brake ? 2.35 : 11.8) * grip * step)
    p.slip = side
    if (!free) forward *= Math.exp(-Math.abs(side) * 0.024 * step)
    c = Math.cos(p.yaw)
    s = Math.sin(p.yaw)
    car.setRotation(rot(p.yaw), true)
    car.setLinvel({ x: -s * forward + c * side, y: 0, z: -c * forward - s * side }, true)
    world.step()
    let a = car.translation(),
      vel = car.linvel()
    p.speed = -vel.x * s - vel.z * c
    const oldAir = p.air
    support(p, a.x, a.z, step, yawRate * p.speed)
    if (p.air || oldAir) car.setTranslation({ x: a.x, y: 0.52 + p.air, z: a.z }, true)
    settle(p, step, (p.speed - before) / step, yawRate * p.speed)
    const impact = clamp((Math.hypot(forward, side) - Math.hypot(vel.x, vel.z) - 1.7) / 16, 0, 1)
    const lateral = vel.x * c - vel.z * s
    p.contact =
      Math.abs(side - lateral) > Math.abs(forward - p.speed)
        ? side > lateral
          ? 3
          : 2
        : forward > p.speed
          ? 0
          : 1
    p.hit = impact > 0.37 && p.impact < 0.14 ? impact : 0
    p.impact = Math.max(p.impact - step * 1.85, impact)
    roll.trip(side - lateral, Math.hypot(forward, side))
  }
  function size(bike) {
    settle(p)
    car.collider(0).setHalfExtents({ x: bike ? 0.25 : 0.86, y: 0.31, z: bike ? 1.08 : 2.09 })
  }
  return { p, car, world, reset, drive, trafficCar, rot, size }
}
export function rot(y) {
  return { x: 0, y: Math.sin(y * 0.5), z: 0, w: Math.cos(y * 0.5) }
}
export function nearestStreet(x, z) {
  if (Math.abs(x) > 425) return projectRoad(x, z)
  x = clamp(x, -LIMIT, LIMIT)
  z = clamp(z, -LIMIT, LIMIT)
  return Math.abs(grid(x) - x) < Math.abs(grid(z) - z) ? [grid(x), z] : [x, grid(z)]
}
export function safeReset(p) {
  if (Math.abs(p.pos.x) > 428) return recoverAt(p)
  let [x, z] = nearestStreet(p.pos.x, p.pos.z)
  if (Math.abs(p.pos.z) > LIMIT + 3 && Math.abs(x - grid(x)) < 13) {
    const dir = Math.sign(p.pos.z)
    return [grid(x) + 3.2 * dir, LIMIT * dir, dir > 0 ? 0 : Math.PI]
  }
  if (Math.abs(p.pos.x) > LIMIT + 3 && Math.abs(z - grid(z)) < 13) {
    const dir = Math.sign(p.pos.x)
    return [LIMIT * dir, grid(z) - 3.2 * dir, (dir * Math.PI) / 2]
  }
  const along = grid(x) === x
  let yaw = along
    ? Math.cos(p.yaw) >= 0
      ? 0
      : Math.PI
    : Math.sin(p.yaw) < 0
      ? -Math.PI / 2
      : Math.PI / 2
  return [x + 3.2 * Math.cos(yaw), z - 3.2 * Math.sin(yaw), yaw]
}
