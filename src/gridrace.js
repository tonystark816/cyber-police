import { V, clamp } from './common.js'
import { buildCar } from './vehicle.js'

// Four quarter turns joined by straights. Each driver has an independent line,
// acceleration, braking point and exit speed. Progress is measured at real gates.
export function field() {
  return [8, 0, -8].map((line, i) => ({
    line,
    radius: 17 + line,
    cruise: [33, 37, 35][i],
    pull: [7.8, 8.6, 8][i],
    pos: new V(-208 - line, 0, 0),
    speed: 0,
    yaw: 0,
    steer: 0,
    lights: true,
    throttle: 0,
    remaining: 191,
    turning: false,
    corner: 0,
    gate: 0,
    finished: false,
  }))
}
export function compete(run, p, dt, rain) {
  const points = run.mission.points
  run.rank = 1
  const [X, Z] = points[run.gate]
  for (const u of run.field) {
    if (!u.finished) {
      const exit = 12 + u.radius * 0.16 - rain * 1.8
      const limit = u.turning ? exit : Math.min(u.cruise, Math.sqrt(exit ** 2 + 21 * u.remaining))
      const draft = run.field.some(
        (v) => v !== u && v.gate === u.gate && v.speed > u.speed && u.pos.distanceToSquared(v.pos) < 225,
      )
      const correction = limit - u.speed
      u.braking = correction < -0.1
      u.throttle = correction > 0 ? 1 : 0
      u.speed += clamp(correction, -13 * dt, (u.pull + (draft ? 1 : 0)) * dt)
      const d = u.speed * dt
      u.steer = u.turning ? -0.62 : 0
      if (u.turning) u.yaw -= d / u.radius
      u.remaining -= d
      u.pos.x -= d * Math.sin(u.yaw)
      u.pos.z -= d * Math.cos(u.yaw)
      if (u.remaining <= 0) {
        if (u.turning) {
          u.yaw = (-++u.corner * Math.PI) / 2
          u.remaining = 382
        } else u.remaining = (u.radius * Math.PI) / 2
        u.turning = !u.turning
      }
      const [a, b] = points[u.gate]
      if (Math.hypot(u.pos.x - a, u.pos.z - b) < 15.75) {
        u.gate++
        if (u.gate === points.length) {
          u.finished = true
          u.time = run.elapsed
        }
      }
    }
    if (
      u.gate > run.gate ||
      (u.gate === run.gate &&
        Math.hypot(u.pos.x - X, u.pos.z - Z) < Math.hypot(p.pos.x - X, p.pos.z - Z))
    )
      run.rank++
  }
}
export function raceCars(scene) {
  let cars
  return (run, p, t, dt) => {
    if (run?.field && !cars) {
      cars = [0x60d4ff, 0xff2757, 0x9f65ff].map((color, i) => {
        const car = buildCar(scene, color)
        car.choose([1, 3, 0][i], color)
        return car
      })
    }
    cars?.forEach((car, i) => {
      const u = run?.field?.[i]
      const ds = u?.pos.distanceToSquared(p.pos)
      car.group.visible = !!u && !u.finished && ds > 6 && ds < 180 ** 2
      if (car.group.visible) car.update(u, dt, t)
    })
  }
}
