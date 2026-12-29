import test from 'node:test'
import assert from 'node:assert/strict'
import { phaseAt, lightIndex, stopGap, crossing } from '../src/junction.js'
import { physics } from '../src/physics.js'
import { ridge, ground } from '../src/network.js'
test('amber, clearance and both greens share a single clock', () => {
  assert.deepEqual([0, 12, 14, 16, 28, 30, 32].map(phaseAt), [0, 2, 4, 1, 3, 4, 0])
  assert.equal(stopGap(0, 0, 31, 12), Infinity)
  assert.equal(stopGap(1, 0, 31, 12), 13)
  assert.equal(stopGap(2, 0, 31, 12), 13)
  assert.equal(stopGap(2, 0, 21, 12), Infinity)
  assert.equal(stopGap(4, 1, 30, 10), 12)
})
test('both walking directions clear the lanes before amber', () => {
  for (let axis = 0; axis <= 1; axis++) {
    let prior,
      walked = 0
    for (let i = 0; i <= 6400; i++) {
      const t = i / 100
      const a = crossing({ axis, x: 0, z: 0, side: 1 }, t, {})
      const d = axis ? a.x : a.z
      if (prior !== undefined) {
        walked += Math.abs(d - prior)
        assert.ok(Math.abs(d - prior) < 0.03)
      }
      if (Math.abs(d) < 14.99) {
        assert.equal(lightIndex(phaseAt(t), axis), 2)
        assert.equal(lightIndex(phaseAt(t), 1 - axis), 0)
      }
      prior = d
    }
    assert.ok(Math.abs(walked - 60) < 0.001)
  }
})
test('crashes across the crest, tunnel and Summit Pass use bounded terrain contacts', async () => {
  const sim = await physics()
  const start = sim.world.colliders.len()
  const r = ridge[20]
  try {
    for (const [x, z, dx, dz] of [
      [855, 0, 1, 1],
      [920, 312, 1, 1],
      [r.x, r.z, r.nx + r.nz, r.nz - r.nx],
    ]) {
      sim.reset(x, z, Math.atan2(-dx, -dz))
      sim.car.setLinvel({ x: 29 * dx, y: 0, z: 29 * dz }, true)
      let frames = 0,
        min = Infinity,
        max = -Infinity
      for (let j = 0; j < 490; j++) {
        sim.drive({ gas: 0, brake: false, turn: 0 }, 0.5)
        const p = sim.p
        if (p.tumble) {
          const h = ground(p.pos.x, p.pos.z)
          assert.equal(sim.world.colliders.len(), start + 1)
          min = Math.min(min, h)
          max = Math.max(max, h)
          assert.ok(Math.abs(p.pos.y - h - p.air) < 0.0001 && p.air < 5)
          frames++
        }
      }
      assert.ok(frames > 90 && max - min > 0.25, JSON.stringify({ frames, min, max, x }))
      assert.ok(!sim.p.tumble)
      assert.equal(sim.world.colliders.len(), start)
    }
  } finally {
    sim.world.free()
  }
})

import { fly } from '../src/airUnit.js'
test('a helicopter turns independently, loses sight under cover and reacquires the vehicle', () => {
  const a = { age: 0 },
    p = { pos: { x: 1040, z: 156, y: 0 }, yaw: -Math.PI / 2 }
  function advance(n) {
    for (let i = 0; i < n; i++) {
      const old = a.heli && { ...a.heli }
      a.age += 1 / 90
      fly(a, p, 1 / 90)
      if (old) assert.ok(Math.hypot(old.x - a.heli.x, old.z - a.heli.z) < 0.72)
    }
  }
  advance(30)
  assert.ok(a.air)
  p.yaw = Math.PI / 2
  advance(1)
  assert.ok(a.heli.x > p.pos.x)
  p.pos.x = 1115
  advance(60)
  assert.equal(a.air, false)
  assert.equal(a.heli.lastX, 1040)
  p.pos.x = 1060
  advance(120)
  assert.equal(a.air, true)
  assert.ok(Math.abs(a.heli.aimX - 1060) < 0.2)
})
test('traffic queues before a red crosswalk and moves on green', () => {
  let dist = 45,
    speed = 13
  for (let i = 0; i < 700; i++) {
    const gap = stopGap(1, 0, dist, speed)
    speed += (Math.min(13, gap * 1.18) - speed) * (1 - Math.exp(-6 / 90))
    dist -= speed / 90
  }
  assert.ok(dist >= 18 && dist < 18.1)
  assert.equal(stopGap(0, 0, dist, speed), Infinity)
})

import { Scene } from 'three'
import { traffic } from '../src/traffic.js'
test('drawing only the final traffic tick keeps movement and instance poses identical', async () => {
  const sim = await physics()
  try {
    const scenes = [new Scene(), new Scene()]
    const flows = scenes.map((scene) => traffic(scene, sim))
    const count = [0, 0]
    scenes.forEach((scene, j) => {
      for (const mesh of scene.children.slice(0, 2)) {
        const set = mesh.setMatrixAt.bind(mesh)
        mesh.setMatrixAt = (i, m) => {
          count[j]++
          set(i, m)
        }
      }
    })
    for (let frame = 0; frame < 120; frame++) {
      for (let k = 0; k < 3; k++) {
        const time = (frame * 3 + k) / 90
        flows[0].update(1 / 90, time)
        flows[1].update(1 / 90, time, false, false, sim.p.pos, k === 2)
      }
      for (let j = 0; j < 2; j++) {
        const [a, b] = scenes.map((scene) => scene.children[j])
        assert.equal(a.count, b.count)
        assert.deepEqual(
          a.instanceMatrix.array.subarray(0, a.count * 16),
          b.instanceMatrix.array.subarray(0, b.count * 16),
        )
      }
    }
    console.log('Traffic matrix writes', count)
    assert.ok(count[1] > 0 && count[1] < count[0] * 0.35)
  } finally {
    sim.world.free()
  }
})
