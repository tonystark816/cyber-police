import { settings, save } from './storage.js'

export const keys = {
  up: ['KeyW', 'Accelerate / walk'],
  down: ['KeyS', 'Brake / reverse'],
  left: ['KeyA', 'Steer left'],
  right: ['KeyD', 'Steer right'],
  boost: ['ShiftLeft', 'Boost / sprint'],
  brake: ['Space', 'Handbrake / jump'],
  ride: ['KeyE', 'Enter / exit car'],
  cam: ['KeyC', 'Camera'],
  light: ['KeyF', 'Headlights'],
  leftSignal: ['KeyZ', 'Left signal'],
  rightSignal: ['KeyX', 'Right signal'],
  duck: ['ControlLeft', 'Crouch'],
  map: ['KeyM', 'Map'],
  pit: ['KeyB', 'Sora service'],
  garage: ['KeyG', 'Garage'],
  photo: ['KeyP', 'Photo mode'],
  reset: ['KeyR', 'Recover'],
  events: ['KeyT', 'Events'],
  pause: ['Escape', 'Pause / back'],
}
export const code = (k) => settings.bindings[k] || keys[k][0]
export const keyName = (k) =>
  code(k)
    .replace('Key', '')
    .replace('ControlLeft', 'Ctrl')
    .replace('ShiftLeft', 'Shift')
    .replace('Escape', 'Esc')
export function bindInputs(action, cam, active, current) {
  const held = new Set(),
    touch = new Map()
  let binding = '',
    last = [],
    swipe = null
  function clear() {
    held.clear()
    touch.clear()
    swipe = null
  }
  const digital = (k) => held.has(code(k)) || Array.from(touch.values()).includes(k)
  function keydown(e) {
    if (binding) {
      e.preventDefault()
      if (e.code !== 'Escape') {
        const other = Object.keys(keys).find((k) => code(k) === e.code)
        if (other) settings.bindings[other] = code(binding)
        settings.bindings[binding] = e.code
        save('settings', settings)
      }
      binding = ''
      action('controls')
      return
    }
    if (e.metaKey || e.altKey) return
    if (!active() && e.code !== 'Escape') {
      if (
        !e.repeat &&
        ((current() === 'map' && e.code === code('map')) ||
          (current() === 'garage' && e.code === code('garage')))
      ) {
        action('back')
        return
      }
      if (e.code === 'Enter' && e.target.tagName !== 'BUTTON') action('accept')
      return
    }
    const k = Object.keys(keys).find((k) => code(k) === e.code)
    if (!k) return
    e.preventDefault()
    held.add(e.code)
    if (!e.repeat && !['up', 'down', 'left', 'right', 'brake', 'boost', 'duck'].includes(k)) action(k)
  }
  window.addEventListener('keydown', keydown)
  window.addEventListener('keyup', (e) => held.delete(e.code))
  window.addEventListener('blur', () => {
    clear()
    if (active()) action('pause')
  })
  window.addEventListener('pointerdown', (e) => {
    const button = e.target.closest('[data-hold]')
    if (button) {
      touch.set(e.pointerId, button.dataset.hold)
      button.setPointerCapture(e.pointerId)
      button.classList.add('pressed')
      return
    }
    if (e.target.id === 'world' && active()) {
      swipe = { id: e.pointerId, x: e.clientX, y: e.clientY }
      e.target.setPointerCapture(e.pointerId)
    }
  })
  window.addEventListener('pointermove', (e) => {
    if (!swipe || e.pointerId !== swipe.id) return
    cam.turn(e.clientX - swipe.x, e.clientY - swipe.y)
    swipe.x = e.clientX
    swipe.y = e.clientY
  })
  for (let event of ['pointercancel', 'pointerup', 'lostpointercapture'])
    window.addEventListener(event, (e) => {
      if (swipe?.id === e.pointerId) swipe = null
      touch.delete(e.pointerId)
      e.target.classList?.remove('pressed')
    })
  window.addEventListener('wheel', (e) => {
    if (active()) cam.zoom(e.deltaY)
  })
  function sample(dt) {
    let gas = +digital('up') - digital('down'),
      turn = +digital('left') - digital('right')
    const pad = navigator.getGamepads?.()?.[0],
      v = (i) => pad?.buttons[i]?.value || 0
    if (pad) {
      if (active()) {
        if (Math.abs(pad.axes[0]) > 0.13) turn = -pad.axes[0]
        if (v(7) + v(6) > 0.06) gas = v(7) - v(6)
        if (Math.abs(pad.axes[2]) > 0.2 || Math.abs(pad.axes[3]) > 0.2)
          cam.turn(pad.axes[2] * dt * 450, pad.axes[3] * dt * 350)
      }
      for (const [n, k] of [
        [9, 'pause'],
        [3, 'ride'],
        [4, 'cam'],
        [8, 'map'],
        [2, 'reset'],
        [0, 'accept'],
      ]) {
        if (v(n) > 0.4 && !last[n] && (active() || k === 'pause' || k === 'accept')) action(k)
        last[n] = v(n) > 0.4
      }
    }
    return {
      gas,
      turn,
      boost: digital('boost') || v(0) > 0.4,
      brake: digital('brake') || v(1) > 0.4,
      crouch: digital('duck'),
    }
  }
  return {
    sample,
    clear,
    bind: (k) => {
      binding = k
    },
    cancel: () => (binding = ''),
  }
}
