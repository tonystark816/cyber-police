import './style.css'
import { renderEngine } from './render.js'
import { V } from './common.js'
import { physics, step, safeReset, start } from './physics.js'
import { rig } from './camera.js'
import { Sound } from './audio.js'
import { wheelEffects } from './effects.js'
import { buildCar } from './vehicle.js'
import { pilot } from './character.js'
import { traffic } from './traffic.js'
import { climate } from './weather.js'
import { settings, profile, save, persist, colors } from './storage.js'
import { course, makeRun, restartPoint, advance } from './missions.js'
import { interfaceLayer } from './ui.js'
import { bindInputs } from './input.js'

const $ = (id) => document.getElementById(id)
async function progress(n, msg) {
  $('loading').value = n
  $('status').textContent = msg
  await new Promise(requestAnimationFrame)
}
async function boot() {
  await progress(14, 'LOADING KAIRO CITY')
  const [engine, sim] = await Promise.all([
    renderEngine($('world'), settings),
    physics(),
    document.fonts.load('900 30px "Barlow Condensed"'),
  ])
  await progress(57, 'CAPTURING LIGHTS')
  const { scene, camera } = engine,
    { p } = sim
  engine.probe(p.pos)
  const car = buildCar(scene),
    walker = pilot(scene, sim),
    cam = rig(camera)
  const spray = wheelEffects(scene, car.group)
  const flow = traffic(scene, sim),
    track = course(scene, profile)
  const sound = new Sound(settings),
    weather = climate(scene, sound)
  const stand = { ...p, pos: new V(start[0], 0, start[1]), yaw: 0 }
  const state = {
    screen: 'menu',
    walk: false,
    run: null,
    wp: null,
    p,
    driver: () => (state.walk ? walker.actor : p),
  }
  const ui = interfaceLayer(state, action),
    controls = bindInputs(
      action,
      cam,
      () => ['play', 'photo'].includes(state.screen),
      () => state.screen,
    )
  const stack = []
  let snap = true,
    photo = false,
    acc = 0,
    elapsed = 0,
    t = 0,
    prior = 0,
    average = 0,
    frames = 0,
    saveTime = 0,
    rain = 0.77
  const tuning = () => {
    car.enamel.color.set(colors[profile.paint])
    p.power = 1 + profile.engine * 0.102
    p.grip = 1 + profile.tires * 0.12
  }
  tuning()
  function show(name, remember = true) {
    if (remember && name !== state.screen) stack.push(state.screen)
    if (!remember) stack.length = 0
    controls.clear()
    controls.cancel()
    state.screen = name
    snap = true
    ui.redraw()
  }
  function back() {
    if (!stack.length) {
      if (state.screen === 'result') begin('menu')
      return
    }
    state.screen = stack.pop()
    controls.clear()
    controls.cancel()
    snap = true
    ui.redraw()
  }
  function leaveFoot() {
    state.walk = false
    walker.hide()
    cam.reset()
  }
  function writeSlot(loud = false) {
    if (state.run) return
    profile.slot = [p.pos.x, p.pos.z, p.yaw]
    const ok = persist()
    if (loud) ui.notify(ok ? 'Drive saved' : 'Storage unavailable in this browser')
  }
  function begin(screen, at = start) {
    leaveFoot()
    state.wp = null
    state.run = null
    sim.reset(...at)
    p.lights = true
    acc = saveTime = 0
    show(screen, false)
  }
  function launch(n) {
    begin('play')
    state.run = makeRun(n)
    sim.reset(...state.run.mission.start)
    flow.update(0, t, true)
    ui.redraw()
    sound.beep(570)
  }
  function finish() {
    const { run } = state
    state.payout = run.won ? run.mission.reward : 350
    profile.credits += state.payout
    profile.xp += run.won ? 600 : 150
    if (run.won) profile.wins++
    const time = run.elapsed + run.penalty
    if (run.gate === run.mission.points.length)
      profile.best[run.index] = Math.min(profile.best[run.index] || Infinity, time)
    persist()
    show('result', false)
    sound.beep(run.won ? 1140 : 230, 0.7)
  }
  function action(key, arg) {
    const screen = state.screen
    const [id, n] = key.split('-')
    if (id !== 'option' && id !== 'bind') sound.start()
    if (id === 'accept') {
      if (screen === 'menu') action('events')
      else if (screen === 'events') launch(0)
      else if (screen === 'pause') back()
      else if (screen === 'result') launch(state.run.index)
      return
    }
    if (id === 'back' || id === 'pause') {
      if (screen === 'play') show('pause')
      else back()
      return
    }
    if (id === 'togglelight') {
      p.lights = !p.lights
      ui.redraw()
      return
    }
    if (id === 'full') {
      const promise = document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen()
      promise.catch(() => ui.notify('Fullscreen unavailable'))
    } else if (id === 'home') {
      if (!state.run) writeSlot()
      begin('menu')
    } else if (id === 'roam' || id === 'load') {
      begin('play', id === 'load' && profile.slot ? profile.slot : start)
      ui.notify('Free roam  /  Find the cyan caches')
    } else if (id === 'race' || id === 'restart') launch(id === 'race' ? Number(n) : state.run.index)
    else if (id === 'events') {
      if (screen === 'play' && state.run) return
      if (screen === 'play') writeSlot()
      show('events')
    } else if (
      id === 'controls' ||
      id === 'settings' ||
      id === 'garage' ||
      id === 'map' ||
      id === 'photo'
    ) {
      if (screen === 'photo') {
        back()
        return
      }
      if (id === 'garage' && state.run) {
        ui.notify('Finish the event to use the garage')
        return
      }
      if (screen === id) {
        if (id === 'map' || id === 'garage') back()
        else ui.redraw()
        return
      }
      show(id)
    } else if (id === 'option') {
      if (['quality', 'height', 'adaptive'].includes(arg)) engine.resize()
      save('settings', settings)
      if (!settings.stats) ui.stats('')
    } else if (id === 'bind') controls.bind(n)
    else if (id === 'paint') {
      profile.paint = Number(n)
      tuning()
      persist()
      ui.redraw()
    } else if (id === 'buy') {
      const price = (n === 'tires' ? 900 : 1200) * (profile[n] + 1)
      if (profile.credits >= price && profile[n] < 3) {
        profile.credits -= price
        profile[n]++
        tuning()
        persist()
        ui.redraw()
        sound.beep(860, 0.39)
      }
    } else if (id === 'save') writeSlot(true)
    else if (id === 'zoomIn') cam.zoom(-94)
    else if (id === 'zoomOut') cam.zoom(94)
    else if (id === 'snap') photo = true
    else if (id === 'clear' || id === 'waypoint') {
      state.wp = arg || null
      back()
      if (state.screen === 'play') ui.notify(state.wp ? 'GPS route set' : 'Route cleared')
    } else if (screen === 'play') {
      if (id === 'ride') {
        if (state.run) {
          ui.notify('Stay in the car during events')
          return
        }
        if (state.walk) {
          if (walker.actor.pos.distanceTo(p.pos) > 4.4) {
            ui.notify('Move closer to your Vesper')
            return
          }
          leaveFoot()
        } else {
          if (Math.abs(p.speed) > 3) {
            ui.notify('Stop the car to exit')
            return
          }
          const charge = p.boost
          walker.exit()
          p.boost = charge
          cam.reset()
          state.walk = true
        }
        snap = true
        ui.redraw()
      }
      if (id === 'light') {
        p.lights = !p.lights
        ui.notify('Headlights ' + (p.lights ? 'on' : 'off'))
      }
      if (id === 'cam' && !state.walk) {
        ui.notify(cam.cycle())
        snap = true
      }
      if (id === 'reset') {
        leaveFoot()
        let charge = p.boost
        sim.reset(...(state.run ? restartPoint(state.run) : safeReset(p)))
        p.boost = charge
        snap = true
        ui.redraw()
        ui.notify('Vehicle recovered')
      }
    }
  }
  function updateRace(dt) {
    const event = advance(state.run, p, dt)
    if (event === 'gate') sound.beep(930, 0.23)
    if (event === 'go' || event === 'tick') sound.beep(event === 'go' ? 1090 : 570, 0.22)
    if (event === 'damage') ui.notify('Cargo hit   +3 s')
    if (event === 'finish') finish()
  }
  function photoSave() {
    $('world').toBlob((blob) => {
      if (!blob) {
        ui.notify('Could not save photo')
        return
      }
      const url = URL.createObjectURL(blob),
        link = document.createElement('a')
      link.href = url
      link.download = 'Neon-Reign-' + Date.now() + '.png'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 30000)
    })
  }
  function frame(now) {
    const delta = Math.max(0, (now - prior) * 0.001),
      dt = Math.min(0.1, delta)
    prior = now
    elapsed += dt
    const input = controls.sample(dt)
    const { screen, run } = state,
      active = screen === 'play',
      showroom = screen === 'menu' || screen === 'garage'
    if (active || (showroom && !run)) {
      t += dt
      rain = weather(dt, t, settings.rain)
      flow.people(p.pos, t)
    }
    if (active) {
      if (!run) {
        saveTime += dt
        if (saveTime > 10) {
          writeSlot()
          saveTime = 0
        }
      }
      acc += dt
      while (acc >= step && state.screen === 'play') {
        flow.update(step, t, !!run)
        if (state.walk) {
          walker.step(input, cam.yaw, step, t)
          sim.world.step()
          sim.car.setLinvel({ x: 0, y: 0, z: 0 }, true)
          sim.car.setTranslation({ x: p.pos.x, y: 0.52, z: p.pos.z }, true)
        } else if (!run || run.elapsed >= 0) sim.drive(input, rain)
        if (run) updateRace(step)
        acc -= step
      }
    } else if (screen === 'menu') {
      flow.update(0, t, false)
    }
    const driver = state.driver(),
      visual = showroom ? stand : p
    if (showroom) walker.hide()
    else if (state.walk) walker.show()
    car.update(visual, active ? dt : 0, t)
    spray(visual, active ? dt : 0, rain, showroom)
    const guide = track.update(
      showroom ? null : run,
      showroom ? null : state.wp,
      driver,
      t,
      !showroom && !run && active,
      () => {
        profile.xp += 250
        profile.credits += 850
        persist()
        sound.beep(1060, 0.41)
        ui.notify('Cache found   +850 CR   +250 XP')
      },
    )
    if (!run && guide?.remaining < 10 && active) {
      state.wp = null
      ui.notify('Destination reached')
      sound.beep(710, 0.4)
    }
    cam.update(
      showroom ? stand : driver,
      elapsed,
      dt,
      showroom ? 'menu' : screen === 'photo' ? 'photo' : 'play',
      snap,
    )
    snap = false
    sound.update(driver, active && (!run || run.elapsed >= 0), rain, flow.passing(driver))
    engine.draw(visual, t, rain)
    if (photo) {
      photoSave()
      photo = false
    }
    ui.paint(elapsed, guide)
    if (delta < 0.3 && active) engine.adapt(delta)
    frames++
    average += delta
    if (average > 0.7) {
      state.fps = Math.round(frames / average)
      ui.stats(state.fps + ' FPS   ' + $('world').width + ' × ' + $('world').height)
      average = frames = 0
    }
    requestAnimationFrame(frame)
  }
  addEventListener('pagehide', () => {
    if (!state.run && (state.screen === 'play' || stack.includes('play'))) writeSlot()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (state.screen === 'play') action('pause')
      sound.update(p, false, rain)
    }
    prior = performance.now()
  })
  await progress(86, 'STARTING ENGINE')
  car.update(stand, 0, 0)
  cam.update(stand, 0, 0, 'menu', true)
  track.update(null, null, p, 0, false, () => {})
  engine.draw(stand, 0, 0.76)
  await progress(100, 'READY')
  ui.redraw()
  window.game = { state, engine, sim, cam, action }
  $('boot').remove()
  prior = performance.now()
  requestAnimationFrame(frame)
}
boot().catch((err) => {
  console.error(err)
  $('status').textContent = 'Startup failed. Check WebGL 2 and reload. ' + err.message
})
