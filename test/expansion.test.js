import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { physics, step } from '../src/physics.js'
import { makeRun, advance } from '../src/missions.js'
import { ground } from '../src/network.js'
const sim = await physics()
after(() => sim.world.free())
test('airport crest releases wheels, conserves heading and lands with suspension travel', () => {
  const { p } = sim
  sim.reset(540, 0, -Math.PI / 2)
  let high = 0,
    distance = 0
  for (let i = 0; i < 1700 && p.pos.x < 1000; i++) {
    const air = p.air
    sim.drive({ gas: 1, boost: false, turn: air ? 1 : 0, brake: false }, 0.8)
    if (air) assert.ok(Math.abs(p.yaw + Math.PI / 2) < 0.001)
    if (p.air) assert.ok(p.ride.contacts.every((w) => w.load === 0))
    high = Math.max(high, p.air)
    if (p.landed) {
      distance = p.landed
      assert.ok(p.landing > 0)
    }
    assert.ok(p.pos.y >= ground(p.pos.x, p.pos.z) - 0.0001)
  }
  assert.ok(high > 0.3 && distance >= 20)
  assert.equal(p.air, 0)
  sim.reset()
  assert.equal(p.jumpDistance, 0)
})
test('motorcycle banks with lateral acceleration and recovers on exit', () => {
  const { p } = sim
  p.model = 2
  sim.reset()
  const drive = (turn) => sim.drive({ gas: 1, brake: false, boost: false, turn }, 0.3)
  for (let j = 0; j < 160; j++) drive(0)
  for (let j = 0; j < 29; j++) drive(0.45)
  assert.ok(p.lean > 0.1 && p.lean < 0.68)
  for (let j = 0; j < 95; j++) drive(0)
  assert.ok(Math.abs(p.lean) < 0.01)
  p.model = 0
})
test('all three rivals finish independently, a delayed player loses', () => {
  const r = makeRun(6)
  const p = { pos: { x: -204, z: 0 } }
  for (let i = 0; i < 70 * 90; i++) advance(r, p, step)
  assert.equal(r.rank, 4)
  assert.equal(new Set(r.field.map((u) => u.time)).size, 3)
  assert.ok(r.field.every((u) => u.finished))
  for (const [x, z] of r.mission.points) {
    p.pos = { x, z }
    advance(r, p, step)
  }
  assert.ok(r.done && !r.won)
})
test('short jump does not win the stunt event', () => {
  const r = makeRun(7)
  r.elapsed = 9
  for (const [x, z] of r.mission.points) advance(r, { pos: { x, z }, landed: 19 }, step)
  assert.ok(r.done && !r.won)
})
