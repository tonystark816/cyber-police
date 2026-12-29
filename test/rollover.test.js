import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { physics, safeReset } from '../src/physics.js'
const sim = await physics(),
  { p, car } = sim
after(() => sim.world.free())
const coast = { gas: 0, turn: 0, brake: false }
function impact(model, x = 29, z = -29) {
  sim.reset(0, -40, Math.atan2(-x, -z))
  p.model = model
  sim.size(model === 2)
  p.boost = 0.3
  car.setLinvel({ x, y: 0, z }, true)
  for (let i = 0; i < 90 && !p.hit; i++) sim.drive(coast, 0.8)
  assert.ok(p.hit > 0)
}
for (const model of [0, 1, 3])
  test('lateral trip, inversion and automatic recovery on car ' + model, () => {
    impact(model)
    assert.ok(p.tumble)
    const charge = p.boost
    let up = 1
    for (let i = 0; i < 365 && p.tumble; i++) {
      const q = p.tumble.q
      up = Math.min(up, 1 - 2 * (q.x * q.x + q.z * q.z))
      sim.drive({ ...coast, gas: 1, boost: true }, 0.8)
      assert.ok(p.pos.y >= 0 && p.pos.y < 5)
    }
    assert.ok(up < -0.7)
    assert.ok(!p.tumble && p.boost === charge && !p.boosting)
    assert.ok(Math.abs(car.translation().y - 0.52) < 0.001)
    assert.ok(p.ride.contacts.every((w) => w.load > 0))
    for (let i = 0; i < 45; i++) sim.drive({ ...coast, gas: 1 }, 0.4)
    assert.ok(p.speed > 2)
  })
test('manual reset cancels roll and restores collision shape', () => {
  impact(0, -29, -29)
  sim.drive(coast, 0)
  sim.reset(...safeReset(p))
  assert.ok(!p.tumble)
  assert.ok(Math.abs(car.collider(0).halfExtents().y - 0.31) < 0.001)
  assert.equal(car.angvel().z, 0)
})
test('frontal impacts and bike crashes stay on the tire controller', () => {
  impact(0, 35, 0)
  assert.ok(!p.tumble)
  impact(2)
  assert.ok(!p.tumble)
})
test('braking dissipates kinetic energy as disc heat which cools on release', () => {
  p.model = 0
  sim.size(false)
  sim.reset()
  car.setLinvel({ x: 0, y: 0, z: -43 }, true)
  for (let i = 0; i < 110; i++) sim.drive({ ...coast, gas: -1 }, 0.5)
  const heat = p.brakeHeat
  assert.ok(heat > 0.4 && heat <= 1)
  for (let i = 0; i < 280; i++) sim.drive(coast, 1)
  assert.ok(p.brakeHeat < heat * 0.5)
  sim.reset()
  assert.equal(p.brakeHeat, 0)
})
