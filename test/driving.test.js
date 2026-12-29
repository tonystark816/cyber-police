import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { physics, step, safeReset } from '../src/physics.js'
import { events, makeRun, advance, navRoute } from '../src/missions.js'
import { steer } from './driver.js'
const sim = await physics()
after(() => sim.world.free())
function drive(n, gas, turn = 0, boost = false, brake = false) {
  for (let i = 0; i < n; i++) sim.drive({ gas, turn, boost, brake }, 0.8)
}
test('throttle, gears, boost, reverse and braking', () => {
  sim.reset()
  drive(270, 1)
  const cruise = sim.p.speed
  assert.ok(cruise > 20 && sim.p.gear > 1)
  sim.reset()
  drive(270, 1, 0, true)
  assert.ok(sim.p.speed > cruise && sim.p.boost < 0.15)
  drive(420, -1)
  assert.ok(sim.p.speed < 0 && sim.p.gear === -1)
  drive(180, 0, 0, false, true)
  assert.ok(Math.abs(sim.p.speed) < 0.1)
})
test('collision does not tunnel through the first block or world boundary', () => {
  sim.reset(0, 50, -Math.PI / 2)
  drive(540, 1)
  assert.ok(sim.p.pos.x < 11.3 && sim.p.pos.x > 10 && Math.abs(sim.p.speed) < 0.5)
  sim.reset(0, -100)
  drive(1150, 1, 0, true)
  assert.ok(sim.p.pos.z >= -427 && sim.p.pos.z < -424)
  const [x, z] = safeReset(sim.p)
  assert.ok(Math.abs(x) < 5 && Math.abs(z) <= 416)
})
test('GPS follows roads, rejects an out-of-order finish', () => {
  const r = makeRun(0)
  r.elapsed = 5
  sim.reset(0, 0)
  advance(r, sim.p, step)
  assert.equal(r.gate, 0)
  const points = navRoute({ x: 3, z: 22 }, [208, 141])
  for (let i = 1; i < points.length; i++)
    assert.ok(points[i][0] === points[i - 1][0] || points[i][1] === points[i - 1][1])
})
test('delivery penalizes heavy collisions once and times out', () => {
  const run = makeRun(2)
  run.elapsed = 9
  sim.reset()
  sim.p.impact = 0.8
  advance(run, sim.p, step)
  advance(run, sim.p, step)
  assert.equal(run.penalty, 3)
  run.elapsed = 73
  advance(run, sim.p, step)
  assert.ok(run.done && !run.won)
})
for (const [index, event] of events.entries())
  test(event.name + ' can be won under engine power in heavy rain', () => {
    sim.reset(...event.start)
    const r = makeRun(index)
    for (let i = 0; i < 90 * Math.max(90, event.par + 6) && !r.done; i++) {
      if (r.elapsed >= 0) sim.drive(steer(sim.p, r), 0.9)
      advance(r, sim.p, step)
    }
    console.log(event.name, r.elapsed.toFixed(2), 's', r.gate, 'gates', sim.p.pos)
    assert.ok(r.done && r.won)
  })
