import { dealer, homes, career, services } from './showroom.js'
import { models, atService } from './catalog.js'
import { districts, district } from './network.js'
import { clockFace } from './daylight.js'
import { brand, icon } from './brand.js'
import { driverList, activeDriver, settings, touch, profile, money, level, colors } from './storage.js'
import { events, clock } from './missions.js'
import { keys, keyName } from './input.js'
import { drawMap, pickPoint } from './map.js'
import { clamp } from './common.js'
const $ = (id) => document.getElementById(id)
const btn = (id, name, ic, cls = '') =>
  `<button data-act="${id}" class="${cls}">${ic ? icon(ic) : ''}<span>${name}</span></button>`
const square = (id, name, ic) =>
  `<button data-act="${id}" class="square" title="${name}" aria-label="${name}">${icon(ic)}</button>`
const wallet = () =>
  `<div class="wallet"><em>LV ${String(level()).padStart(2, '0')}</em><b>${money(profile.credits)} <i>CR</i></b></div>`
const small = (k, label) => `<span class="shortcut"><kbd>${keyName(k)}</kbd>${label}</span>`
const range = (key, title, a = 0, b = 1) =>
  `<label>${title}<input type="range" data-opt="${key}" value="${settings[key]}" min="${a}" max="${b}" step="0.01"><output>${Math.round(settings[key] * 100)}</output></label>`
const check = (key, title) =>
  `<label>${title}<input type="checkbox" data-opt="${key}" ${settings[key] ? 'checked' : ''}></label>`
const select = (key, title, list, values) =>
  `<label>${title}<select data-opt="${key}">${list.map((v, i) => `<option value="${values?.[i] ?? i}" ${settings[key] === (values?.[i] ?? i) ? 'selected' : ''}>${v}</option>`).join('')}</select></label>`
const base = (label, title, body, cls = '') =>
  `<div class="shade"><section class="panel ${cls}"><header>${square('back', 'Back', 'back')}<div><sub>${label}</sub><h2>${title}</h2></div></header>${body}</section></div>`
