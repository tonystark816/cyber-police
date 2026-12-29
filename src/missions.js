import { field, compete } from './gridrace.js'
import * as T from 'three'
import { ground, streetPath, ridge } from './network.js'
import { buildCar } from './vehicle.js'
import { V, grid, clamp, tint, Batch, bitmap, halos } from './common.js'
import { nearestStreet, start } from './physics.js'
const sample = (i) => [ridge[i].x, ridge[i].z]
export const events = [
  {
    name: 'Midnight Run',
    type: 'Street race',
    desc: 'Beat the pink pace car through eight gates. This is a non-contact race.',
    reward: 3200,
    par: 51,
    start,
    points: [
      [0, -104],
      [0, -208],
      [104, -208],
      [208, -208],
      [208, -104],
      [208, 0],
      [104, 0],
      [0, 0],
    ],
  },
  {
    name: 'Voltage',
    type: 'Time trial',
    desc: 'Clear the inner loop in 68 seconds. Use boost on the long straights.',
    reward: 4600,
    par: 68,
    start: [-204.6, 208, 0],
    points: [
      [-208, 0],
      [-208, -104],
      [-104, -104],
      [-104, -312],
      [104, -312],
      [104, -104],
      [0, -104],
      [0, 104],
      [-208, 104],
    ],
  },
  {
    name: 'Night Courier',
    type: 'Delivery',
    desc: 'Deliver the case in 75 seconds. Heavy impacts add three seconds to your time.',
    reward: 5100,
    par: 75,
    start: [315.4, 312, 0],
    points: [
      [312, 104],
      [208, 104],
      [208, -104],
      [104, -104],
      [104, 0],
      [-104, 0],
      [-104, 208],
      [-312, 208],
    ],
  },
  {
    name: 'Skyline Express',
    type: 'Checkpoint sprint',
    desc: 'Cross Azure Bay, turn south at the airport and dive through the tunnel.',
    reward: 5600,
    par: 78,
    start: [316, 3.4, -Math.PI / 2],
    points: [
      [416, 0],
      [573, 0],
      [728, 0],
      [1040, 0],
      [1040, 312],
      [884, 312],
      [728, 312],
      [573, 312],
      [416, 312],
    ],
  },
  {
    name: 'High Road',
    type: 'Hill climb',
    desc: 'Thread the switchbacks of Summit Pass and descend through Hikari Villas.',
    reward: 7300,
    par: 106,
    start: [-416, -315.4, Math.PI / 2],
    points: [...Array.from({ length: 40 }, (_, i) => sample(5 * (i + 1))), [-352, 312]],
  },
  {
    name: 'Redline',
    type: 'Police pursuit',
    pursuit: true,
    desc: 'Outrun the patrol to Port Sora. Stay mobile and dodge partial roadblocks.',
    reward: 8000,
    par: 84,
    start: [-204.6, 208, 0],
    points: [
      [-208, 0],
      [0, 0],
      [0, -312],
      [312, -312],
      [573, -312],
      [728, -312],
      [728, -104],
      [728, 0],
      [1040, 0],
    ],
  },
  {
    name: 'Crown Circuit',
    type: 'Four-car race',
    grid: true,
    desc: 'Beat three non-contact rivals around the financial district. Brake before the four corners.',
    reward: 8500,
    par: 81,
    start: [-204.6, 0, 0],
    points: [
      [-208, -208],
      [208, -208],
      [208, 208],
      [-208, 208],
      [-208, 0],
    ],
  },
  {
    name: 'Air Mail',
    type: 'Stunt sprint',
    jump: true,
    desc: 'Land a 20 m jump over the airport crest and cross the finish before time expires.',
    reward: 3900,
    par: 24,
    start: [522, 3.4, -Math.PI / 2],
    points: [
      [626, 0],
      [728, 0],
      [820, 0],
      [1015, 0],
    ],
  },
  {
    name: 'Lifeline',
    type: 'Medical dispatch',
    reward: 6200,
    par: 56,
    desc: 'Exit Sora. Turn left for the tunnel or right for the crest. Deliver medical supplies. Hard hits add 3 s.',
    start: [1115, 156, Math.PI / 2],
    points: [
      [1040, 156],
      [1040, 0],
      [728, 0],
      [416, 0],
      [208, 0],
      [0, 0],
    ],
    alternate: [
      [1040, 156],
      [1040, 312],
      [728, 312],
      [416, 312],
      [208, 312],
      [0, 312],
    ],
  },
]
export const stashes = [
  [-312, -312],
  [0, 312],
  [312, -312],
  [208, 208],
  [-208, -104],
  [-104, 104],
  [416, 0],
  [-416, 312],
  [572, -312],
  [1040, -150],
  [728, 145],
  [886, 312],
  sample(36),
  sample(97),
  sample(158),
  sample(180),
]
export function clock(t) {
  t = Math.max(0, t)
  return (
    [Math.floor(t / 60), Math.floor(t % 60)].map((n) => String(n).padStart(2, '0')).join(':') +
    '.' +
    String(Math.floor((t % 1) * 100)).padStart(2, '0')
  )
}
export function navRoute(pos, target) {
  if (!target) return []
  if (Math.abs(pos.x) > 420 || Math.abs(target[0]) > 420) return streetPath(pos, target)
  const [x, z] = nearestStreet(pos.x, pos.z),
    [a, b] = target,
    path = [[x, z]]
  if (x !== a && z !== b) {
    if (x === grid(x) && b === grid(b)) path.push([x, b])
    else if (z === grid(z) && a === grid(a)) path.push([a, z])
    else if (x === grid(x)) path.push([x, grid(z)], [a, grid(z)])
    else path.push([grid(x), z], [grid(x), b])
  }
  path.push(target)
  return path.filter((q, i) => i === path.length - 1 || Math.hypot(pos.x - q[0], pos.z - q[1]) > 8)
}
export function makeRun(index) {
  const mission = events[index]
  return {
    index,
    mission,
    field: mission.grid ? field() : null,
    rank: 1,
    longest: 0,
    elapsed: -3,
    gate: 0,
    penalty: 0,
    lock: 0,
    done: false,
    won: false,
  }
}
export function advance(run, p, dt, rain = 0.9) {
  if (run.done) return
  const old = run.elapsed
  run.elapsed += dt
  run.lock -= dt
  if (run.elapsed < 0) return Math.ceil(-old) !== Math.ceil(-run.elapsed) ? 'tick' : null
  if (old < 0) return 'go'
  if (run.field) compete(run, p, dt, rain)
  run.longest = Math.max(run.longest, p.landed || 0)
  if (run.mission.alternate && !run.branch && run.gate === 1 && Math.abs(p.pos.z - 156) > 16) {
    const south = p.pos.z > 156
    run.branch = south ? 'Tunnel' : 'Crest'
    if (south) run.mission = { ...run.mission, points: run.mission.alternate }
  }
  if ((run.index === 2 || run.mission.alternate) && p.impact > 0.36 && run.lock <= 0) {
    run.penalty += 3
    run.lock = 1.4
    return 'damage'
  }
  const [x, z] = run.mission.points[run.gate]
  if (Math.hypot(x - p.pos.x, z - p.pos.z) < 15.75) {
    run.gate++
    if (run.gate === run.mission.points.length) {
      run.done = true
      run.won =
        run.elapsed + run.penalty <= run.mission.par &&
        (!run.field || !run.field.some((u) => u.finished)) &&
        (!run.mission.jump || run.longest >= 20)
      return 'finish'
    }
    return 'gate'
  }
  if (run.index !== 0 && run.elapsed + run.penalty >= run.mission.par) {
    run.done = true
    return 'finish'
  }
}
export function restartPoint(run) {
  if (!run.gate) return run.mission.start
  const [x, z] = run.mission.points[run.gate - 1],
    [a, b] = run.mission.points[run.gate]
  return [x, z, Math.atan2(x - a, z - b)]
}
export function course(scene, profile) {
  const gate = new T.Group(),
    poles = new Batch(),
    haze = []
  for (let s of [1, -1]) {
    poles.box(10.8 * s, 3.08, 0, 0.22, 6.16, 0.28, tint(0xdaff12, 3))
    poles.box(10.36 * s, 2.83, 0, 0.1, 5.66, 0.22, tint(0xdaff12, 2))
    poles.box(9.9 * s, 6.1, 0, 2, 0.12, 0.24, tint(0xe4ff27, 2))
    haze.push([10.8 * s, 2, 0, tint(0xdfff20, 0.8), 3])
  }
  poles.box(0, 0.03, 0, 21.6, 0.018, 0.22, tint(0xcdff11, 1.6))
  poles.build(gate, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
  halos(haze, gate)
  scene.add(gate)
  const marker = new T.Mesh(
    new T.PlaneGeometry(5.6, 1.94),
    new T.MeshBasicMaterial({ side: T.DoubleSide, transparent: true, alphaTest: 0.2 }),
  )
  marker.position.y = 6.1
  gate.add(marker)
  const signs = ['↑', '↰', '↱', 'FINISH', 'GPS', '↔'].map((v, i) =>
    bitmap(512, 164, (g) => {
      g.fillStyle = '#dfff25'
      g.beginPath()
      g.moveTo(28, 0)
      g.lineTo(512, 0)
      g.lineTo(484, 164)
      g.lineTo(0, 164)
      g.closePath()
      g.fill()
      g.fillStyle = '#0b0f16'
      g.font = i < 3 ? 'bold 152px Arial' : 'italic 900 95px Arial'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText(v, 256, 83)
    }),
  )
  const paceCar = buildCar(scene, 0xff165e)
  const ghost = paceCar.group
  const aero = new Batch()
  for (let s of [-1, 1]) {
    aero.box(s * 0.63, 1.01, 2.02, 0.046, 0.46, 0.17, 0x262135)
    aero.box(s * 1.03, 1.23, 2.04, 0.047, 0.23, 0.41, 0xff165e)
  }
  aero.box(0, 1.216, 2.02, 2.08, 0.056, 0.274, 0x1c2233)
  aero.box(0, 1.23, 2.16, 2.05, 0.027, 0.016, tint(0xff096f, 3))
  aero.build(ghost, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
  let prevTime = 0
  const points = [new V(-3, 0, 20), ...events[0].points.map(([x, z]) => new V(x, 0, z))]
  const route = new T.CurvePath()
  let last = points[0]
  for (let i = 1; i < points.length; i++) {
    const a = points[i],
      b = points[i + 1]
    const before = b ? a.clone().lerp(last, 12 / last.distanceTo(a)) : a
    route.add(new T.LineCurve3(last, before))
    if (b) {
      last = a.clone().lerp(b, 12 / a.distanceTo(b))
      route.add(new T.QuadraticBezierCurve3(before, a, last))
    }
  }
  const rings = stashes.map(([x, z], i) => {
    const r = new T.Mesh(
      new T.TorusGeometry(0.85, 0.09, 8, 30),
      new T.MeshBasicMaterial({ color: tint(0x23fff2, 4) }),
    )
    r.add(
      new T.Mesh(
        new T.OctahedronGeometry(0.46),
        new T.MeshBasicMaterial({ color: 0x51ffdc, wireframe: true }),
      ),
    )
    r.position.set(x, ground(x, z) + 1.5, z)
    scene.add(r)
    return r
  })
  function update(run, wp, p, t, roaming, collect) {
    ghost.visible = run?.index === 0
    if (ghost.visible) {
      const u = clamp(
        (run.elapsed - Math.min(1.3, Math.max(0, 1.3 * (1 - Math.exp(-run.elapsed * 0.8))))) /
          (run.mission.par - 0.35),
        0,
        1,
      )
      const pos = route.getPoint(u),
        direction = route.getTangent(u)
      const yaw = Math.atan2(-direction.x, -direction.z)
      const delta = clamp(run.elapsed - prevTime, 0, 0.1)
      const speed = run.elapsed > 0 && u < 1 ? route.getLength() / run.mission.par : 0
      const next = route.getTangent(Math.min(1, u + 0.008))
      const steer = clamp((direction.z * next.x - direction.x * next.z) * 1.5, -1, 1)
      const distance = pos.distanceTo(p.pos)
      ghost.visible = distance < 150 && distance > 2.4
      if (ghost.visible)
        paceCar.update(
          { pos, yaw, speed, steer, throttle: 1, lights: true, braking: Math.abs(steer) > 0.25 },
          delta,
          t,
        )
      prevTime = run.elapsed
    }
    rings.forEach((r, i) => {
      r.visible = roaming && !profile.found.includes(i) && r.position.distanceToSquared(p.pos) < 205 ** 2
      if (!r.visible) return
      r.rotation.y = t * 1.8
      r.position.y = ground(r.position.x, r.position.z) + 1.61 + 0.2 * Math.sin(3 * t)
      if (r.position.distanceTo(p.pos) < 4.6) {
        r.visible = false
        profile.found.push(i)
        collect(i)
      }
    })
    const points = run?.mission.points,
      goal = run ? points[run.gate] : wp
    gate.visible = !!goal
    if (!goal) return null
    const [x, z] = goal,
      from = run ? (run.gate ? points[run.gate - 1] : run.mission.start) : [p.pos.x, p.pos.z]
    const dx = x - from[0],
      dz = z - from[1]
    const next = points?.[run.gate + 1]
    const cross = next ? dx * (next[1] - z) - dz * (next[0] - x) : 0
    const turn = Math.abs(cross) > Math.hypot(dx, dz) * 36 ? Math.sign(cross) : 0
    const sign = run ? (next ? (turn === 0 ? 0 : turn < 0 ? 1 : 2) : 3) : 4
    gate.position.set(x, ground(x, z), z)
    gate.rotation.y = run ? Math.atan2(-dx, -dz) : Math.atan2(p.pos.x - x, p.pos.z - z)
    marker.material.map = signs[run?.mission.alternate && run.gate === 0 ? 5 : sign]
    marker.position.y = 6.28 + Math.sin(t * 3) * 0.19
    const distance = Math.round(Math.hypot(x - p.pos.x, z - p.pos.z))
    if (!run) {
      const route = navRoute(p.pos, goal)
      const corner = route[0],
        after = route[1]
      if (after) {
        const vx = corner[0] - p.pos.x,
          vz = corner[1] - p.pos.z
        const cross = vx * (after[1] - corner[1]) - vz * (after[0] - corner[0])
        return {
          goal: corner,
          sign:
            Math.abs(cross) <
            Math.hypot(vx, vz) * Math.hypot(after[1] - corner[1], after[0] - corner[0]) * 0.37
              ? 0
              : cross < 0
                ? 1
                : 2,
          distance: Math.round(Math.hypot(vx, vz)),
          remaining: distance,
        }
      }
    }
    return { goal, sign, distance, remaining: distance }
  }
  return { update, ghost }
}
