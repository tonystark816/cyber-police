import test from 'node:test'
import assert from 'node:assert/strict'
import { ground, ridge } from '../src/network.js'
import { sidewalk } from '../src/sidewalk.js'
import { climbingSurface } from '../src/stops.js'
test('local road lookup agrees with projection over all 202 segments', () => {
  for (const a of ridge)
    for (const offset of [-67, -23, -11, 0, 12, 23, 71]) {
      const x = a.x + a.nx * offset,
        z = a.z + a.nz * offset
      if (x >= -429) continue
      let min = Infinity,
        height
      for (let i = 1; i < ridge.length; i++) {
        const p = ridge[i - 1],
          q = ridge[i],
          dx = q.x - p.x,
          dz = q.z - p.z
        const f = Math.min(1, Math.max(0, ((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz)))
        const ds = (x - p.x - dx * f) ** 2 + (z - p.z - dz * f) ** 2
        if (ds < min) {
          min = ds
          height = p.h + f * (q.h - p.h)
        }
      }
      assert.ok(Math.abs(ground(x, z) - height) < 1e-8)
    }
})
test('walkers round all four corners, stay on sidewalks and avoid the locker', () => {
  for (const side of [-1, 1]) {
    const a = { side, x: 52, z: 52, t: 0, v: 1.4 },
      far = { x: 440, z: 440 }
    let prior = sidewalk(a, 0, far, {})
    const corners = new Set()
    for (let i = 1; i <= 4800; i++) {
      const p = sidewalk(a, i / 20, far, {})
      assert.ok(Math.hypot(p.x - prior.x, p.z - prior.z) < 0.25)
      const d = Math.max(Math.abs(p.x - 52), Math.abs(p.z - 52))
      assert.ok(d > 33 && d < 39)
      assert.equal(climbingSurface(p.x, p.z), -1)
      if (Math.min(Math.abs(p.x - 52), Math.abs(p.z - 52)) > 33)
        corners.add([Math.sign(p.x - 52), Math.sign(p.z - 52)].join())
      prior = p
    }
    assert.equal(corners.size, 4)
  }
})

test('entry opens the nearest door and hides the pilot after seating', async () => {
  const { Scene, Vector3 } = await import('three')
  const { pilot } = await import('../src/character.js')
  const scene = new Scene()
  const p = { pos: new Vector3(), yaw: 0, model: 0 }
  const driver = pilot(scene, { p, reset() {} })
  const root = scene.children[0]
  assert.ok(driver.exit())
  assert.equal(p.door, -1)
  p.doorTime = 0.48
  driver.transfer()
  assert.ok(root.visible && root.position.x < -0.6 && root.position.x > driver.actor.pos.x)
  p.doorTime = 0
  driver.transfer()
  driver.actor.pos.x = 1.85
  driver.enter()
  assert.equal(p.door, 1)
  p.doorTime = 0.44
  driver.transfer()
  assert.ok(root.visible && root.position.x > 0.5 && root.position.x < 1.85)
  p.doorTime = 0
  driver.transfer()
  assert.ok(!root.visible)
})
