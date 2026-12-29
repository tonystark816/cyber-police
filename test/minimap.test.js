import test from 'node:test'
import assert from 'node:assert/strict'

// Count actual drawing commands without a WebGL context or browser storage.
test('minimap culls offscreen blocks and icons without cropping the world map', async (t) => {
  const media = globalThis.matchMedia
  globalThis.matchMedia = () => ({ matches: false })
  t.after(() => {
    if (media === undefined) delete globalThis.matchMedia
    else globalThis.matchMedia = media
  })
  const { drawMap } = await import('../src/map.js')
  function measure(x, z, full) {
    const counts = {}
    const ctx = new Proxy({}, { get: (_, key) => () => (counts[key] = (counts[key] || 0) + 1) })
    const p = { pos: { x, z }, yaw: 0.79 }
    drawMap({ width: 360, height: 360, getContext: () => ctx }, p, null, null, p, full)
    return counts
  }
  const all = measure(0, 0, true)
  const city = measure(0, 0, false)
  const airport = measure(1040, 156, false)
  assert.equal(all.fillRect, 129)
  assert.ok(city.fillRect < all.fillRect && city.fillRect >= 33)
  assert.ok(city.arc < all.arc)
  assert.equal(airport.fillRect, 1)
  assert.ok(airport.arc >= 1 && airport.arc < all.arc)
})
