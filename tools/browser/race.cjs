module.exports = async (p, s, w, dispatch = false) => {
  await p.locator('[data-act=events]').click()
  await p.locator(dispatch ? '[data-act=race-8]' : '[data-act=race-0]').click()
  await w(600)
  await s(dispatch ? 'lifeline' : 'raceCountdown')
  let input = (await import('../../test/driver.js')).steer.toString()
  await p.evaluate('window.driveTest=' + input)
  await p.evaluate((dispatch) => {
    const hold = {},
      samples = []
    window.samples = samples
    function loop() {
      const r = game.state.run
      if (!r || r.done || r.elapsed > 72) return
      const pad = window.driveTest(
        game.sim.p,
        dispatch ? { ...r, mission: { ...r.mission, points: r.mission.alternate } } : r,
      )
      for (let [code, flag] of Object.entries({
        KeyW: pad.gas > 0.15,
        KeyS: pad.gas < -0.15,
        KeyA: pad.turn > 0.18,
        KeyD: pad.turn < -0.18,
        Space: pad.brake,
      })) {
        if (hold[code] !== flag) {
          hold[code] = flag
          window.dispatchEvent(new KeyboardEvent(flag ? 'keydown' : 'keyup', { code }))
        }
      }
      if (r.elapsed > 0) samples.push(game.state.fps || 0)
      requestAnimationFrame(loop)
    }
    loop()
  }, dispatch)
  await w(7350)
  await s(dispatch ? 'fork' : 'nightRace')
  await p.waitForFunction(() => game.state.screen === 'result' || game.state.run.elapsed > 72, null, {
    timeout: 89000,
  })
  if (dispatch) {
    const result = await p.evaluate(() => [
      game.state.run.won,
      game.state.run.branch,
      game.state.payout,
      game.state.run.elapsed,
    ])
    console.log('Lifeline', result)
    require('node:assert/strict').deepEqual(result.slice(0, 3), [true, 'Tunnel', 6200])
    return
  }
  if (!(await p.evaluate(() => game.state.run.won && game.state.payout === 3200)))
    throw Error('Midnight Run did not pay out')
  await w(440)
  await s('finish')
  console.log(
    await p.evaluate(() => {
      let a = samples.sort((a, b) => a - b)
      let r = game.state.run
      return {
        fpsMedian: a[Math.floor(a.length / 2)],
        fps10th: a[Math.floor(a.length * 0.1)],
        time: r.elapsed,
        progress: r.gate,
        won: r.won,
        paid: game.state.payout,
        pos: game.sim.p.pos,
      }
    }),
  )
}
