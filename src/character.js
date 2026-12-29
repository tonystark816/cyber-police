import { climbingSurface } from './stops.js'
import { access, ground } from './network.js'
import * as T from 'three'
import { V, clamp, damp, grid, tint } from './common.js'
const surface = (color, metalness = 0.15) =>
  new T.MeshStandardMaterial({ color, metalness, roughness: 0.39 })
const blocked = (x, z) => !access(x, z, true)
export function pilot(scene, sim) {
  const root = new T.Group(),
    rig = new T.Group()
  scene.add(root)
  root.add(rig)
  root.visible = false
  const boots = surface(0x0a1022),
    suit = surface(0x25263e),
    coat = surface(0xff8a0a),
    metal = surface(0x1c385d, 0.9)
  const trim = new T.MeshBasicMaterial({ color: tint(0x62f5ff, 2.5) })
  function part(parent, m, x, y, z, w, h, d) {
    const piece = new T.Mesh(new T.SphereGeometry(1, 16, 10), m)
    piece.scale.set(w / 2, h / 2, d / 2)
    piece.position.set(x, y, z)
    parent.add(piece)
    return piece
  }
  function joint(parent, x, y, z) {
    const q = new T.Group()
    q.position.set(x, y, z)
    parent.add(q)
    return q
  }
  const torso = joint(rig, 0, 0.926, 0)
  part(torso, suit, 0, 0.215, 0, 0.451, 0.642, 0.3)
  part(torso, coat, 0, 0.387, 0, 0.54, 0.425, 0.336)
  part(torso, boots, 0, 0.076, 0, 0.448, 0.138, 0.34)
  part(torso, boots, 0, 0.527, 0, 0.308, 0.2, 0.28)
  part(torso, metal, 0, 0.337, 0.132, 0.29, 0.384, 0.125)
  for (let k = -1; k < 2; k++)
    part(torso, trim, k * 0.055, 0.35, 0.2, 0.024, 0.153, 0.01).rotation.z = -0.35
  const head = joint(torso, 0, 0.724, -0.023)
  part(head, boots, 0, 0, 0, 0.367, 0.416, 0.395)
  part(head, metal, 0, 0.019, -0.063, 0.379, 0.26, 0.393)
  part(head, coat, 0, 0.102, 0.014, 0.37, 0.254, 0.405)
  part(head, trim, 0, 0.025, -0.026, 0.386, 0.028, 0.423)
  const limbs = [1, -1].map((s) => {
    const arm = joint(torso, 0.28 * s, 0.45, 0)
    part(arm, coat, 0, -0.126, 0, 0.162, 0.39, 0.18)
    part(arm, trim, 0, -0.202, 0, 0.168, 0.037, 0.18)
    const elbow = joint(arm, 0, -0.28, 0)
    part(elbow, suit, 0, -0.133, 0, 0.139, 0.344, 0.153)
    part(elbow, boots, 0, -0.319, 0, 0.123, 0.167, 0.153)
    const thigh = joint(rig, 0.119 * s, 0.925, 0)
    part(thigh, suit, 0, -0.203, 0, 0.221, 0.55, 0.26)
    const shin = joint(thigh, 0, -0.414, 0)
    part(shin, suit, 0, -0.165, 0, 0.181, 0.46, 0.204)
    part(shin, boots, 0, -0.391, -0.049, 0.19, 0.173, 0.34)
    part(shin, trim, 0, -0.322, 0, 0.183, 0.023, 0.185)
    return { s, arm, elbow, thigh, shin }
  })
  const actor = {
    walk: true,
    pos: new V(),
    yaw: 0,
    speed: 0,
    impact: 0,
    stamina: 1,
    rpm: 0,
    throttle: 0,
    slip: 0,
    gear: 0,
  }
  let jump = 0,
    vy = 0,
    phase = 0,
    stance = 0,
    lock = false
  // Blend the rendered skeleton between the seat and the live walking pose.
  // Keep collision and controls responsive, even if the player moves immediately.
  const startPose = new V()
  let entering = false
  function enter() {
    const p = sim.p
    const dx = actor.pos.x - p.pos.x,
      dz = actor.pos.z - p.pos.z
    p.door = dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw) < 0 ? -1 : 1
    startPose.copy(actor.pos)
    entering = true
    p.doorTime = 1
  }
  function transfer() {
    const p = sim.p
    if (!p.doorTime || p.tumble) {
      if (entering) root.visible = false
      entering = false
      return
    }
    const progress = entering ? p.doorTime : 1 - p.doorTime
    const u = clamp((progress - 0.09) / 0.76, 0, 1)
    const f = u * u * (3 - 2 * u)
    const seat = 1 - f
    if (!seat && !entering) return
    const bike = p.model === 2
    root.visible = progress > 0.1 && (!bike || !entering || progress > 0.42)
    const side = p.door
    const dx = Math.cos(p.yaw) * side,
      dz = -Math.sin(p.yaw) * side
    const height = bike ? 0.07 : p.model === 1 ? -0.25 : -0.47
    const width = bike ? 0.22 : 0.59
    root.position
      .set(p.pos.x + dx * width, p.pos.y + height, p.pos.z + dz * width)
      .lerp(entering ? startPose : actor.pos, f)
    const arc = Math.sin(f * Math.PI)
    root.position.y += arc * (bike ? 0.18 : 0.07)
    root.rotation.y = p.yaw - side * arc * 0.85
    if (entering) rig.position.y = 0
    torso.rotation.x = -0.45 * seat - 0.27 * arc
    torso.rotation.y = side * arc * 0.28
    for (const { s, thigh, shin, arm, elbow } of limbs) {
      const lead = s === side
      thigh.rotation.x = seat * 1.25 + arc * (lead ? 0.14 : 0.66)
      shin.rotation.x = -seat * 1.33 - arc * (lead ? 0.26 : 0.82)
      arm.rotation.x = 0.89 * seat + arc * (lead ? 1.09 : 0.28) - 0.17
      elbow.rotation.x = 0.39 + 0.77 * seat
    }
  }
  function exit() {
    const { p } = sim
    let s = 1,
      x,
      z
    for (s of [-1, 1]) {
      x = p.pos.x + Math.cos(p.yaw) * 1.79 * s
      z = p.pos.z - Math.sin(p.yaw) * 1.79 * s
      if (!blocked(x, z)) break
    }
    if (blocked(x, z) || climbingSurface(x, z) >= 0) {
      const safe = [-1, 1]
        .map((dir) => [p.pos.x + Math.sin(p.yaw) * dir * 3, p.pos.z + Math.cos(p.yaw) * dir * 3])
        .find(([x, z]) => !blocked(x, z) && climbingSurface(x, z) < 0)
      if (!safe) return false
      ;[x, z] = safe
    }
    sim.reset(p.pos.x, p.pos.z, p.yaw)
    entering = false
    p.door = s > 0 ? 1 : -1
    p.doorTime = 1
    actor.pos.set(x, ground(x, z), z)
    actor.yaw = actor.look = p.yaw
    actor.speed = 0
    root.visible = true
    jump = vy = 0
    root.position.copy(actor.pos)
    root.rotation.y = p.yaw
    actor.climbing = false
    return true
  }
  function step(input, yaw, dt, t) {
    const sprint = input.boost && actor.stamina > 0.01 && !input.crouch
    const amount = Math.min(1, Math.hypot(input.gas, input.turn))
    actor.speed = damp(actor.speed, amount * (input.crouch ? 1.82 : sprint ? 7.9 : 3.86), 14, dt)
    actor.stamina = clamp(actor.stamina + dt * (sprint && amount ? -0.152 : 0.09), 0, 1)
    const dir = yaw + Math.atan2(input.turn, input.gas)
    if (amount)
      actor.yaw +=
        Math.atan2(Math.sin(dir - actor.yaw), Math.cos(dir - actor.yaw)) * (1 - Math.exp(-14 * dt))
    const v = actor.pos,
      d = actor.speed * dt
    const x = v.x - Math.sin(actor.yaw) * d,
      z = v.z - Math.cos(actor.yaw) * d
    const ledge = climbingSurface(x, z)
    if (
      ledge >= 0 &&
      climbingSurface(v.x, v.z) < 0 &&
      input.brake &&
      !actor.climbing &&
      actor.stamina > 0.14
    ) {
      actor.climbing = true
      actor.stamina -= 0.14
    }
    const hit = (x, z) => {
      const dx = sim.p.pos.x - x,
        dz = sim.p.pos.z - z,
        s = Math.sin(sim.p.yaw),
        c = Math.cos(sim.p.yaw)
      if (climbingSurface(x, z) >= 0 && jump < 1.51) return true
      return blocked(x, z) || (Math.abs(dx * c - dz * s) < 1.29 && Math.abs(dx * s + dz * c) < 2.56)
    }
    if (!hit(x, v.z)) v.x = x
    if (!hit(v.x, z)) v.z = z
    if (actor.climbing) {
      vy = 3.8
      if (jump >= 1.55) {
        vy = 0
        actor.climbing = false
      }
    } else if (input.brake && !lock && jump <= 0) vy = 5.7
    lock = input.brake
    vy -= 14 * dt
    const platform = climbingSurface(v.x, v.z) >= 0
    jump = Math.max(platform ? 1.55 : 0, jump + vy * dt)
    if ((platform && jump === 1.55) || jump === 0) vy = 0
    v.y =
      ground(v.x, v.z) +
      jump +
      (Math.abs(v.x) < 429 && Math.abs(grid(v.x) - v.x) > 13 && Math.abs(grid(v.z) - v.z) > 13
        ? 0.214
        : 0)
    stance = damp(stance, input.crouch ? 1 : 0, 8, dt)
    root.position.copy(v)
    root.rotation.y = actor.yaw
    const gait = Math.min(1, actor.speed * 0.27)
    phase += dt * (5.4 + actor.speed * 1.17)
    rig.position.y = Math.abs(Math.cos(phase)) * 0.045 * gait - 0.27 * stance + 0.01 * Math.sin(t * 3)
    torso.rotation.x = -0.22 * gait - 0.32 * stance
    torso.rotation.y = Math.cos(phase) * 0.1 * gait
    for (let { s, arm, elbow, thigh, shin } of limbs) {
      const stride = Math.sin(phase) * s * gait
      thigh.rotation.x = 0.73 * stride + 0.71 * stance + (jump > 0 && !platform ? 0.42 * s : 0)
      shin.rotation.x =
        -Math.max(0, Math.cos(phase) * s) * gait * 0.94 -
        1.31 * stance -
        (jump > 0 && !platform ? 0.41 : 0)
      arm.rotation.x = actor.climbing ? 2.43 : -0.75 * stride - 0.17
      elbow.rotation.x = 0.37 + gait * 0.73
    }
  }
  return {
    coat,
    actor,
    enter,
    transfer,
    exit,
    step,
    show: () => (root.visible = true),
    hide: () => {
      root.visible = false
      entering = false
    },
  }
}
