import * as T from 'three'
import { bitmap, tint, TAU } from './common.js'
import { models } from './catalog.js'

// A camera-local close-up rig. Dashboard dimensions follow vertical field of view.
export function cockpit(camera, scene, enamel) {
  const cabin = new T.Group(),
    wheel = new T.Group(),
    car = new T.Group(),
    bike = new T.Group()
  scene.add(camera)
  camera.add(cabin)
  cabin.add(car, bike)
  const dark = new T.MeshStandardMaterial({ color: 0x101623, roughness: 0.71 })
  const rubber = new T.MeshStandardMaterial({ color: 0x060809, roughness: 0.86 })
  const satin = new T.MeshStandardMaterial({ color: 0x435269, roughness: 0.31, metalness: 0.73 })
  const led = new T.MeshBasicMaterial({ color: tint(0x4edde3, 1.35) })
  function add(g, geo, mat, x, y, z) {
    const obj = new T.Mesh(geo, mat)
    obj.position.set(x, y, z)
    g.add(obj)
    return obj
  }
  const box = (g, m, x, y, z, w, h, d) => add(g, new T.BoxGeometry(w, h, d), m, x, y, z)
  const hoop = (g, m, x, y, z, r, t) => add(g, new T.TorusGeometry(r, t, 10, 62), m, x, y, z)
  box(car, dark, 0, -0.522, -0.84, 3, 0.452, 0.28).rotation.x = -0.18
  box(car, rubber, 0, -0.37, -0.676, 3, 0.26, 0.13).rotation.x = -0.22
  box(car, led, 0, -0.263, -0.639, 3, 0.004, 0.004)
  box(car, satin, 0, -0.272, -0.632, 3, 0.009, 0.006)
  box(car, enamel, 0, -0.369, -1.25, 1.92, 0.049, 0.694).rotation.x = -0.108
  for (let s of [-1, 1]) {
    box(car, dark, 0.777 * s, 0.019, -0.798, 0.098, 1.51, 0.117).rotation.z = s * 0.31
    box(car, rubber, 0.711 * s, 0.018, -0.79, 0.016, 1.47, 0.069).rotation.z = s * 0.31
    box(car, led, 0.695 * s, 0.018, -0.79, 0.003, 1.47, 0.006).rotation.z = s * 0.31
    hoop(car, satin, 0.372 * s, -0.285, -0.577, 0.063, 0.008)
    for (let i = -2; i < 3; i++)
      box(car, dark, 0.372 * s, -0.285 + i * 0.017, -0.572, 0.099, 0.007, 0.019)
  }
  car.add(wheel)
  wheel.position.set(0, -0.26, -0.461)
  hoop(wheel, rubber, 0, 0, 0, 0.147, 0.017)
  hoop(wheel, satin, 0, 0, 0.003, 0.131, 0.0035)
  box(wheel, enamel, 0, 0.149, 0, 0.014, 0.034, 0.037)
  for (let s of [-1, 1]) {
    box(wheel, satin, 0.087 * s, 0.006, 0.001, 0.104, 0.028, 0.023).rotation.z = s * 0.32
    box(wheel, dark, 0.084 * s, 0.011, 0.008, 0.088, 0.022, 0.019).rotation.z = s * 0.32
    for (let i = 0; i < 3; i++)
      box(wheel, led, s * (0.078 + i * 0.011), 0.011 + i * 0.004, 0.019, 0.005, 0.006, 0.004)
    box(bike, satin, s * 0.209, -0.228, -0.448, 0.191, 0.02, 0.022).rotation.z = s * 0.255
    box(bike, rubber, s * 0.348, -0.202, -0.437, 0.159, 0.048, 0.052)
    box(bike, dark, s * 0.276, -0.205, -0.44, 0.055, 0.072, 0.074)
    box(bike, led, s * 0.277, -0.201, -0.396, 0.019, 0.009, 0.007)
  }
  box(wheel, rubber, 0, 0, 0, 0.132, 0.085, 0.044)
  box(car, dark, 0, -0.231, -0.623, 0.436, 0.161, 0.109)
  box(bike, carbon(), 0, -0.228, -0.619, 0.366, 0.138, 0.095)
  function carbon() {
    return new T.MeshBasicMaterial({ color: 0x101a27 })
  }
  const display = bitmap(512, 144, () => {})
  display.generateMipmaps = false
  display.minFilter = T.LinearFilter
  const panel = add(
    cabin,
    new T.PlaneGeometry(0.303, 0.089),
    new T.MeshBasicMaterial({ map: display }),
    0,
    -0.213,
    -0.562,
  )
  panel.rotation.x = -0.062
  const ink = display.image.getContext('2d')
  cabin.traverse((m) => m.layers.set(1))
  let stamp = ''
  return (p, on, t) => {
    cabin.visible = on
    if (!on) return
    const motor = p.model === 2
    car.visible = !motor
    bike.visible = motor
    wheel.rotation.z = p.steer * 1.24
    bike.rotation.z = p.steer * 0.065
    cabin.scale.y = Math.tan((camera.fov * Math.PI) / 360) / 0.59
    cabin.position.y = Math.sin(t * 42) * 0.00052
    const kph = Math.round(Math.abs(p.speed) * 3.6),
      bars = Math.floor(p.rpm / 285)
    const key = [kph, bars, p.gear, p.model, p.signal].join('.')
    if (key === stamp) return
    stamp = key
    ink.fillStyle = '#040917'
    ink.fillRect(0, 0, 512, 144)
    for (let i = 0; i < 29; i++) {
      ink.fillStyle = i < bars ? (i < 23 ? '#6bffed' : '#ff2040') : '#233144'
      ink.fillRect(20 + i * 16.4, 11, 13, 14)
    }
    ink.font = 'italic 900 77px "Barlow Condensed"'
    ink.textAlign = 'center'
    ink.fillStyle = 'white'
    ink.fillText(kph, 256, 96)
    ink.font = 'bold 24px "Chakra Petch"'
    ink.fillStyle = '#82faff'
    ink.fillText('KM/H', 256, 127)
    ink.fillStyle = '#dcff29'
    ink.fillText(models[p.model].code, 414, 83)
    ink.font = '900 62px "Barlow Condensed"'
    ink.fillText(p.gear < 0 ? 'R' : p.gear, 93, 95)
    display.needsUpdate = true
  }
}
