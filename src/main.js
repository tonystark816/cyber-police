import './style.css'
import { raceCars } from './gridrace.js'
import { skids } from './skids.js'
import { lockers } from './stops.js'
import { cockpit } from './cockpit.js'
import { district } from './network.js'
import { atService, models, properties, purchase, setup, unlock } from './catalog.js'
import { dispatch } from './dispatch.js'
import { responders } from './responders.js'
import { renderEngine } from './render.js'
import { V } from './common.js'
import { physics, step, safeReset, start } from './physics.js'
import { rig } from './camera.js'
import { Sound } from './audio.js'
import { sparks, wheelEffects } from './effects.js'
import { buildCar } from './vehicle.js'
import { pilot } from './character.js'
import { traffic } from './traffic.js'
import { climate } from './weather.js'
import { switchDriver, settings, profile, save, persist, colors } from './storage.js'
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
  await progress(14, 'LOADING KABUL CITY')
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
  const gridCars = raceCars(scene)
  const tracks = skids(scene)
  const supplies = lockers(scene)
  const interior = cockpit(camera, scene, car.enamel)
  const debris = sparks(scene)
  const spray = wheelEffects(scene, car.group)
  const flow = traffic(scene, sim),
    track = course(scene, profile)
  const sound = new Sound(settings),
    weather = climate(scene, sound)
  const stand = { ...p, ride: null, pos: new V(start[0], 0, start[1]), yaw: 0 }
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
  const police = dispatch(sim),
    lights = responders(scene, p.patrol, flow.geo)
  const stack = []
  let clock = 22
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
    walker.coat.color.set(colors[profile.outfit])
    car.choose(profile.model, colors[profile.outfit])
    setup(p, profile)
    stand.dents = p.dents = profile.dents[p.model]
    stand.model = p.model
    stand.damage = p.damage
    sim.size(p.model === 2)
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
    if (state.screen === 'dealer') tuning()
    state.screen = stack.pop()
    controls.clear()
    controls.cancel()
    snap = true
    ui.redraw()
  }
  function leaveFoot() {
    p.parked = false
    state.walk = false
    walker.hide()
    cam.reset()
  }
  function writeSlot(loud = false) {
    if (p.tumble) {
      if (loud) ui.notify('Recover before saving')
      return
    }
    if (state.run || p.patrol.level) {
      if (loud) ui.notify('Lose the patrol to save')
      return
    }
    profile.slot = [p.pos.x, p.pos.z, p.yaw]
    if (loud) profile.manual = [...profile.slot]
    const ok = persist()
    if (loud) ui.notify(ok ? 'Drive saved' : 'Storage unavailable in this browser')
  }
  function begin(screen, at = start) {
    police.clear()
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
    if (state.run.mission.pursuit) police.start(2)
    flow.update(0, t, true)
    ui.redraw()
    sound.beep(570)
  }
  function finish() {
    police.clear()
    const { run } = state
    state.payout = run.won ? run.mission.reward : 350
    profile.credits += state.payout
    profile.xp += run.won ? 600 : 150
    if (run.won) {
      profile.wins++
      if (!profile.cleared.includes(run.index)) profile.cleared.push(run.index)
    }
    const time = run.elapsed + run.penalty
    if (run.gate === run.mission.points.length && (!run.mission.jump || run.longest >= 20))
      profile.best[run.index] = Math.min(profile.best[run.index] || Infinity, time)
    persist()
    show('result', false)
    sound.beep(run.won ? 1140 : 230, 0.7)
  }
  function action(key, arg) {
    const screen = state.screen
    const [id, n] = key.split('-')
    if (id !== 'option' && id !== 'bind') sound.start()
    if (p.tumble && ['ride', 'garage', 'pit'].includes(id)) {
      ui.notify('Recover the vehicle first')
      return
    }
    if (p.patrol.level && !state.run && ['ride', 'events', 'garage', 'manual'].includes(id)) {
      ui.notify('Lose the patrol first')
      return
    }
    const i = Number(n)
    if (id === 'drivers' && screen === 'menu') {
      show('drivers')
      return
    }
    if (id === 'selectDriver' && screen === 'drivers') {
      if (switchDriver(i, $('driver' + i).value)) {
        tuning()
        begin('menu')
        ui.notify(profile.driverName + '  /  Active')
      } else ui.notify('Could not save profile in this browser')
      return
    }
    if (id === 'dealer' || id === 'career' || id === 'estate') {
      if (state.run || p.patrol.level) return
      state.preview = profile.model
      show(id)
      return
    }
    if (id === 'manual' && profile.manual) {
      begin('play', profile.manual)
      ui.notify('Manual drive loaded')
      return
    }
    if (id === 'preview') {
      state.preview = i
      car.choose(i, colors[profile.outfit])
      stand.model = i
      stand.dents = profile.dents[i]
      stand.damage = profile.damage[i]
      ui.redraw()
      return
    }
    if (id === 'acquire') {
      if (purchase(profile, 'owned', i)) {
        tuning()
        persist()
        sound.beep(825)
        back()
      }
      return
    }
    if (id === 'house') {
      if (!purchase(profile, 'homes', i)) return
      persist()
      ui.redraw()
      sound.beep(830)
      return
    }
    if (id === 'travel' && profile.homes.includes(i) && !p.patrol.level && !state.run) {
      begin('play', properties[i].at)
      profile.health = 1
      profile.damage[profile.model] = 0
      profile.dents[profile.model].fill(0)
      tuning()
      writeSlot()
      ui.notify(properties[i].name + '  /  Vehicle serviced')
      return
    }
    if (id === 'outfit') {
      profile.outfit = i
      tuning()
      persist()
      ui.redraw()
      return
    }
    if (id === 'supply' || id === 'heal' || id === 'service') {
      const price = id === 'supply' ? 175 : id === 'service' ? Math.ceil(p.damage * 800) : 0
      if (profile.credits < price) return
      if (id === 'supply' && profile.kits < 5) profile.kits++
      else if (id === 'heal' && profile.kits > 0 && profile.health < 1) {
        profile.kits--
        profile.health = 1
      } else if (id === 'service') {
        profile.damage[profile.model] = 0
        profile.dents[profile.model].fill(0)
      } else return
      profile.credits -= price
      tuning()
      persist()
      ui.redraw()
      sound.beep(890)
      return
    }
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
      if (['quality', 'height', 'adaptive', 'reflection', 'detail', 'renderScale'].includes(arg))
        engine.resize()
      if (arg === 'quality') ui.redraw()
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
      if (id === 'pit' && atService(state)) {
        profile.damage[p.model] = 0
        profile.dents[p.model].fill(0)
        p.boost = 1
        if (profile.homes.includes(1)) profile.health = 1
        tuning()
        persist()
        sound.beep(830)
        ui.notify('Sora service  /  Vehicle ready')
        return
      }
      if (id === 'ride') {
        if (state.run) {
          ui.notify('Stay in the car during events')
          return
        }
        if (state.walk) {
          if (walker.actor.pos.distanceTo(p.pos) > 4.4) {
            ui.notify('Move closer to your ' + models[p.model].name)
            return
          }
          leaveFoot()
          walker.enter()
        } else {
          if (Math.abs(p.speed) > 3) {
            ui.notify('Stop the car to exit')
            return
          }
          const charge = p.boost
          if (!walker.exit()) {
            ui.notify('Move to an open space to exit')
            return
          }
          p.parked = true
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
      if ((id === 'leftSignal' || id === 'rightSignal') && !state.walk) {
        const sign = id === 'leftSignal' ? 1 : -1
        p.signal = p.signal === sign ? 0 : sign
        ui.notify(p.signal ? (sign === 1 ? 'Left signal' : 'Right signal') : 'Signals off')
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
    const priorRoute = state.run.branch
    const event = advance(state.run, p, dt, rain)
    if (!priorRoute && state.run.branch) ui.notify(state.run.branch + ' route  /  Dispatch assigned')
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
      link.download = 'Cyber-Police-' + Date.now() + '.png'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 30000)
    })
  }
  function frame(now) {
    const frozen = !['play', 'photo', 'garage', 'menu', 'dealer'].includes(state.screen)
    if (frozen && !snap && now - prior < 1000 / 18) {
      requestAnimationFrame(frame)
      return
    }
    const delta = Math.max(0, (now - prior) * 0.001),
      dt = Math.min(0.1, delta)
    prior = now
    elapsed += dt
    const input = controls.sample(dt)
    const { screen, run } = state,
      active = screen === 'play',
      showroom = screen === 'menu' || screen === 'garage' || screen === 'dealer'
    if (active || (showroom && !run)) {
      t += dt
      if (active) clock = (clock + dt / 30) % 24
      rain = weather(dt, t, settings.rain)
      flow.people(showroom ? stand.pos : state.driver().pos, t, !!run)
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
        flow.update(step, t, !!run, false, state.driver().pos, acc < 2 * step)
        if (!state.walk && (!run || (run.mission.pursuit && run.elapsed >= 0))) {
          const outcome = police.step(step, !!run)
          if (outcome === 'escaped') {
            profile.credits += 500
            profile.xp += 200
            profile.escapes = (profile.escapes || 0) + 1
            persist()
            ui.notify('Escaped  /  +500 CR  +200 XP')
            sound.beep(990, 0.5)
          } else if (outcome === 'wanted') ui.notify('Patrol alerted  /  Open a gap for 6 s')
          else if (outcome === 'caught') {
            if (run) {
              run.done = run.caught = true
              finish()
              break
            }
            const fine = Math.min(400, profile.credits)
            profile.credits -= fine
            persist()
            sim.reset(...safeReset(p))
            snap = true
            ui.notify('Stopped by patrol  /  −' + fine + ' CR')
          }
        }
        if (state.walk) {
          walker.step(input, cam.yaw, step, t)
          sim.world.step()
          sim.car.setLinvel({ x: 0, y: 0, z: 0 }, true)
          sim.car.setTranslation({ x: p.pos.x, y: 0.52, z: p.pos.z }, true)
        } else if (!run || run.elapsed >= 0) sim.drive(input, rain)
        if (!state.walk && (!run || run.elapsed >= 0) && p.hit) {
          debris.burst(p)
          p.dents[p.contact] = Math.min(1, p.dents[p.contact] + p.hit * 0.58 * p.armor)
          p.damage = profile.damage[p.model] = Math.min(1, p.damage + p.hit * 0.13 * p.armor)
          stand.damage = p.damage
          if (!run) {
            profile.health = Math.max(0, profile.health - 0.18 * p.hit * p.armor)
            if (profile.health === 0) {
              begin('play', properties[profile.homes[0]]?.at || start)
              profile.health = 1
              const bill = Math.min(300, profile.credits)
              profile.credits -= bill
              ui.notify('Recovered  /  −' + bill + ' CR')
              persist()
              break
            }
          }
          p.hit = 0
        }
        if (p.landed >= 5 && !state.walk) {
          sound.beep(68, 0.25, 0.25)
          if (!run || run.mission.jump) ui.notify('Landed  /  ' + Math.floor(p.landed) + ' m')
          if (!run && p.landed > profile.jumpBest) {
            profile.jumpBest = p.landed
            persist()
          }
        }
        if (run) updateRace(step)
        acc -= step
      }
    } else if (screen === 'menu') {
      flow.update(0, t, false, false, stand.pos)
    }
    const driver = state.driver(),
      visual = showroom ? stand : p
    if (showroom) walker.hide()
    else if (state.walk) walker.show()
    gridCars(run, p, t, active ? dt : 0)
    car.update(visual, active ? dt : 0, t)
    if (!showroom) walker.transfer()
    supplies(driver, t, !run && !showroom, () => {
      if (!active || profile.kits >= 5) return false
      profile.kits++
      persist()
      ui.notify('Medkit collected  /  ' + profile.kits + ' of 5')
      sound.beep(810, 0.32)
      return true
    })
    tracks(visual, t, showroom)
    lights(p, t, showroom)
    debris.update(active ? dt : 0, showroom)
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
    if (active && !run) {
      const zone = district(driver.pos.x, driver.pos.z)
      if (!profile.visited.includes(zone)) {
        profile.visited.push(zone)
        persist()
      }
    }
    if (active || screen === 'result' || screen === 'estate') {
      const awards = unlock(profile)
      if (awards.length) {
        persist()
        ui.notify(awards.join(' + ') + '  /  +' + awards.length * 300 + ' XP')
        sound.beep(1280, 0.52)
      }
    }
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
    const inside = cam.mode === 4 && !p.tumble && !showroom && !state.walk && screen !== 'photo'
    car.group.visible = !inside
    interior(p, inside, t)
    snap = false
    sound.update(driver, active && (!run || run.elapsed >= 0), rain, flow.passing(driver))
    state.hour = settings.hour < 0 ? clock : settings.hour
    engine.draw(
      visual,
      t,
      rain,
      state.hour,
      weather.flash,
      showroom ? stand : driver,
      screen === 'photo',
      car.group,
    )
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
