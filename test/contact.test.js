import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BoxGeometry } from 'three'
import { deform } from '../src/panels.js'
import { suspension, settle } from '../src/suspension.js'
import { ground, ridge } from '../src/network.js'
import { safeReset, step } from '../src/physics.js'

function rig(x, z, yaw = 0, model = 0) {
  const p = { pos: { x, z, y: ground(x, z) }, yaw, model, ride: suspension() }
  settle(p)
  return p
}
test('wheel plane follows the road when traversing a slope sideways', () => {
  const p = rig(815, 312)
  assert.ok(p.ride.bank < -0.08)
  assert.ok(Math.abs(p.grade) < 0.01)
  assert.ok(p.ride.contacts[0].height > p.ride.contacts[2].height)
  const q = rig(815, 312, -Math.PI / 2)
  assert.ok(q.grade < -0.08 && Math.abs(q.ride.bank) < 0.01)
  const b = rig(815, 312, 0, 2)
  assert.equal(b.ride.bank, 0)
  assert.equal(b.ride.contacts[2].height, b.ride.contacts[0].height)
})
test('load transfers under braking and cornering, then springs settle', () => {
  const p = rig(0, 0)
  for (let i = 0; i < 90; i++) settle(p, step, -14, 13)
  assert.ok(p.ride.pitch < -0.015 && p.ride.roll < -0.019 && p.ride.grip < 1)
  assert.ok(p.ride.contacts[2].load > p.ride.contacts[1].load)
  for (let i = 0; i < 180; i++) settle(p, step, 0, 0)
  assert.ok(Math.abs(p.ride.pitch) < 0.002 && Math.abs(p.ride.roll) < 0.002 && p.ride.grip > 0.999)
})
test('recovery follows tunnel and hillside roads and keeps a usable heading', () => {
  for (const { x, z } of [{ x: 886, z: 316 }, ridge[2], ridge[86], ridge[198]]) {
    const [a, b, yaw] = safeReset(rig(x, z, -Math.PI / 2))
    assert.ok(Math.hypot(x - a, z - b) <= 5 && Number.isFinite(yaw))
    const p = rig(a, b, yaw)
    assert.ok(p.ride.contacts.every((w) => Math.abs(w.offset) < 0.06))
  }
})
test('panel deformation is directional and repair restores the original vertex buffer', () => {
  const geo = new BoxGeometry(2, 1, 4.4)
  const pos = geo.attributes.position.array,
    base = pos.slice()
  deform(geo, base, [0.7, 0, 0, 0])
  for (let j = 2; j < base.length; j += 3) {
    if (base[j] < 0) assert.ok(pos[j] > base[j])
    else assert.equal(pos[j], base[j])
  }
  deform(geo, base, [0, 0, 0, 0])
  assert.deepEqual(pos, base)
  geo.dispose()
})
