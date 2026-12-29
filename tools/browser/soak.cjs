const assert = require('node:assert/strict')
module.exports = async (p, s, w) => {
  p.setDefaultTimeout(7600)
  await p.locator('[data-act=roam]').click()
  await p.evaluate(() => {
    const { scene, camera } = game.engine
    window.counts = [0, 0]
    scene.onBeforeRender = (gl, scene, cam) => {
      if (cam !== camera && !cam.parent) {
        counts[0]++
        counts[1] = Math.max(counts[1], cam.children.length)
      }
    }
  })
  const log = []
  for (let cycle = 0; cycle < 3; cycle++) {
    let idx = 0
    for (const [x, z, a, name] of [
      [475, 2, -Math.PI / 2, 'bay'],
      [799, 312, -Math.PI / 2, 'tunnel'],
      [1040, 180, 0, 'airportNight'],
      [-868, 315, Math.PI / 2, 'villaNight'],
      [-312, 104, 0, 'garden'],
      [3.4, 20, 0, 'homeDrive'],
    ]) {
      await p.evaluate(([x, z, a]) => game.sim.reset(x, z, a), [x, z, a])
      await w(840)
      if (cycle === 1) await s(name)
      if (cycle === 2 && idx === 3) {
        await p.keyboard.press('m')
        await w(480)
        await s('mapFull')
        await p.keyboard.press('m')
      }
      idx++
    }
    await w(510)
    log.push(
      await p.evaluate(() => ({
        ...game.engine.gl.info.memory,
        programs: game.engine.gl.info.programs.length,
        mirrors: counts.slice(),
        fps: game.state.fps,
      })),
    )
  }
  console.log(log)
  assert.ok(log.every((x) => x.mirrors[0] > 1 && x.mirrors[1] === 0))
  assert.ok(log[2].geometries <= log[0].geometries + 4)
  assert.ok(log[2].textures <= log[0].textures + 2)
}
