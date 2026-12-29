import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { physics, step } from '../src/physics.js'
import { dispatch } from '../src/dispatch.js'
import { ground, access, ridge, streetPath } from '../src/network.js'
import { makeRun, advance } from '../src/missions.js'
import { steer } from './driver.js'
const sim = await physics(),
  police = dispatch(sim),
  { p } = sim
after(() => sim.world.free())
test('GPS stays on the road from Summit to airport, samples elevation', () => {
  const path = streetPath(ridge[91], [1040, -112])
  assert.deepEqual(path.at(-1), [1040, -112])
  let a = [ridge[91].x, ridge[91].z]
  for (const b of path) {
    for (let j = 1; j <= 12; j++)
      assert.ok(access(a[0] + ((b[0] - a[0]) * j) / 12, a[1] + ((b[1] - a[1]) * j) / 12))
    a = b
  }
  assert.ok(ground(ridge[91].x, ridge[91].z) > 59)
  assert.equal(ground(884, 312), -10)
})
test('speeding starts a pursuit, stopping leads to interception and cleanup', () => {
  sim.reset()
  p.speed = 44
  for (let i = 0; i < 200; i++) police.step(step)
  assert.equal(p.patrol.level, 1)
  p.speed = 0
  let outcome
  for (let i = 0; i < 1000 && !outcome; i++) {
    outcome = police.step(step)
    sim.world.step()
  }
  assert.equal(outcome, 'caught')
  assert.ok(!p.patrol.units.some((u) => u.body.isEnabled()))
})
test('a sustained lead ends the chase', () => {
  sim.reset(0, 245)
  police.start()
  let outcome
  for (let i = 0; i < 1350 && !outcome; i++) {
    outcome = police.step(step)
    sim.drive({ gas: 1, boost: true, turn: 0, brake: false }, 0.2)
  }
  assert.equal(outcome, 'escaped')
})
test('Redline is winnable against all five patrol levels in heavy rain', () => {
  const r = makeRun(5)
  r.elapsed = 0
  sim.reset(...r.mission.start)
  police.start(2)
  let wall = false,
    air = false
  for (let i = 0; i < 90 * 90 && !r.done; i++) {
    assert.notEqual(police.step(step, true), 'caught')
    sim.drive(steer(p, r), 0.9)
    advance(r, p, step)
    wall ||= p.patrol.blocks.some((u) => u.active && u.body.isEnabled())
    air ||= p.patrol.air
  }
  console.log('Redline with pursuit', r.gate, r.elapsed, p.pos, p.patrol.level)
  assert.ok(r.won && wall && air && p.patrol.level === 5)
  police.clear()
})
