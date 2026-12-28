import * as T from 'three'
import { Batch, tint, halos } from './common.js'
// Overhead express line, the heliograph installation and a lantern-lined underpass.
export function landmarks(scene) {
  const frame = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  const train = new Batch(),
    rail = new Batch(),
    under = new Batch()
  const ice = tint(0x83ecff, 2.1),
    orange = tint(0xff6628, 2.9)
  for (let i = 0; i < 4; i++) {
    const x = i * 15.5
    train.box(x, 0, 0, 15.1, 2.67, 3.9, 0x71819f)
    train.box(x, -1.13, 0, 15.1, 0.69, 4.03, 0x1c2339)
    train.box(x, 1.42, 0, 14.1, 0.31, 3.51, 0x304258)
    train.box(x, -0.67, 0, 15.1, 0.096, 4.05, ice)
    for (let j = -3; j <= 3; j++) {
      train.box(x + j * 2, 0.38, 0, 1.74, 1.12, 3.94, 0x131c31)
      train.box(x + j * 2, 0.42, 0, 1.6, 0.92, 4, 0xf2e4d1)
    }
  }
  const express = train.build(scene, frame)
  rail.box(0, 18, -208, 990, 1.2, 6.6, 0x273757)
  rail.box(0, 18.17, -208, 990, 0.16, 6.88, ice)
  rail.box(0, 17.29, -208, 990, 0.32, 4.72, 0x171c31)
  for (let j = -4; j <= 4; j++) {
    for (const s of [-1, 1]) {
      rail.box(j * 104 + s * 14.6, 8.65, -208, 1.08, 17.3, 4.7, 0x283554)
      rail.box(j * 104 + s * 14.6, 14.95, -208, 2, 4.6, 5.9, 0x202d46)
      rail.box(j * 104 + s * 14.6, 9.81, -208, 0.38, 14.2, 4.9, ice)
    }
    rail.box(j * 104, 17, -208, 19, 0.14, 2.8, 0xdfedff)
  }
  rail.build(scene, frame)
  const arch = new T.Group()
  scene.add(arch)
  arch.position.set(208, 0, -52)
  under.box(0, 9, 0, 28, 1.24, 72, 0x14253d)
  for (let j = -34; j <= 34; j += 4) {
    const color = j % 12 === 2 ? ice : orange
    under.box(0, 8.19, j, 27, 0.24, 0.48, 0x405877)
    under.box(0, 7.99, j, 17, 0.118, 0.2, color)
    for (let s of [-1, 1]) {
      under.box(13.55 * s, 4.1, j, 0.68, 8.2, 0.98, 0x283550)
      under.box(13.16 * s, 4.19, j, 0.22, 7.89, 0.27, color)
      under.box(12.41 * s, 7.91, j, 1.58, 0.43, 0.43, color)
    }
  }
  for (let s of [-1, 1]) {
    under.box(13.66 * s, 3.89, 0, 0.73, 7.74, 70, 0x233252)
    under.box(13.28 * s, 1.18, 0, 0.1, 0.22, 70, orange)
  }
  under.build(arch, frame)
  const hubs = []
  for (let [x, z, hex] of [
    [0, -104, 0x28ffd9],
    [-208, 104, 0xff3e69],
    [312, 208, 0xffae35],
  ]) {
    const g = new T.Group()
    g.position.set(x, 18, z)
    scene.add(g)
    const m = new T.MeshBasicMaterial({ color: tint(hex, 2.1) }),
      core = new T.Mesh(
        new T.IcosahedronGeometry(2.58, 1),
        new T.MeshBasicMaterial({ color: tint(hex, 2.5), wireframe: true }),
      )
    g.add(core)
    for (let i = 0; i < 3; i++) {
      const ring = new T.Mesh(new T.TorusGeometry(4.34 + i * 0.77, 0.082, 6, 68), m)
      ring.rotation.set(i * 0.61 + 0.56, i * 1.1, 0)
      g.add(ring)
    }
    halos([[0, 0, 0, tint(hex, 0.57), 12]], g)
    hubs.push(g)
  }
  const drones = []
  for (let i = 0; i < 7; i++) {
    const a = new Batch()
    a.box(0, 0, 0, 1.14, 0.94, 5.1, 0x182841)
    a.box(0, 0.19, 0.41, 7.6, 0.17, 1.32, 0x20253f)
    a.box(0, 0.66, 2.21, 0.12, 1.49, 0.88, 0x42546e)
    a.box(0, 0, -2.55, 0.6, 0.25, 0.15, ice)
    const drone = a.build(scene, frame)
    halos(
      [
        [-3.89, 0.2, 0.41, tint(0xff022a, 5), 3],
        [3.89, 0.2, 0.41, tint(0x00ffa9, 4), 3],
      ],
      drone,
    )
    drones.push(drone)
  }
  return (t) => {
    express.position.set(((t * 32) % 1100) - 565, 20.24, -208)
    hubs.forEach((g, i) => {
      g.rotation.y = t * 0.44 + i
      g.rotation.z = 0.27 * Math.sin(t * 0.4 + i)
    })
    drones.forEach((d, i) => {
      const a = i * 1.16 + t * (0.079 + i * 0.008)
      d.position.set(268 * Math.sin(a), 49 + 7 * i + 4 * Math.sin(a * 3), 291 * Math.cos(a))
      d.rotation.set(0.02, a - Math.PI / 2, 0.24)
    })
  }
}
