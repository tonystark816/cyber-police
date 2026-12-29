import { clamp, damp, grid } from './common.js'
import { ground, streetPath, tunnel, projectRoad } from './network.js'

// Keep the rotor clear of the two rows of buildings along each downtown street.
function clear(x, z) {
  return (
    Math.abs(x) > 428 || Math.abs(z) > 428 || Math.min(Math.abs(grid(x) - x), Math.abs(grid(z) - z)) < 9
  )
}
function sight(x, z, X, Z) {
  const steps = Math.ceil(Math.hypot(X - x, Z - z) / 4)
  for (let i = 1; i < steps; i++)
    if (!clear(x + ((X - x) * i) / steps, z + ((Z - z) * i) / steps)) return false
  return true
}
export function fly(a, p, dt) {
  const { x, z } = p.pos,
    covered = tunnel(x, z)
  const sx = -Math.sin(p.yaw),
    sz = -Math.cos(p.yaw)
  let h = a.heli
  if (!h) {
    let d = 32
    while (d > 0 && !sight(x, z, x + sx * d, z + sz * d)) d -= 4
    while (d > 0 && !clear(x + sx * d, z + sz * d)) d -= 2
    const [hx, hz] = clear(x + sx * d, z + sz * d) ? [x + sx * d, z + sz * d] : projectRoad(x, z)
    h = a.heli = {
      x: hx,
      z: hz,
      y: ground(x, z) + 18,
      yaw: p.yaw + Math.PI,
      bank: 0,
      vx: 0,
      vz: 0,
      plan: 0,
      aimX: x,
      aimZ: z,
      lastX: x,
      lastZ: z,
    }
  }
  const dist = Math.hypot(h.x - x, h.z - z)
  h.plan -= dt
  if (h.plan <= 0) {
    h.plan = 0.12
    h.sees = dist < 96 && sight(h.x, h.z, x, z)
    if (!covered) {
      h.lastX = x
      h.lastZ = z
    }
    const lead = covered ? 0 : 29 + 6 * Math.sin(a.age * 0.58)
    let X = h.lastX + sx * lead,
      Z = h.lastZ + sz * lead
    if (!clear(X, Z) || !sight(h.lastX, h.lastZ, X, Z)) {
      X = h.lastX
      Z = h.lastZ
    }
    if (!clear(X, Z)) [X, Z] = projectRoad(X, Z)
    if (!sight(h.x, h.z, X, Z)) {
      const route = streetPath(h, [X, Z], 5)
      ;[X, Z] = route[0]
    }
    h.tx = X
    h.tz = Z
  }
  const dx = h.tx - h.x,
    dz = h.tz - h.z
  const gain = Math.min(2.6, 61 / Math.max(1, Math.hypot(dx, dz)))
  h.vx = damp(h.vx, dx * gain, 4, dt)
  h.vz = damp(h.vz, dz * gain, 4, dt)
  const X = h.x + h.vx * dt,
    Z = h.z + h.vz * dt
  if (clear(X, Z)) {
    h.x = X
    h.z = Z
  } else {
    if (clear(X, h.z)) h.x = X
    else h.vx = 0
    if (clear(h.x, Z)) h.z = Z
    else h.vz = 0
    h.plan = Math.min(0.05, h.plan)
  }
  const desired = Math.atan2(h.x - h.lastX, h.z - h.lastZ)
  const turn = Math.atan2(Math.sin(desired - h.yaw), Math.cos(desired - h.yaw))
  h.yaw += clamp(turn, -2.4 * dt, 2.4 * dt)
  h.bank = damp(h.bank, clamp(turn * 0.22, -0.32, 0.32), 4, dt)
  h.y = damp(h.y, Math.max(0, ground(h.x, h.z), p.pos.y) + 18 + Math.sin(a.age * 1.7), 3, dt)
  a.air = !!h.sees && !covered && dist < 96
  h.aimX = damp(h.aimX, a.air ? x : h.lastX + Math.sin(a.age) * 8, 9, dt)
  h.aimZ = damp(h.aimZ, a.air ? z : h.lastZ + Math.cos(a.age) * 8, 9, dt)
}
