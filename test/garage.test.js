import { test } from 'node:test'
import assert from 'node:assert/strict'
import { purchase, setup, unlock, models, properties } from '../src/catalog.js'
import { access } from '../src/network.js'
import { climbingSurface, stops } from '../src/stops.js'
import { solar, clockFace } from '../src/daylight.js'
const wallet = () => ({
  awards: [],
  wins: 0,
  xp: 0,
  credits: 4000,
  model: 0,
  owned: [0],
  visited: [],
  found: [],
  cleared: [],
  homes: [],
  damage: [0, 0.1, 0, 0],
  tires: 1,
  engine: 2,
})
test('purchase checks credits, switching owned models costs nothing and upgrades carry over', () => {
  const p = wallet()
  assert.equal(purchase(p, 'owned', 3), false)
  assert.equal(p.credits, 4000)
  assert.equal(purchase(p, 'owned', 1), true)
  const active = {}
  setup(active, p)
  assert.equal(active.damage, 0.1)
  assert.ok(active.power > models[1].power && active.grip > models[1].grip)
  assert.equal(purchase(p, 'owned', 0), true)
  assert.equal(purchase(p, 'owned', 1), true)
  assert.equal(p.credits, 750)
  assert.deepEqual(p.owned, [0, 1])
})
test('property and achievement rewards are idempotent', () => {
  const p = wallet()
  assert.equal(purchase(p, 'homes', 0), true)
  assert.equal(purchase(p, 'homes', 0), true)
  assert.equal(p.credits, 1400)
  assert.equal(unlock(p).length, 1)
  assert.equal(unlock(p).length, 0)
  assert.equal(p.xp, 300)
})
test('fast travel and supply lockers are on accessible ground', () => {
  for (const {
    at: [x, z],
  } of properties)
    assert.ok(access(x, z))
  for (const [i, [x, z]] of stops.entries()) {
    assert.ok(access(x, z, true))
    assert.equal(climbingSurface(x, z), i)
  }
})
test('solar phase wraps cleanly through midnight', () => {
  assert.equal(solar(12).day, 1)
  assert.equal(solar(24).day, 0)
  assert.equal(clockFace(25.5), '01:30')
  assert.ok(solar(6).gold > 0.8 && solar(18).gold > 0.8)
})
