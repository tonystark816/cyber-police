import { fly } from './airUnit.js'
import { clamp, damp } from './common.js'
import { streetPath, projectRoad, access } from './network.js'

// Kinematic responders follow road nodes, then close the last metres on a clear line of sight.
export function dispatch(sim) {
  const { p, rot } = sim
  const unit = () => {
    const body = sim.trafficCar()
    body.setEnabled(false)
    return { body, active: false, x: 0, z: 0, yaw: 0 }
  }
  const units = Array.from({ length: 5 }, unit),
    blocks = [unit(), unit()]
  const patrol = { units, blocks, level: 0, air: false }
  p.patrol = patrol
  const remove = (u) => {
    u.active = false
    u.body.setEnabled(false)
  }
  function clear() {
    for (const u of [...units, ...blocks]) if (u.active) remove(u)
    Object.assign(patrol, {
      level: 0,
      air: false,
      heli: null,
      nearest: Infinity,
      heat: 0,
      age: 0,
      capture: 0,
      escape: 0,
      roadblock: 12,
      pan: 0,
      cooldown: 0,
    })
  }
  clear()
  function place(u, x, z, yaw) {
    u.active = true
    Object.assign(u, { x, z, yaw, age: 0, repath: 0, v: 12 })
    u.body.setTranslation({ x, y: 0.55, z }, true)
    u.body.setRotation(rot(yaw), true)
    u.body.setNextKinematicTranslation({ x, y: 0.55, z })
    u.body.setNextKinematicRotation(rot(yaw))
    u.body.setEnabled(true)
  }
  function start(level = 1) {
    clear()
    patrol.level = level
    patrol.base = level
  }
  function step(dt, mission = false) {
    const a = patrol,
      s = Math.sin(p.yaw),
      c = Math.cos(p.yaw),
      { x, z } = p.pos
    if (!a.level) {
      a.cooldown -= dt
      a.heat = clamp(a.heat + dt * (p.speed > 42 ? 1 : p.impact > 0.55 ? 2 : -0.65), 0, 2.1)
      if (a.cooldown <= 0 && a.heat >= 2) {
        start()
        return 'wanted'
      }
      return
    }
    a.age += dt
    const level = (a.level = Math.min(5, a.base + Math.floor(a.age / (mission ? 16 : 21))))
    if (level >= 3) fly(a, p, dt)
    a.nearest = Infinity
    for (let i = 0; i < level; i++) {
      const u = units[i]
      if (!u.active) {
        const behind = 34 + i * 16
        let [X, Z] = projectRoad(x + s * behind, z + c * behind)
        if (Math.hypot(X - x, Z - z) < 22) {
          const dest = streetPath(p.pos, [x > 0 ? -208 : 208, z > 0 ? -208 : 208], 22)[0]
          const dx = dest[0] - x,
            dz = dest[1] - z,
            d = Math.hypot(dx, dz) || 1
          ;[X, Z] = projectRoad(x + (dx / d) * behind, z + (dz / d) * behind)
        }
        if (
          Math.hypot(X - x, Z - z) < 18 ||
          units.some((v) => v.active && Math.hypot(v.x - X, v.z - Z) < 6)
        )
          continue
        place(u, X, Z, Math.atan2(X - x, Z - z))
      }
      u.age += dt
      u.repath -= dt
      let d = Math.hypot(u.x - x, u.z - z)
      if (d < a.nearest) {
        a.nearest = d
        a.pan = clamp(((u.x - x) * c - (u.z - z) * s) / Math.max(4, d), -1, 1)
      }
      if (mission && d > 214 && u.age > 5) {
        remove(u)
        continue
      }
      if (u.repath <= 0 || Math.hypot(u.x - u.tx, u.z - u.tz) < 6) {
        let direct = d < 55
        if (direct)
          for (let j = 1; j < 6; j++)
            if (!access(u.x + ((x - u.x) * j) / 6, u.z + ((z - u.z) * j) / 6)) {
              direct = false
              break
            }
        const to = direct ? [x, z] : streetPath(u, [x, z], 10)[0]
        u.tx = to[0]
        u.tz = to[1]
        u.repath = 0.22 + i * 0.014
      }
      const delta = Math.atan2(u.x - u.tx, u.z - u.tz) - u.yaw
      const error = Math.atan2(Math.sin(delta), Math.cos(delta))
      u.yaw += clamp(error, -dt * 3.7, dt * 3.7)
      const dx = -Math.sin(u.yaw),
        dz = -Math.cos(u.yaw)
      let target = Math.min(
        21 + level * 3.1 + i * 0.8,
        Math.max(0, (d - 4.85) * 2.35 + Math.max(0, p.speed) * 0.72),
      )
      if (Math.abs(error) > 0.55) target = Math.min(target, 10)
      if (Math.abs(error) > 1.4 || d < 4.8) target = 0
      for (let v of units)
        if (
          v.active &&
          v !== u &&
          Math.hypot(u.x - v.x, u.z - v.z) < 7 &&
          (v.x - u.x) * dx + (v.z - u.z) * dz > 0
        )
          target = 0
      u.v = damp(u.v, target, target < u.v ? 8 : 1.9, dt)
      const X = u.x + dx * u.v * dt,
        Z = u.z + dz * u.v * dt
      if (access(X, Z)) {
        u.x = X
        u.z = Z
      } else {
        u.v = 0
        u.repath = 0
        ;[u.tx, u.tz] = projectRoad(u.x, u.z)
        u.repath = 0.46
      }
      u.body.setNextKinematicTranslation({ x: u.x, y: 0.55, z: u.z })
      u.body.setNextKinematicRotation(rot(u.yaw))
    }
    for (const u of blocks)
      if (u.active && (u.age += dt) > 9 && Math.hypot(x - u.x, z - u.z) > 24) remove(u)
    if (level >= 2 && (a.roadblock -= dt) <= 0) {
      a.roadblock = level >= 4 ? 10 : 15
      const [X, Z] = projectRoad(x - s * 115, z - c * 115)
      if (
        Math.hypot(x - X, z - Z) > 82 &&
        access(X - s * 6, Z - c * 6) &&
        access(X + s * 6, Z + c * 6)
      ) {
        // Offset the barrier to leave the opposite lane and centre line clear.
        for (let i = 0; i < (level >= 4 ? 2 : 1); i++) {
          let side = 4.1 + i * 4.6
          if (!blocks[i].active && access(X + c * side, Z - s * side))
            place(blocks[i], X + c * side, Z - s * side, p.yaw + Math.PI / 2)
        }
      }
    }
    a.escape = !mission && a.nearest > (a.air ? 123 : 87) ? a.escape + dt : 0
    a.capture = clamp(a.capture + dt * (a.nearest < 10 && Math.abs(p.speed) < 3.6 ? 1 : -2), 0, 4)
    if (a.escape > 6 || a.capture >= 4) {
      const result = a.escape > 6 ? 'escaped' : 'caught'
      clear()
      patrol.cooldown = 13
      return result
    }
  }
  return { patrol, clear, start, step }
}
