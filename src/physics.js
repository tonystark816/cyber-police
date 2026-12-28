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
    wall(s * 429.25, 0, 0.59, 430)
    wall(0, s * 429.25, 430, 0.59)
  }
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
  function reset(x = start[0], z = start[1], yaw = 0) {
    depleted = false
    cut = 0
    p.yaw = yaw
    p.speed = p.steer = p.slip = p.impact = p.throttle = 0
    p.boost = 1
    p.rpm = 960
    p.gear = 1
    p.boosting = p.braking = false
    car.setTranslation({ x, y: 0.52, z }, true)
    car.setLinvel({ x: 0, y: 0, z: 0 }, true)
    car.setRotation(rot(yaw), true)
    p.pos.set(x, 0, z)
  }
  reset()
  const levels = [0, 15, 26, 36, 46, 55, 68]
  function drive(input, rain) {
    let v = car.linvel(),
      s = Math.sin(p.yaw),
      c = Math.cos(p.yaw)
    let forward = -s * v.x - c * v.z,
      side = c * v.x - s * v.z,
      spd = Math.abs(forward)
    const brake = input.gas * forward < -0.55
    const grip = (1 - 0.22 * rain) * p.grip
    p.throttle = brake ? 0 : Math.abs(input.gas)
    p.braking = brake || input.brake
    p.steer = damp(p.steer, input.turn, Math.abs(input.turn) > 0.05 ? 9 : 14, step)
    if (p.boost <= 0) depleted = true
    if (p.boost > 0.15) depleted = false
    p.boosting = !!input.boost && !depleted && p.boost > 0 && input.gas > 0 && !p.braking && forward > 1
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
    const torque = (10.8 - 0.085 * spd) * p.power * (cut > 0 ? 0.24 : 1)
    const accel = brake ? 19 * grip : input.gas > 0 ? torque + (p.boosting ? 9 : 0) : 7.7
    forward += input.gas * accel * step
    const drag = 0.00268 * forward * forward + (input.gas ? 0.17 : 1.9) + (input.brake ? 12 : 0)
    forward = clamp(Math.sign(forward) * Math.max(0, Math.abs(forward) - drag * step), -13, 67)
    const yawRate =
      p.steer *
      Math.sign(forward) *
      Math.min(spd * 0.214, 2.26 / (1 + spd * 0.028)) *
      (input.brake ? 1.59 : 1)
    p.yaw += yawRate * step
    // Preserve lateral momentum through the change of basis. Wet tires scrub it more slowly.
    side += yawRate * forward * step
    side *= Math.exp(-(input.brake ? 2.35 : 11.8) * grip * step)
    p.slip = side
    forward *= Math.exp(-Math.abs(side) * 0.024 * step)
    c = Math.cos(p.yaw)
    s = Math.sin(p.yaw)
    car.setRotation(rot(p.yaw), true)
    car.setLinvel({ x: -s * forward + c * side, y: 0, z: -c * forward - s * side }, true)
    world.step()
    let a = car.translation(),
      vel = car.linvel()
    p.pos.set(a.x, 0, a.z)
    p.speed = -vel.x * s - vel.z * c
    p.impact = Math.max(
      p.impact - step * 1.85,
      clamp((Math.hypot(forward, side) - Math.hypot(vel.x, vel.z) - 1.7) / 16, 0, 1),
    )
  }
  return { p, car, world, reset, drive, trafficCar, rot }
}
export function rot(y) {
  return { x: 0, y: Math.sin(y * 0.5), z: 0, w: Math.cos(y * 0.5) }
}
export function nearestStreet(x, z) {
  x = clamp(x, -LIMIT, LIMIT)
  z = clamp(z, -LIMIT, LIMIT)
  return Math.abs(grid(x) - x) < Math.abs(grid(z) - z) ? [grid(x), z] : [x, grid(z)]
}
export function safeReset(p) {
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
