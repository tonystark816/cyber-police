import * as T from 'three'
import { rnd, grid, clamp, tint, SIZE, damp } from './common.js'
import { rot } from './physics.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
// All road vehicles share one instanced mesh. The corner signals use the same two-phase clock.
function commuter() {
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
    part(r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), x, y, z, c)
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
  const fleet = new T.InstancedMesh(geo, mat, 120)
  fleet.frustumCulled = false
  scene.add(fleet)
  for (let i = -4; i <= 4; i++)
    for (let axis of [0, 1])
      for (let sign of [-1, 1])
        for (let j = 0; j < 3; j++) {
          const yaw = axis ? (-sign * Math.PI) / 2 : sign === 1 ? Math.PI : 0,
            q = sim.trafficCar()
          const n = {
            axis,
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
  let off = false
  function update(dt, t, hide = false, initial = false) {
    if (hide !== off) {
      for (let c of cars) c.body.setEnabled(!hide)
      fleet.visible = !hide
      off = hide
    }
    if (off) return
    let count = 0
    for (let c of cars) {
      let { axis, offset, sign, along } = c
      const phase = Math.floor(t / 9) % 2
      const toLight = (grid(along) - along) * sign
      let gap = 999
      if (phase !== axis && toLight > 17 && toLight < 45) gap = toLight - 17
      let laneError = Math.abs((axis ? sim.p.pos.z : sim.p.pos.x) - offset)
      let ahead = ((axis ? sim.p.pos.x : sim.p.pos.z) - along) * sign
      if (laneError < 2.05 && ahead > 0) gap = Math.min(gap, ahead - 6)
      for (let j = 0; j < cars.length; j++) {
        const o = cars[j]
        if (o.axis !== axis || o.offset !== offset || o === c) continue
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
      if (warp || initial) c.body.setTranslation({ x, y: 0.57, z }, true)
      c.body.setNextKinematicTranslation({ x, y: 0.57, z })
      if (Math.hypot(x - sim.p.pos.x, z - sim.p.pos.z) < 200) {
        dummy.position.set(x, 0, z)
        dummy.rotation.y = c.yaw
        dummy.updateMatrix()
        fleet.setMatrixAt(count, dummy.matrix)
        fleet.setColorAt(count++, c.color)
      }
    }
    fleet.count = count
    fleet.instanceMatrix.needsUpdate = true
    if (fleet.instanceColor) fleet.instanceColor.needsUpdate = true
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
          axis: k % 4 < 2,
          t: r() * 6.28,
          v: r() * 0.032 + 0.028,
          color: tint(palette[Math.floor(r() * palette.length)], 0.42),
        })
      }
  const mesh = new T.InstancedMesh(new T.SphereGeometry(1, 6, 4), new T.MeshBasicMaterial(), 1024)
  mesh.frustumCulled = false
  scene.add(mesh)
  const shade = tint(0x1d2942),
    skin = tint(0xbc8773)
  function people(p, t) {
    let n = 0
    for (let a of walkers) {
      if ((p.x - a.x) ** 2 + (p.z - a.z) ** 2 > 12200) continue
      let h = t * a.v + a.t,
        dist = Math.sin(h) * 33,
        side = a.side * 36
      let x = a.x + (a.axis ? dist : side),
        z = a.z + (a.axis ? side : dist),
        walk = Math.sin(t * 6 + a.t)
      function part(i, y, j, w, b, d, col, angle = 0) {
        dummy.position.set(x + (a.axis ? j : i), y + 0.22, z + (a.axis ? i : j))
        dummy.rotation.set(angle, a.axis ? Math.PI / 2 : 0, 0, 'YXZ')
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
    mesh.count = n
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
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