const safeName = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
function drivers() {
  return base(
    'Local saves',
    'Driver profiles',
    '<p>Each driver has separate progress, vehicles and saves. Edit a name and select the driver to save it.</p>' +
      driverList()
        .map(
          (d, i) =>
            '<div class="driverRow"><input id="driver' +
            i +
            '" maxlength="18" aria-label="Driver ' +
            (i + 1) +
            ' name" value="' +
            safeName(d.driverName) +
            '"><small>LV ' +
            (1 + Math.floor(d.xp / 1000)) +
            ' · ' +
            money(d.credits) +
            ' CR</small>' +
            btn('selectDriver-' + i, i === activeDriver ? 'Save name' : 'Select', 'go', 'plain') +
            '</div>',
        )
        .join(''),
    'wide',
  )
}
function title() {
  return `<div id="home">
  <div class="stack"><h1>${brand}</h1>
  <nav>
  <button class="primary" data-act="events">${icon('race')}<span>Start race</span>${icon('arrow')}</button>
  ${btn('roam', 'Free roam', 'roam')}
  ${profile.slot ? btn('load', 'Continue drive', 'go') : ''}
  ${btn('garage', 'Garage', 'garage')}
  ${btn('settings', 'Settings', 'settings')}
  </nav></div>
  <div class="topright"><button class="profileBtn" data-act="drivers" aria-label="Driver profiles">${safeName(profile.driverName)} ▾</button>${wallet()}${document.fullscreenEnabled ? square('full', 'Toggle fullscreen', 'full') : ''}</div>
  <footer>${btn('controls', 'Controls', 'controls', 'subtle')}
  <div class="location">${icon('location')}<b>KABUL CITY</b><span>/</span> DOWNTOWN</div>
  </footer>
 </div>`
}
function eventList() {
  return base(
    'Kabul City  /  Night series',
    'Select event',
    `<div class="events">${events
      .map(
        (e, i) => `
 <button data-act="race-${i}" class="event"><div class="ordinal">0${i + 1}</div>
 <div><sub>${e.type}  /  ${e.points.length} gates</sub><h3>${e.name}</h3><p>${e.desc}</p>
 <strong>${money(e.reward)} CR</strong> <small>${profile.best[i] ? 'BEST  ' + clock(profile.best[i]) : 'TARGET  ' + clock(e.par)}</small></div>${icon('arrow')}</button>`,
      )
      .join('')}</div>`,
    'series',
  )
}
function settingsPage() {
  return base(
    'Preferences',
    'Settings',
    `<div class="opts"><div>
 <sub>Graphics</sub>
 ${select('quality', 'Preset', ['Low', 'Medium', 'High', 'Ultra', 'Cinematic', 'Custom'])}
 ${settings.quality === 5 ? select('renderScale', 'Base scale', ['65%', '80%', '100%', '120%', '150%'], [0.65, 0.8, 1, 1.2, 1.5]) + select('reflection', 'Reflections', ['30%', '40%', '51%', '70%', '92%'], [0.3, 0.4, 0.51, 0.7, 0.92]) + select('detail', 'Street detail', ['118 m', '148 m', '179 m', '224 m', '310 m'], [118, 148, 179, 224, 310]) : ''}
 ${select('height', 'Render height', ['Auto', '720p', '1080p', '1440p', '4K'], [0, 720, 1080, 1440, 2160])}
 ${check('adaptive', 'Adaptive resolution')}
 ${range('exposure', 'Exposure', 0.55, 1.4)}
 ${check('bloom', 'Neon bloom')}
 ${check('blur', 'Speed blur')}
 ${check('occlusion', 'Ambient occlusion')}
 ${check('dof', 'Photo depth of field')}
 ${check('shafts', 'Sun rays & flare')}
 ${check('stats', 'FPS display')}</div><div>
 <sub>Sound</sub>${range('music', 'Music')}${range('effects', 'Effects')}${range('ambient', 'Ambience')}
 <sub>Sky and weather</sub>${select('hour', 'Time', ['24 h cycle', 'Dawn', 'Noon', 'Sunset', 'Midnight'], [-1, 6.3, 12, 17.8, 0])}${select('rain', 'Rainfall', ['Dynamic', 'Clear', 'Drizzle', 'Heavy', 'Storm'], [-1, 0, 0.27, 0.83, 1])}
 ${btn('controls', 'Controls', 'controls', 'plain')}
 </div></div>${btn('back', 'Done', 'go', 'primary')}`,
    'wide',
  )
}
function garage() {
  const upgrade = (k, label, cost) =>
    `<button class="upgrade" data-act="buy-${k}" ${profile[k] === 3 || profile.credits < cost ? 'disabled' : ''}><span>${label} · ${profile[k]} / 3</span><strong>${profile[k] === 3 ? 'MAX' : money(cost) + ' CR'}</strong></button>`
  return `<div class="workshop"><div class="garage">
 <header>${square('back', 'Back', 'back')}<h2>Garage</h2></header>
 <sub>${models[profile.model].code}  /  ${models[profile.model].type}</sub><h3>${models[profile.model].name}</h3>
 ${wallet()}<div class="paints">${colors.map((c, i) => `<button aria-label="${['Solar', 'Frost', 'Ion', 'Ember', 'Iris', 'Volt', 'Carbon'][i]} paint" style="--paint:${c}" data-act="paint-${i}" class="${i === profile.paint ? 'selected' : ''}"></button>`).join('')}</div>
 ${upgrade('engine', 'Power', 1200 * (profile.engine + 1))}${upgrade('tires', 'Grip', 900 * (profile.tires + 1))}
 ${services()}
 ${btn('back', 'Done', 'go', 'primary')}</div></div>`
}
function touchControls(walk) {
  const hold = (name, label, cls = '') =>
    `<button data-hold="${name}" class="pad ${cls}">${label}</button>`
  return `<div class="touch">
 <div>${hold('left', '◀')}${hold('right', '▶')}${walk ? hold('duck', 'Low') : ''}</div>
 <div>${hold('brake', walk ? 'Jump' : 'Drift')}${hold('boost', walk ? 'Run' : 'Boost')}${hold('down', '▼')}${hold('up', '▲', 'gas')}</div>
 </div>`
}
function hud(state) {
  const { run, walk } = state
  const pitLabel = touch ? 'Sora service' : keyName('pit') + '  /  Sora service'
  return `<div class="hud ${touch ? 'mobile' : ''}">
 <div class="lefttop">${run ? `<sub>${run.mission.name}</sub><div class="timer" id="time"></div><b id="gate"></b>` : `<sub>${icon('location')} <span id="zone">Downtown</span></sub><b id="balance"></b>`}</div>
 <button id="pit" data-act="pit" hidden>${pitLabel} &middot; Free</button>
 <div class="righttop">
 ${!run ? square('events', 'Select event', 'race') : ''}
 ${touch && !run ? square('ride', 'Enter or exit', 'car') : ''}
 ${touch ? (walk ? '' : square('cam', 'Camera', 'cam')) + square('reset', 'Recover', 'reset') : ''}
 ${square('pause', 'Pause', 'pause')}</div>
 <button class="mini" aria-label="World map" data-act="map"><canvas width="360" height="360" id="mini"></canvas></button>
 <div id="condition"></div><div id="pursuit"></div><div id="guidance"></div><div id="count"></div>
 ${
   walk
     ? `<div class="onfoot"><sub id="focus"></sub><meter min="0" max="1" id="stamina"></meter></div>`
     : `
 <div class="speedo">
 <div id="rpm"></div><div class="readout"><div id="gear"></div><div id="speed"></div><div><i id="lamps">${icon('light')}</i><b>KM/H</b></div></div>
 <div class="charge"><i id="charge"></i></div><small>BOOST</small>
 </div>`
 }
 ${touch ? touchControls(walk) : `<div class="hints">${small('map', 'Map')}${walk ? small('brake', 'Jump') : small('cam', 'Camera')}${run ? small('reset', 'Recover') : small('ride', walk ? 'Enter' : 'Exit')}${small('boost', walk ? 'Sprint' : 'Boost')}</div>`}
 </div>`
}
function pause(state) {
  return base(
    'Cyber Police',
    'Paused',
    `<nav>${btn('back', 'Resume', 'go', 'primary')}
 ${!state.run && !state.p.patrol.level && profile.manual ? btn('manual', 'Load manual save', 'go') : ''}
 ${state.run ? btn('restart', 'Restart event', 'reset') : btn('save', 'Save drive', 'save')}
 ${btn('map', 'World map', 'map')}${!state.run ? btn('garage', 'Garage', 'garage') : ''}
 ${touch ? btn('togglelight', state.p.lights ? 'Lights off' : 'Lights on', 'light') : ''}${btn('photo', 'Photo mode', 'cam')}
 ${btn('settings', 'Settings', 'settings')}${btn('home', 'Main menu', 'home')}</nav>`,
  )
}
function controls() {
  return base(
    'Select a key to rebind',
    'Controls',
    `<div class="bindings">${Object.entries(keys)
      .map(
        ([k, v]) =>
          `<label>${v[1]}<button data-act="bind-${k}" ${k === 'pause' ? 'disabled' : ''}>${keyName(k)}</button></label>`,
      )
      .join('')}</div>
 <p>Drag to look around. Scroll to zoom in photo mode. On a controller, use the triggers to drive, left stick to steer, A for boost and B to drift.</p>
 ${btn('back', 'Done', 'go', 'primary')}`,
    'wide',
  )
}
function result(state) {
  const { run, payout } = state
  return base(
    run.mission.name,
    run.caught
      ? 'Intercepted'
      : run.won
        ? 'Victory'
        : run.mission.jump && run.longest < 20
          ? 'Jump missed'
          : run.field
            ? 'Place ' + run.rank + ' / 4'
            : run.index === 0
              ? 'Second place'
              : 'Time up',
    `
 <div class="score">${clock(run.elapsed + run.penalty)}</div>
 ${run.mission.jump ? '<p>Longest landing · ' + Math.floor(run.longest) + ' m / 20 m</p>' : ''}
 <p>Target ${clock(run.mission.par)} ${run.penalty ? ' · +' + run.penalty + ' s in penalties' : ''}</p>
 <h3>+${money(payout)} CR · +${run.won ? 600 : 150} XP</h3>
 <nav>${btn('restart', 'Retry', 'reset', 'primary')}${btn('events', 'Change event', 'race')}${btn('roam', 'Free roam', 'roam')}${btn('home', 'Main menu', 'home')}</nav>`,
  )
}
function worldMap(state) {
  return base(
    'Kabul City  /  All districts',
    'World map',
    `<canvas width="1580" height="790" id="map"></canvas>
 <p>${state.run ? 'Follow the yellow route to the next gate.' : 'Tap any street to set GPS. Cyan dots mark caches. Climb violet lockers on foot for medkits.'}</p>
 ${!state.run && state.wp ? btn('clear', 'Clear GPS', 'reset', 'plain') : ''}`,
    'mapPanel',
  )
}
export function interfaceLayer(state, action) {
  $('ui').innerHTML = '<div id="page"></div><div id="toast"></div><div id="stats"></div>'
  let toastTimer = 0,
    lastMap = 0,
    ref = {}
  const pages = {
    menu: title,
    drivers,
    play: hud,
    pause,
    settings: settingsPage,
    garage,
    dealer,
    career: () => base('Garage', 'Driver', career(), 'wide'),
    estate: () => base('Garage', 'Properties', homes(), 'wide'),
    events: eventList,
    controls,
    result,
    map: worldMap,
    photo: () =>
      `<div class="photobar">${btn('back', 'Back', 'back', 'plain')}${touch ? btn('zoomIn', '+', '', 'plain') + btn('zoomOut', '−', '', 'plain') : ''}${btn('snap', 'Save photo', 'cam', 'primary')}</div>`,
  }
  function redraw() {
    $('page').innerHTML = pages[state.screen](state)
    ref = {}
    for (const elem of $('page').querySelectorAll('[id]')) ref[elem.id] = elem
    if (state.screen === 'map') {
      const m = ref.map
      drawMap(m, state.driver(), state.run, state.wp, state.p, true)
      if (!state.run) m.onclick = (e) => action('waypoint', pickPoint(m, e))
    }
  }
  $('ui').addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]')
    if (!el || el.disabled) return
    if (el.dataset.act.startsWith('bind-')) el.textContent = 'Press key'
    action(el.dataset.act)
  })
  $('ui').addEventListener('input', (e) => {
    const key = e.target.dataset.opt
    if (!key) return
    settings[key] = e.target.type === 'checkbox' ? e.target.checked : Number(e.target.value)
    if (e.target.type === 'range')
      e.target.nextElementSibling.textContent = Math.round(settings[key] * 100)
    action('option', key)
  })
  const notify = (msg) => {
    const el = $('toast')
    el.textContent = msg
    el.classList.add('visible')
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.remove('visible'), 2250)
  }
  function display(elem, value) {
    const text = String(value)
    if (elem.textContent !== text) elem.textContent = text
  }
  function paint(now, guide) {
    if (state.screen !== 'play') return
    const p = state.driver(),
      run = state.run
    ref.pit.hidden =
      !atService(state) ||
      (state.p.damage === 0 && state.p.boost >= 1 && !(profile.homes.includes(1) && profile.health < 1))
    const damage = state.p.damage
    const condition = [
      p.tumble
        ? 'ROLLOVER  /  ' + (touch ? 'Tap recover' : keyName('reset') + ' to recover')
        : p.air > 0.03
          ? 'AIR  ' + Math.floor(p.jumpDistance) + ' m'
          : '',
      !run && profile.health < 1 ? 'HP ' + Math.round(profile.health * 100) + '%' : '',
      damage > 0.01 ? 'HULL ' + Math.round(100 - damage * 100) + '%' : '',
      state.p.signal ? (state.p.signal > 0 ? '◀' : '▶') : '',
    ]
      .filter(Boolean)
      .join('  ·  ')
    if (ref.condition.textContent !== condition) ref.condition.textContent = condition
    const patrol = state.p.patrol
    const status = patrol.level
      ? '▰'.repeat(patrol.level) +
        '▱'.repeat(5 - patrol.level) +
        '   ' +
        (patrol.capture
          ? 'STOP  ' + (4 - patrol.capture).toFixed(1) + ' s'
          : patrol.escape
            ? 'CLEAR  ' + (6 - patrol.escape).toFixed(1) + ' s'
            : patrol.air
              ? 'AIR SUPPORT'
              : 'PURSUIT')
      : ''
    if (ref.pursuit.textContent !== status) ref.pursuit.textContent = status
    if (ref.zone)
      display(ref.zone, districts[district(p.pos.x, p.pos.z)][0] + '  ·  ' + clockFace(state.hour))
    if (now - lastMap > 0.048) {
      drawMap(ref.mini, p, run, state.wp, state.p)
      lastMap = now
    }
    if (run) {
      ref.time.textContent = clock(run.elapsed + run.penalty)
      let gateText = `GATE  ${String(Math.min(run.gate + 1, run.mission.points.length)).padStart(2, 0)} / ${String(run.mission.points.length).padStart(2, 0)}    +    ${run.mission.par}s TARGET`
      if (run.branch) gateText = run.branch.toUpperCase() + ' / ' + gateText
      if (run.field) gateText = 'POS  ' + run.rank + ' / 4     ·     ' + gateText
      if (run.mission.jump)
        gateText = 'JUMP  ' + Math.floor(run.longest) + ' / 20 m    ·    ' + run.mission.par + 's TARGET'
      display(ref.gate, gateText)
      display(ref.count, run.elapsed < 0 ? Math.ceil(-run.elapsed) : run.elapsed < 0.86 ? 'GO' : '')
    } else display(ref.balance, money(profile.credits) + ' CR   /   ' + profile.found.length + ' CACHES')
    if (guide) {
      const [x, z] = guide.goal
      const delta = Math.atan2(p.pos.x - x, p.pos.z - z) - p.yaw
      const rel = Math.atan2(Math.sin(delta), Math.cos(delta))
      const label =
        Math.abs(rel) > 1.9
          ? 'Turn back'
          : Math.abs(rel) > 0.75
            ? rel > 0
              ? '← Left'
              : 'Right →'
            : ['↑ Straight', '← Left', 'Right →', 'Finish', 'GPS'][guide.sign]
      const brake =
        run &&
        (guide.sign === 1 || guide.sign === 2) &&
        p.speed > 20 &&
        guide.distance < Math.min(88, 13 + (p.speed * p.speed - 250) / 26)
      ref.guidance.classList.toggle('brake', !!brake)
      const content =
        run?.mission.alternate && !run.branch
          ? (brake ? 'Brake / ' : '') + '← Tunnel    /    Crest →'
          : (brake ? 'Brake  /  ' : '') + label + '  ·  ' + guide.distance + ' m'
      if (ref.guidance.textContent !== content) ref.guidance.textContent = content
    } else display(ref.guidance, '')
    if (p.walk) {
      ref.stamina.value = p.stamina
      ref.focus.textContent = p.climbing
        ? 'Climbing'
        : models[profile.model].name + '  /  ' + Math.round(p.pos.distanceTo(state.p.pos)) + ' m'
    } else {
      display(ref.speed, String(Math.round(3.6 * Math.abs(p.speed))).padStart(3, '0'))
      ref.rpm.style.setProperty('--pct', clamp((p.rpm / 8300) * 100, 0, 100) + '%')
      display(ref.gear, p.gear === -1 ? 'R' : p.gear)
      ref.charge.style.transform = 'scaleX(' + p.boost + ')'
      ref.lamps.style.opacity = p.lights ? 1 : 0.18
    }
  }
  return {
    notify,
    redraw,
    paint,
    stats: (text) => ($('stats').textContent = settings.stats ? text : ''),
  }
}
