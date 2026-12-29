const assert = require('node:assert/strict')
module.exports = async (p, s, w) => {
  p.setDefaultTimeout(6200)
  const click = async (name) => {
    await p
      .locator('[data-act="' + name + '"]')
      .first()
      .click()
    await w(270)
  }
  const state = () => p.evaluate(() => JSON.parse(localStorage.getItem('nr2099.v1.profile')))
  await p.evaluate(() =>
    localStorage.setItem(
      'nr2099.v1.profile',
      JSON.stringify({
        xp: 1850,
        credits: 30100,
        best: [42, 0, 0],
        wins: 1,
        paint: 0,
        engine: 1,
        tires: 0,
        found: [1, 3],
        slot: [0, 86, 0],
      }),
    ),
  )
  await p.reload()
  await p.waitForFunction(() => !!window.game, null, { timeout: 30000 })
  await click('load')
  assert.equal(await p.evaluate(() => game.sim.p.pos.z), 86)
  await click('pause')
  await click('save')
  await click('garage')
  await click('career')
  await click('outfit-2')
  await click('supply')
  await s('driver')
  await click('back')
  await click('dealer')
  for (let i of [1, 2, 3]) {
    await click('preview-' + i)
    await w(450)
    await s('model' + i)
    await click('acquire-' + i)
    assert.equal((await state()).model, i)
    if (i < 3) await click('dealer')
  }
  const a = await state()
  assert.deepEqual(a.owned, [0, 1, 2, 3])
  assert.equal(a.kits, 2)
  assert.deepEqual(a.cleared, [0])
  assert.equal(a.outfit, 2)
  await click('estate')
  await click('house-2')
  await click('travel-2')
  await w(800)
  await s('driveNew')
  assert.ok(await p.evaluate(() => game.sim.p.pos.y > 2))
  await click('pause')
  await click('manual')
  assert.equal(await p.evaluate(() => game.sim.p.pos.z), 86)
  await p.keyboard.press('z')
  await w(330)
  assert.equal(await p.evaluate(() => game.sim.p.signal), 1)
  await p.keyboard.press('g')
  await click('dealer')
  await click('preview-2')
  await click('acquire-2')
  await click('back')
  await p.keyboard.down('w')
  await w(1900)
  await s('kestrel')
  await p.keyboard.up('w')
  console.log(
    await state(),
    await p.evaluate(() => [game.state.screen, game.sim.p.speed, game.state.fps]),
  )
}
