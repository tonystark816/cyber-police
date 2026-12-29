import * as T from 'three'
import { Batch, tint, halos } from './common.js'

// Rooftop supply lockers on the inside of the pavement. The violet rail marks a climbable edge.
export const stops = [
  [15, 25],
  [-15, -68],
  [193, -140],
  [-297, 133],
  [-15, 346],
  [297, 168],
  [89, 54],
  [401, -276],
]
export function climbingSurface(x, z) {
  return stops.findIndex(([a, b]) => Math.abs(a - x) < 1.14 && Math.abs(b - z) < 2.24)
}
export function lockers(scene) {
  const b = new Batch(),
    lights = [],
    items = []
  const white = tint(0xb3e8ff, 3.3),
    violet = tint(0xb047ff, 3.8)
  for (const [x, z] of stops) {
    b.box(x, 0.97, z, 2.17, 1.5, 4.31, 0x25354a)
    b.box(x, 1.71, z, 2.28, 0.098, 4.38, 0x4e6072)
    b.box(x, 1.657, z, 2.29, 0.058, 4.41, violet)
    for (const j of [-2, -1, 0, 1, 2]) b.box(x, 1, z + j, 2.22, 1.24, 0.099, 0x121928)
    for (const side of [-1, 1]) {
      for (let j = 0; j < 4; j++)
        b.box(x + side * 1.12, 0.5 + j * 0.328, z, 0.117, 0.072, 1.25, 0xc6cbd7)
      b.box(x + side * 1.1, 1.15, z - 1.58, 0.058, 0.49, 0.106, white)
      b.box(x + side * 1.1, 1.15, z - 1.58, 0.058, 0.105, 0.49, white)
    }
    lights.push([x, 1.91, z, violet, 1.61])
    const g = new T.Group(),
      casework = new Batch()
    casework.box(0, 0, 0, 0.51, 0.35, 0.35, 0xb82957)
    casework.box(0, 0, 0, 0.53, 0.086, 0.36, white)
    casework.box(0, 0, 0, 0.092, 0.364, 0.366, white)
    casework.build(g, new T.MeshBasicMaterial({ vertexColors: true }))
    scene.add(g)
    items.push(g)
  }
  const props = new T.Group()
  b.build(props, new T.MeshBasicMaterial({ vertexColors: true }))
  halos(lights, props)
  scene.add(props)
  const cooldown = items.map(() => 0)
  return (p, t, roam, collect) => {
    props.visible = roam
    items.forEach((g, i) => {
      const [x, z] = stops[i],
        dist = (x - p.pos.x) ** 2 + (z - p.pos.z) ** 2
      g.visible = roam && t >= cooldown[i] && dist < 110 ** 2
      if (!g.visible) return
      g.position.set(x, 2.36 + Math.sin(t * 2) * 0.127, z)
      g.rotation.y = t * 2.21
      if (p.walk && p.pos.y >= 1.64 && dist < 1.07 && collect()) {
        cooldown[i] = t + 90
        g.visible = false
      }
    })
  }
}
