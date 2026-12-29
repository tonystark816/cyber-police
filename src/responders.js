import * as T from 'three'
import { V, tint, halos, Batch } from './common.js'
import { ground } from './network.js'

export function responders(scene, patrol, commuter) {
  const root = new T.Group()
  scene.add(root)
  const dark = new T.MeshBasicMaterial({ color: 0x0f1b32 })
  const white = new T.MeshStandardMaterial({ color: 0xbecfda, metalness: 0.4, roughness: 0.27 })
  const lamps = [0xff1233, 0x187aff].map((c) => new T.MeshBasicMaterial({ color: tint(c, 8) }))
  const flare = (g, x, y, z, i) => halos([[x, y, z, tint(i ? 0x0c62ff : 0xff122e, 6), 4.1]], g)
  const badge = new Batch()
  for (let s of [-1, 1]) {
    badge.box(0.94 * s, 0.63, 0, 0.042, 0.5, 1.98, 0xe2f0fc)
    badge.box(0.967 * s, 0.51, 0, 0.022, 0.099, 1.97, 0x116ad1)
    badge.box(0.967 * s, 0.77, 0, 0.019, 0.11, 0.35, 0x10213f)
    badge.box(0.44 * s, 0.45, -2.21, 0.074, 0.54, 0.09, 0x080b15)
  }
  badge.box(0, 1.47, 0, 1.43, 0.08, 0.32, 0x070b12)
  badge.box(0, 0.52, -2.21, 1.18, 0.09, 0.11, 0x090e19)
  const livery = new T.Group()
  badge.build(livery, new T.MeshBasicMaterial({ vertexColors: true }))
  livery.add(new T.Mesh(commuter, new T.MeshBasicMaterial({ vertexColors: true, color: 0x515976 })))
  function add(g, geo, mat, x, y, z) {
    const m = new T.Mesh(geo, mat)
    m.position.set(x, y, z)
    g.add(m)
    return m
  }
  const bar = new T.BoxGeometry(0.65, 0.125, 0.27)
  const cars = [...patrol.units, ...patrol.blocks].map((u) => {
    const model = livery.clone()
    root.add(model)
    const flash = lamps.map((mat, i) => {
      const g = new T.Group()
      model.add(g)
      add(g, bar, mat, i ? 0.34 : -0.34, 1.56, 0)
      flare(g, i ? 0.49 : -0.49, 1.6, 0, i)
      return g
    })
    return { model, u, flash }
  })
  const heli = new T.Group(),
    rotor = new T.Group(),
    tail = new T.Group()
  root.add(heli)
  heli.add(rotor, tail)
  rotor.position.y = 1.76
  tail.position.set(0.26, 1.26, 6.52)
  const sphere = new T.SphereGeometry(1, 20, 13)
  add(heli, sphere, white, 0, 0, 0).scale.set(1.17, 1.18, 2.66)
  add(heli, sphere, dark, 0, 0.13, -0.58).scale.set(1.18, 1.02, 2.24)
  add(heli, sphere, dark, 0, 0.9, 0.59).scale.set(0.67, 0.56, 1.3)
  add(heli, new T.CylinderGeometry(0.14, 0.53, 5.72, 12), white, 0, 0.6, 3.71).rotation.x = 1.38
  add(heli, new T.BoxGeometry(0.13, 1.85, 0.62), dark, 0, 1.64, 6.6).rotation.x = 0.37
  add(heli, new T.CylinderGeometry(0.11, 0.11, 0.62), dark, 0, 1.52, 0)
  for (let i = 0; i < 2; i++) {
    add(rotor, new T.BoxGeometry(0.29, 0.047, 11.95), dark, 0, 0, 0).rotation.y = (i * Math.PI) / 2
    add(tail, new T.BoxGeometry(0.05, 0.1, 1.96), dark, 0, 0, 0).rotation.x = (i * Math.PI) / 2
    const k = i ? 1 : -1
    add(heli, new T.BoxGeometry(0.1, 0.1, 4.35), dark, k, -1.55, 0)
    for (let z of [-1, 1])
      add(heli, new T.BoxGeometry(0.1, 0.94, 0.11), white, k * 0.8, -1.14, z).rotation.z = k * 0.47
    add(heli, sphere, lamps[i], k * 1.14, 0.12, -0.1).scale.setScalar(0.12)
    flare(heli, k * 1.22, 0.12, -0.1, i)
  }
  const cone = add(
    root,
    new T.CylinderGeometry(0.19, 4.4, 1, 32, 1, true),
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader:
        'varying float edge;void main(){vec4 p=modelViewMatrix*vec4(position,1.);edge=abs(dot(normalMatrix*normal,normalize(p.xyz)));gl_Position=projectionMatrix*p;}',
      fragmentShader:
        'varying float edge;void main(){gl_FragColor=vec4(.52,.74,1.,.082*smoothstep(.03,.83,edge));}',
    }),
    0,
    0,
    0,
  )
  const pool = add(
    root,
    new T.CircleGeometry(4.5, 32),
    new T.MeshBasicMaterial({
      color: 0x99ceff,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    0,
    0,
    0,
  )
  pool.rotation.x = -Math.PI / 2
  const dir = new V(),
    normal = new V(0, 0, 1),
    up = new V(0, 1, 0)
  return (p, t, hide) => {
    root.visible = !!patrol.level && !hide
    if (!root.visible) return
    for (const { model, u, flash } of cars) {
      model.visible = u.active
      if (!u.active) continue
      model.position.set(u.x, ground(u.x, u.z), u.z)
      const x = Math.sin(u.yaw),
        z = Math.cos(u.yaw)
      model.rotation.set(
        Math.atan((ground(u.x - x, u.z - z) - ground(u.x + x, u.z + z)) * 0.5),
        u.yaw,
        0,
        'YXZ',
      )
      flash[0].visible = Math.sin(t * 25 + u.age) > 0
      flash[1].visible = !flash[0].visible
    }
    const h = patrol.heli
    heli.visible = !!h
    cone.visible = pool.visible = patrol.air
    if (!h) return
    heli.position.set(h.x, h.y, h.z)
    heli.rotation.set(-0.06 - h.bank * 0.12, h.yaw, h.bank, 'YXZ')
    rotor.rotation.y = t * 31
    tail.rotation.x = t * 45
    if (!patrol.air) return
    const x = h.aimX,
      z = h.aimZ
    pool.position.set(x, ground(x, z) + 0.081, z)
    dir.set(ground(x - 1, z) - ground(x + 1, z), 2, ground(x, z - 1) - ground(x, z + 1)).normalize()
    pool.quaternion.setFromUnitVectors(normal, dir)
    dir.subVectors(heli.position, pool.position)
    cone.position.copy(pool.position).addScaledVector(dir, 0.5)
    cone.scale.y = dir.length()
    cone.quaternion.setFromUnitVectors(up, dir.normalize())
  }
}
