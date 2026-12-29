import test from 'node:test'
import assert from 'node:assert/strict'
import { access, streetPath, tunnel, serviceBay, recoverAt } from '../src/network.js'
import { atService } from '../src/catalog.js'
import { physics } from '../src/physics.js'
test('GPS crosses the apron and routes back to the airport', () => {
  const path = streetPath({ x: 1040, z: 4 }, serviceBay)
  assert.deepEqual(path, [[1040, 156], serviceBay])
  assert.deepEqual(streetPath({ x: 1115, z: 156 }, [1040, 300]), [
    [1040, 156],
    [1040, 300],
  ])
  assert.equal(access(1090, 156, true), true)
  assert.equal(access(1090, 169, true), false)
  assert.equal(tunnel(1115, 156), true)
  assert.equal(tunnel(1060, 156), false)
  assert.deepEqual(recoverAt({ pos: { x: 1133, z: 154 }, yaw: -Math.PI / 2 }), [1115, 156, Math.PI / 2])
})
test('only a stopped free-roam vehicle can use the bay', () => {
  const p = { pos: { x: 1115, z: 156 }, speed: 0, patrol: { level: 0 } }
  const state = { screen: 'play', p }
  assert.ok(atService(state))
  for (const s of [{ run: {} }, { walk: true }, { screen: 'pause' }])
    assert.ok(!atService({ ...state, ...s }))
  for (const update of [{ speed: -3 }, { patrol: { level: 2 } }, { pos: { x: 1040, z: 156 } }])
    assert.ok(!atService({ ...state, p: { ...p, ...update } }))
})
test('the hangar doorway admits a car but the back wall stops it', async () => {
  const sim = await physics()
  try {
    sim.reset(1040, 156, -Math.PI / 2)
    let max = 0
    for (let i = 0; i < 610; i++) {
      sim.drive({ gas: 1, turn: 0, boost: false, brake: false }, 0)
      max = Math.max(max, sim.p.pos.x)
    }
    assert.ok(max > 1133 && max < 1136, String(max))
  } finally {
    sim.world.free()
  }
})

import { makeRun, advance } from '../src/missions.js'
import { steer } from './driver.js'
test('Lifeline locks the tunnel route, then resets the fork on retry', async () => {
  const sim = await physics()
  try {
    const run = makeRun(8)
    sim.reset(...run.mission.start)
    const tunnelPath = { ...run.mission, points: run.mission.alternate }
    for (let i = 0; i < 6000 && !run.done; i++) {
      if (run.elapsed >= 0) sim.drive(steer(sim.p, { ...run, mission: tunnelPath }), 0.9)
      advance(run, sim.p, 1 / 90)
    }
    console.log('Tunnel', run.elapsed, run.gate, sim.p.pos)
    assert.equal(run.branch, 'Tunnel')
    assert.ok(run.won)
    assert.equal(makeRun(8).mission.points[1][1], 0)
  } finally {
    sim.world.free()
  }
})
test('Lifeline penalizes hard impacts only once during cooldown', () => {
  const r = makeRun(8)
  r.elapsed = 3
  const p = { pos: { x: 1040, z: 129 }, impact: 0.8 }
  r.gate = 1
  advance(r, p, 0.01)
  advance(r, p, 0.01)
  assert.equal(r.branch, 'Crest')
  assert.equal(r.penalty, 3)
})
