import { phaseAt, stopGap, crossing } from './junction.js'
import { sidewalk } from './sidewalk.js'
import * as T from 'three'
import { rnd, grid, clamp, tint, SIZE, damp } from './common.js'
import { ground } from './network.js'
import { rot } from './physics.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
// All road vehicles share one instanced mesh. The corner signals use the same intersection clock.
function commuter(coarse = false) {
  const parts = []
  function part(geo, x, y, z, c, angle = 0) {
    geo.rotateZ(angle).translate(x, y, z)
    let color = c.isColor ? c : tint(c),
      data = []
    for (let i = 0; i < geo.attributes.position.count; i++) data.push(...color.toArray())
    geo.setAttribute('color', new T.Float32BufferAttribute(data, 3))
    parts.push(geo.index ? geo.toNonIndexed() : geo)
  }
  function box(x, y, z, w, h, d, r, c) {
    part(r && !coarse ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), x, y, z, c)
  }
  box(0, 0.61, 0, 1.86, 0.76, 4.3, 0.22, 0x8794b2)
  box(0, 1.04, 0.17, 1.697, 0.77, 2.46, 0.34, 0x263854)
  box(0, 1.406, 0.19, 1.54, 0.101, 1.971, 0.05, 0xb8bad3)
  box(0, 0.33, 0, 1.884, 0.116, 4.11, 0, 0x161828)
  box(0, 0.733, 2.151, 1.66, 0.08, 0.03, 0, tint(0xff0d34, 9))
  box(0, 0.487, 2.146, 0.43, 0.18, 0.028, 0, 0xd9e4fa)
  for (let s of [1, -1]) {
    box(s * 0.654, 0.748, -2.139, 0.473, 0.112, 0.05, 0, tint(0xa6eeff, 12))
    box(s * 0.847, 1.126, 0.18, 0.038, 0.583, 0.13, 0, 0x101625)
    if (!coarse)
      for (let z of [-1.31, 1.31]) {
        part(new T.CylinderGeometry(0.35, 0.35, 0.24, 14), s * 0.856, 0.35, z, 0x0a101c, Math.PI / 2)
        part(new T.CylinderGeometry(0.218, 0.218, 0.028, 12), s * 0.981, 0.35, z, 0x697688, Math.PI / 2)
      }
  }
  return mergeGeometries(parts)
}
export function traffic(scene, sim) {
  const cars = [],
    r = rnd(339),
    palette = [0xffa9aa, 0xfdeedc, 0xaedbff, 0x9cdba1, 0xd48bff, 0xffce81]
  const dummy = new T.Object3D(),
    mat = new T.MeshBasicMaterial({ vertexColors: true }),
    geo = commuter()
  // Each frame only the populated prefix of the instance arrays changes.
  function upload(mesh, count) {
    mesh.count = count
    if (!count) return
    for (const attr of [mesh.instanceMatrix, mesh.instanceColor]) {
      if (!attr) continue
      attr.clearUpdateRanges()
      attr.addUpdateRange(0, count * attr.itemSize)
      attr.needsUpdate = true
    }
  }
  const fleet = new T.InstancedMesh(geo, mat, 120)
  const far = new T.InstancedMesh(commuter(true), mat, 120)
  far.frustumCulled = fleet.frustumCulled = false
  scene.add(fleet, far)
  for (let i = -4; i <= 4; i++)
    for (let axis of [0, 1])
      for (let sign of [-1, 1])
        for (let j = 0; j < 3; j++) {
          const yaw = axis ? (-sign * Math.PI) / 2 : sign === 1 ? Math.PI : 0,
            q = sim.trafficCar()
          const n = {
            axis,
            shift: 0,
            passing: 0,
            sign,
            yaw,
            body: q,
            offset: i * SIZE + (axis ? 1 : -1) * sign * 8.8,
            along: -388 + j * 280 + r() * 146,
            v: 10,
            max: 11 + r() * 3,
            color: tint(palette[Math.floor(r() * palette.length)]),
          }
          if (!axis && !i && n.along > -24 && n.along < 66) n.along += 100
          q.setRotation(rot(yaw), false)
          cars.push(n)
        }
  // Continuous clockwise commuter circuit along the north and south spans.
  const circuit = new T.CurvePath()
  const pts = [
    [424, -304],
    [1032, -304],
    [1032, 304],
    [424, 304],
  ].map(([x, z]) => new T.Vector3(x, 0, z))
  const entry = (i, d) => pts[i].clone().lerp(pts[(i + d + 4) % 4], 9 / 608)
  for (let i = 0; i < 4; i++) {
    circuit.add(new T.QuadraticBezierCurve3(entry(i, -1), pts[i], entry(i, 1)))
    circuit.add(new T.LineCurve3(entry(i, 1), entry((i + 1) % 4, -1)))
  }
  const length = circuit.getLength()
  const route = circuit.getSpacedPoints(2400)
  const bay = Array.from({ length: 12 }, (_, i) => ({
    along: ((i + 0.5) * length) / 12,
    body: sim.trafficCar(),
    v: 15,
    color: tint(palette[i % palette.length]),
  }))
  let off = false
  for (let c of cars)
    c.neighbors = cars.filter(
      (other) => other !== c && other.axis === c.axis && other.offset === c.offset,
    )
  // Keep every lane running but only involve Rapier near the player's chassis.
  function move(c, x, z, warp, yaw) {
    const near = (x - sim.p.pos.x) ** 2 + (z - sim.p.pos.z) ** 2 < (c.enabled ? 105 : 85) ** 2
    if (c.enabled !== near) {
      c.enabled = near
      c.body.setEnabled(near)
      warp = true
    }
    if (!near) return
    const target = { x, y: 0.57, z }
    if (warp) c.body.setTranslation(target, true)
    c.body.setNextKinematicTranslation(target)
    if (yaw !== undefined) {
      if (warp) c.body.setRotation(rot(yaw), true)
      c.body.setNextKinematicRotation(rot(yaw))
    }
  }
  function update(dt, t, hide = false, initial = false, view = sim.p.pos, drawFrame = true) {
    if (hide !== off) {
      for (let c of [...cars, ...bay]) {
        c.enabled = false
        c.body.setEnabled(false)
      }
      far.visible = fleet.visible = !hide
      off = hide
    }
    if (off) return
    let count = 0,
      distant = 0
    const phase = phaseAt(t)
    for (let c of cars) {
      let { axis, offset, sign, along } = c
      const toLight = (grid(along) - along) * sign
      let gap = stopGap(phase, axis, toLight, c.v)
      let laneError = Math.abs((axis ? sim.p.pos.z : sim.p.pos.x) - offset)
      let ahead = ((axis ? sim.p.pos.x : sim.p.pos.z) - along) * sign
      const room = !c.neighbors.some((o) => Math.abs(o.along - along) < 13)
      if (laneError < 2.25 && ahead > 14 && ahead < 34 && room && Math.abs(sim.p.speed) < 6)
        c.passing = 4.6
      if (c.passing > 0) c.passing -= dt
      const old = c.shift
      c.shift = damp(c.shift, c.passing > 0 ? 5.4 : 0, 2.36, dt)
      offset += c.shift * sign * (axis ? -1 : 1)
      laneError = Math.abs((axis ? sim.p.pos.z : sim.p.pos.x) - offset)
      if (laneError < 2.05 && ahead > 0) gap = Math.min(gap, ahead - 6)
      for (const o of c.neighbors) {
        const dist = (o.along - along) * sign
        if (dist > 0) gap = Math.min(gap, dist - 6)
      }
      c.v = damp(c.v, clamp(gap * 1.18, 0, c.max), 6, dt)
      along += dt * c.v * sign
      const warp = Math.abs(along) > 426
      if (warp) along = -425 * sign
      c.along = along
      const x = axis ? along : offset,
        z = axis ? offset : along
      move(c, x, z, warp || initial)
      if (!drawFrame) continue
      const d2 = (x - view.x) ** 2 + (z - view.z) ** 2
      if (d2 < 40000) {
        dummy.scale.setScalar(1)
        dummy.position.set(x, 0, z)
        dummy.rotation.set(0, c.yaw + (dt ? clamp((c.shift - old) / (dt * 14), -0.23, 0.23) : 0), 0)
        dummy.updateMatrix()
        const draw = d2 < 10000 ? fleet : far,
          index = draw === fleet ? count++ : distant++
        draw.setMatrixAt(index, dummy.matrix)
        draw.setColorAt(index, c.color)
      }
    }
    for (let i = 0; i < bay.length; i++) {
      const b = bay[i],
        k = (b.along * 2400) / length,
        j = Math.floor(k),
        a = route[j],
        next = route[j + 1]
      const x = a.x + (next.x - a.x) * (k - j),
        z = a.z + (next.z - a.z) * (k - j)
      const yaw = Math.atan2(a.x - next.x, a.z - next.z)
      const dx = sim.p.pos.x - x,
        dz = sim.p.pos.z - z,
        cs = Math.cos(yaw),
        sn = Math.sin(yaw)
      const ahead = -sn * dx - cs * dz
      const gap = (length + bay[(i + 1) % bay.length].along - b.along) % length
      const stop = gap < 10 || (ahead > 0 && ahead < 18 && Math.abs(dx * cs - dz * sn) < 2.35)
      b.v = damp(b.v, stop ? 0 : 15, 4, dt)
      b.along = (b.along + dt * b.v) % length
      move(b, x, z, initial, yaw)
      if (!drawFrame) continue
      const d2 = (x - view.x) ** 2 + (z - view.z) ** 2
      if (d2 > 220 ** 2) continue
      const Y = ground(x, z)
      dummy.position.set(x, Y, z)
      dummy.scale.setScalar(1)
      dummy.rotation.set(
        Y < 0 ? Math.atan((ground(x - sn, z - cs) - ground(x + sn, z + cs)) * 0.5) : 0,
        yaw,
        0,
        'YXZ',
      )
      dummy.updateMatrix()
      const draw = d2 < 10000 ? fleet : far,
        index = draw === fleet ? count++ : distant++
      draw.setMatrixAt(index, dummy.matrix)
      draw.setColorAt(index, b.color)
    }
    if (!drawFrame) return
    upload(far, distant)
    upload(fleet, count)
  }
  update(0, 0, false, true)
  const walkers = []
  for (let i = -4; i < 4; i++)
    for (let j = -4; j < 4; j++)
      for (let k = 0; k < 8; k++) {
        const s = k % 2 === 0 ? 1 : -1
        walkers.push({
          x: (i + 0.5) * SIZE,
          z: (j + 0.5) * SIZE,
          side: s,

          t: (k * 0.125 + r() * 0.078) * Math.PI * 2,
          v: 1.13 + r() * 0.52,
          color: tint(palette[Math.floor(r() * palette.length)], 0.42),
        })
      }
  const perimeter = walkers.length
  for (let i = -3; i <= 3; i++)
    for (let j = -3; j <= 3; j++) {
      walkers.push({
        x: i * SIZE,
        z: j * SIZE,
        axis: (i + j + 6) % 2,
        side: (i + 3) % 2 ? -1 : 1,
        color: tint(palette[(i * 3 + j + 18) % palette.length], 0.86),
      })
    }
  const mesh = new T.InstancedMesh(new T.SphereGeometry(1, 6, 4), new T.MeshBasicMaterial(), 1024)
  mesh.layers.set(1)
  mesh.frustumCulled = false
  scene.add(mesh)
  const shade = tint(0x1d2942),
    skin = tint(0xbc8773)
  const pose = {}
  let lastPeople = -1
  function people(p, t, racing = false) {
    if (t - lastPeople < 1 / 48) return
    lastPeople = t
    let n = 0
    for (let i = 0; i < (racing ? perimeter : walkers.length); i++) {
      const a = walkers[i]
      if ((p.x - a.x) ** 2 + (p.z - a.z) ** 2 > 12200) {
        if (i < perimeter) i += 7
        continue
      }
      const cross = i >= perimeter
      const { x, z, yaw, stride: walk } = cross ? crossing(a, t, pose) : sidewalk(a, t, p, pose)
      const sn = Math.sin(yaw),
        cs = Math.cos(yaw)
      const bob = 0.035 * Math.abs(walk)
      function part(i, y, j, w, b, d, col, angle = 0) {
        dummy.position.set(
          x + cs * i + sn * j,
          y + (cross ? pose.height : 0.22) + bob,
          z + cs * j - sn * i,
        )
        dummy.rotation.set(angle, yaw, 0, 'YXZ')
        dummy.scale.set(w, b, d)
        dummy.updateMatrix()
        mesh.setMatrixAt(n, dummy.matrix)
        mesh.setColorAt(n++, col)
      }
      part(0, 1.121, 0, 0.271, 0.425, 0.187, a.color)
      part(0, 1.629, 0, 0.149, 0.196, 0.145, skin)
      part(0, 1.734, 0, 0.16, 0.12, 0.156, shade)
      for (let s of [-1, 1]) {
        part(s * 0.115, 0.456, s * walk * 0.103, 0.104, 0.485, 0.112, shade, walk * s * 0.39)
        part(s * 0.265, 1.117, -s * walk * 0.097, 0.076, 0.347, 0.074, a.color, -walk * s * 0.42)
      }
    }
    upload(mesh, n)
  }
  function passing(p) {
    if (off) return
    let best = 35,
      pan = 0,
      level = 0
    for (let c of cars) {
      const x = (c.axis ? c.along : c.offset) - p.pos.x,
        z = (c.axis ? c.offset : c.along) - p.pos.z
      const dist = Math.hypot(x, z)
      if (dist > best || c.v < 1) continue
      best = dist
      pan = clamp((x * Math.cos(p.yaw) - z * Math.sin(p.yaw)) / Math.max(4, dist), -1, 1)
      level = (1 - dist / 35) ** 2 * c.v * 0.038
    }
    return { pan, level }
  }
  return { update, people, fleet, geo, passing }
}
