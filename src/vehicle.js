import { coachwork } from './coachwork.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { V, bitmap, tint, halos, TAU, damp } from './common.js'
const steel = (color, metalness = 0.6, roughness = 0.25) =>
  new T.MeshStandardMaterial({ color, metalness, roughness, side: T.DoubleSide })
const light = (color, p) => new T.MeshBasicMaterial({ color: tint(color, p), side: T.DoubleSide })
function mount(g, geo, mat, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, mat)
  m.position.set(x, y, z)
  g.add(m)
  return m
}
function box(g, m, x, y, z, w, h, d, r = 0) {
  return mount(g, r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d), m, x, y, z)
}
function line(g, m, pts, r, curve = false) {
  const path = curve
    ? new T.CatmullRomCurve3(pts.map((v) => new V(...v)))
    : new T.LineCurve3(new V(...pts[0]), new V(...pts[1]))
  return mount(g, new T.TubeGeometry(path, curve ? 24 : 1, r, 7, false), m)
}
// Cross sections run along the car's longitudinal axis. Duplicate crease rows to sharpen panel edges.
function loft(g, m, rows, close = false) {
  const a = [],
    idx = [],
    w = rows[0].length
  for (let k = 0; k < rows.length; k++) {
    for (let j = 0; j < w; j++) {
      a.push(...rows[k][j])
      let b = k * w + j,
        e = j === w - 1 ? b + 1 - w : b + 1
      if (k && (j < w - 1 || close)) idx.push(b - w, b, e, e, e - w, b - w)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(a, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return mount(g, geo, m)
}
function bake(g) {
  const groups = new Map()
  for (let m of [...g.children]) {
    if (!m.isMesh || m.material.map) continue
    m.updateMatrix()
    let geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry
    geo.applyMatrix4(m.matrix)
    geo.deleteAttribute('uv')
    if (!groups.has(m.material)) groups.set(m.material, [])
    groups.get(m.material).push(geo)
    g.remove(m)
  }
  for (let [mat, geos] of groups) mount(g, mergeGeometries(geos), mat)
}
export function buildCar(scene, paint = 0xffac16) {
  const group = new T.Group(),
    body = new T.Group()
  scene.add(group)
  group.add(body)
  const enamel = new T.MeshPhysicalMaterial({
    color: paint,
    metalness: 0.5,
    roughness: 0.225,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
    side: T.DoubleSide,
  })
  const glass = steel(0x101628, 0.55, 0.09),
    carbon = steel(0x10121b, 0.34, 0.36),
    alloy = steel(0xa8b8c8, 0.9, 0.2)
  const black = steel(0x04060a, 0.1, 0.51),
    red = light(0xff0526, 4),
    led = light(0xd6f9ff, 8),
    stripe = light(0xff7032, 2)
  const sections = [
    [-2.34, 0.76, 0.408, 0.34],
    [-2.28, 0.96, 0.5, 0.4],
    [-2.1, 1.015, 0.606, 0.51],
    [-1.87, 1.045, 0.72, 0.57],
    [-1.63, 1.066, 0.827, 0.616],
    [-1.38, 1.065, 0.862, 0.654],
    [-1.16, 1.045, 0.827, 0.69],
    [-0.93, 1.014, 0.76, 0.716],
    [-0.67, 0.975, 0.735, 0.71],
    [-0.19, 0.961, 0.716, 0.68],
    [0.32, 0.974, 0.738, 0.69],
    [0.64, 1.006, 0.778, 0.721],
    [0.93, 1.065, 0.84, 0.771],
    [1.22, 1.104, 0.907, 0.776],
    [1.47, 1.114, 0.92, 0.784],
    [1.75, 1.105, 0.874, 0.79],
    [2.08, 1.068, 0.83, 0.776],
    [2.22, 1.02, 0.795, 0.746],
    [2.26, 0.96, 0.764, 0.734],
  ]
  loft(
    body,
    enamel,
    sections.map(([z, w, h, t]) => {
      let hole = Math.abs(Math.abs(z) - 1.43),
        base = hole < 0.5 ? Math.min(h - 0.072, 0.327 + Math.sqrt(0.25 - hole * hole) * 0.887) : 0.185
      let a = [
        [w * 0.02, t + 0.014],
        [w * 0.48, t],
        [w * 0.64, t + 0.012],
        [w * 0.78, h - 0.014],
        [w * 0.9, h],
        [w * 0.967, h - 0.025],
        [w, h - 0.076],
        [w, Math.min(h - 0.068, Math.max(0.42, base + 0.02))],
        [w * 0.959, base],
        [w * 0.79, Math.min(t - 0.094, base * 0.71)],
      ]
      return [
        ...a
          .slice()
          .reverse()
          .map(([x, y]) => [-x, y, z]),
        ...a.map(([x, y]) => [x, y, z]),
      ]
    }),
    true,
  )
  box(body, carbon, 0, 0.257, 0, 1.77, 0.264, 4.27, 0.095)
  box(body, carbon, 0, 0.248, 0.03, 1.945, 0.216, 2.17, 0.065)
  // Canopy, panoramic windshield, roof rails, flying buttresses and engine cover.
  const canopy = [
    [-1.13, 0.83, 0.713, 0.72],
    [-0.93, 0.822, 0.858, 0.803],
    [-0.365, 0.731, 1.229, 1.158],
    [-0.228, 0.714, 1.27, 1.19],
    [0.19, 0.718, 1.296, 1.21],
    [0.52, 0.747, 1.258, 1.15],
    [1.11, 0.803, 1.051, 0.977],
    [1.67, 0.801, 0.826, 0.82],
  ]
  loft(
    body,
    glass,
    canopy.map(([z, w, y, s]) => [
      [-0.902, 0.683, z],
      [-w, s, z],
      [-w * 0.86, y - 0.016, z],
      [0, y, z],
      [w * 0.86, y - 0.016, z],
      [w, s, z],
      [0.902, 0.683, z],
    ]),
  )
  loft(
    body,
    enamel,
    canopy.slice(2, 6).map(([z, w, y, s]) => [
      [-w, s + 0.008, z],
      [-w * 0.86, y - 0.003, z],
      [0, y + 0.016, z],
      [w * 0.86, y - 0.003, z],
      [w, s + 0.008, z],
    ]),
  )
  for (let side of [-1, 1]) {
    const s = side
    line(
      body,
      enamel,
      canopy.slice(0, 6).map(([z, w, y, a]) => [s * w, a, z]),
      0.037,
      true,
    )
    line(
      body,
      carbon,
      [
        [s * 0.74, 1.19, 0.29],
        [s * 0.91, 0.711, 0.44],
      ],
      0.044,
    )
    loft(
      body,
      enamel,
      [
        [0.38, 0.72, 1.204, 0.75],
        [0.58, 0.732, 1.159, 0.761],
        [1.1, 0.76, 1.005, 0.834],
        [1.82, 0.785, 0.814, 0.807],
      ].map(([z, w, y, b]) => [
        [s * (w - 0.14), y + 0.059, z],
        [s * w, y + 0.015, z],
        [s * 0.926, b, z],
        [s * 0.79, b - 0.13, z],
      ]),
    )
    const sideLine = (mat, p, r) =>
      line(
        body,
        mat,
        p.map(([x, y, z]) => [x * s, y, z]),
        r,
        p.length > 2,
      )
    sideLine(
      carbon,
      [
        [0.87, 0.829, -0.713],
        [1.118, 0.93, -0.64],
      ],
      0.028,
    )
    box(body, enamel, s * 1.116, 0.941, -0.659, 0.235, 0.102, 0.182, 0.048)
    box(body, glass, s * 1.121, 0.947, -0.564, 0.171, 0.076, 0.019, 0.009)
    sideLine(
      carbon,
      [
        [0.96, 0.204, -1.08],
        [1.007, 0.16, -0.5],
        [1.04, 0.18, 0.76],
        [1.08, 0.23, 1.04],
      ],
      0.058,
    )
    sideLine(
      enamel,
      [
        [0.995, 0.24, -1.02],
        [0.991, 0.227, -0.41],
        [1.015, 0.232, 0.515],
        [1.045, 0.32, 0.936],
      ],
      0.048,
    )
    loft(body, carbon, [
      [
        [s * 0.995, 0.24, 0.24],
        [s * 1.03, 0.6, 0.67],
        [s * 1.04, 0.72, 0.705],
      ],
      [
        [s * 1.05, 0.26, 0.948],
        [s * 1.074, 0.59, 0.909],
        [s * 1.055, 0.77, 0.804],
      ],
    ])
    sideLine(
      enamel,
      [
        [0.98, 0.35, -0.61],
        [0.994, 0.412, 0.12],
        [1.014, 0.554, 0.45],
        [1.04, 0.79, 0.73],
      ],
      0.026,
    )
    sideLine(
      carbon,
      [
        [0.996, 0.676, -0.809],
        [0.979, 0.471, -0.724],
        [0.98, 0.249, -0.565],
      ],
      0.009,
    )
    box(body, carbon, s * 0.983, 0.66, 0.237, 0.034, 0.029, 0.177, 0.01)
    // Recessed wheel arch lips
    for (const z of [-1.43, 1.43]) {
      const a = []
      for (let j = 0; j <= 20; j++) {
        let t = (Math.PI * j) / 20
        a.push([
          (z > 0 ? 1.08 : 1.036) - 0.031 * Math.pow(Math.cos(t), 2),
          0.368 + 0.428 * Math.sin(t),
          z + 0.445 * Math.cos(t),
        ])
      }
      sideLine(carbon, a, 0.027)
      sideLine(
        enamel,
        a.map(([x, y, z]) => [x + 0.002, y + 0.03, z]),
        0.024,
      )
    }
    sideLine(
      carbon,
      [
        [0.46, 0.529, -2.06],
        [0.528, 0.629, -1.72],
        [0.604, 0.69, -1.24],
      ],
      0.012,
    )
    // LED eyebrows and split grille
    sideLine(
      carbon,
      [
        [0.485, 0.525, -2.226],
        [0.84, 0.6, -2.143],
        [0.971, 0.682, -1.932],
      ],
      0.076,
    )
    sideLine(
      led,
      [
        [0.494, 0.559, -2.274],
        [0.855, 0.648, -2.179],
        [0.976, 0.715, -1.96],
      ],
      0.022,
    )
    sideLine(
      led,
      [
        [0.595, 0.497, -2.264],
        [0.864, 0.587, -2.198],
        [0.983, 0.674, -1.986],
      ],
      0.012,
    )
    sideLine(
      stripe,
      [
        [1.027, 0.51, -2.025],
        [1.044, 0.56, -1.919],
      ],
      0.018,
    )
  }
  for (let i = 0; i < 7; i++) {
    const z = 0.7 + 0.139 * i
    box(body, carbon, 0, 1.225 - (z - 0.7) * 0.364, z, 1.19, 0.04, 0.105, 0.016).rotation.x = 0.27
  }
  box(body, carbon, 0, 0.295, -2.206, 1.944, 0.25, 0.259, 0.07)
  box(body, carbon, 0, 0.157, -2.23, 2.02, 0.067, 0.334, 0.032)
  for (let j = -5; j <= 5; j++) box(body, black, j * 0.145, 0.303, -2.336, 0.026, 0.18, 0.108)
  // Rear fascia, twin light blades, small metal badge, six strakes and machined exhausts.
  box(body, carbon, 0, 0.503, 2.146, 2.04, 0.517, 0.272, 0.116)
  box(body, black, 0, 0.57, 2.251, 1.978, 0.306, 0.095, 0.045)
  box(body, enamel, 0, 0.781, 2.165, 2.036, 0.089, 0.203, 0.044)
  box(body, carbon, 0, 0.839, 2.184, 2.092, 0.047, 0.124, 0.019)
  box(body, red, 0, 0.68, 2.307, 1.733, 0.023, 0.032, 0.008)
  for (let s of [-1, 1]) {
    const tail = (y, r, end) =>
      line(
        body,
        red,
        [
          [s * end, y, 2.309],
          [s * 0.88, y + 0.031, 2.287],
          [s * 1.02, y + 0.053, 2.191],
          [s * 1.061, y + 0.061, 2.062],
        ],
        r,
        true,
      )
    tail(0.697, 0.028, 0.217)
    tail(0.62, 0.016, 0.47)
    box(body, red, s * 0.83, 0.362, 2.302, 0.19, 0.025, 0.026)
    for (let j = 0; j < 6; j++)
      box(body, carbon, s * (0.54 + j * 0.064), 0.499, 2.298, 0.017, 0.128, 0.033).rotation.z = -s * 0.42
    for (let j = 0; j < 2; j++) {
      const x = s * (0.686 + j * 0.171)
      mount(body, new T.CylinderGeometry(0.083, 0.083, 0.19, 24), alloy, x, 0.242, 2.237).rotation.x =
        Math.PI / 2
      mount(body, new T.CircleGeometry(0.067, 24), black, x, 0.242, 2.334)
      mount(body, new T.TorusGeometry(0.058, 0.005, 6, 26), stripe, x, 0.242, 2.335)
    }
  }
  box(body, carbon, 0, 0.192, 2.098, 1.917, 0.117, 0.34, 0.047)
  for (let j = -3; j <= 3; j++)
    box(body, carbon, j * 0.167, 0.165, 2.193, 0.031, 0.172, 0.43).rotation.x = -0.17
  const plate = bitmap(512, 160, (g, w, h) => {
    g.fillStyle = '#050917'
    g.fillRect(0, 0, w, h)
    g.strokeStyle = '#91a4a9'
    g.lineWidth = 7
    g.strokeRect(2, 2, w - 4, h - 4)
    g.fillStyle = 'white'
    g.font = 'bold 91px Arial'
    g.textAlign = 'center'
    g.fillText('CP•KBL', 256, 111)
  })
  mount(
    body,
    new T.PlaneGeometry(0.492, 0.154),
    new T.MeshBasicMaterial({ map: plate }),
    0,
    0.456,
    2.318,
  )
  for (let i of [-1, 1])
    box(body, alloy, i * 0.036, 0.588, 2.314, 0.022, 0.099, 0.027).rotation.z = -0.59
  bake(body)
  const centerOffset = new V()
  const rotor = light(0xff4010, 0)
  const wheels = []
  for (let s of [-1, 1])
    for (let z of [-1.43, 1.43]) {
      const pivot = new T.Group(),
        wh = new T.Group()
      group.add(pivot)
      pivot.add(wh)
      pivot.position.set(s * (z > 0 ? 0.926 : 0.891), 0.381, z)
      const wheel = (geometry, mat, off) => {
        let m = mount(wh, geometry, mat, off * s, 0, 0)
        m.rotation.z = Math.PI / 2
        return m
      }
      wheel(new T.CylinderGeometry(0.38, 0.38, 0.298, 48), black, 0)
      wheel(new T.CylinderGeometry(0.283, 0.283, 0.31, 44), carbon, 0)
      wheel(new T.CylinderGeometry(0.232, 0.232, 0.014, 38), alloy, 0.157)
      wheel(new T.CylinderGeometry(0.078, 0.078, 0.058, 24), carbon, 0.177)
      for (let [radius, t, mat, off] of [
        [0.304, 0.014, alloy, 0.151],
        [0.29, 0.008, black, 0.166],
        [0.357, 0.006, carbon, 0.148],
        [0.055, 0.01, enamel, 0.212],
      ]) {
        mount(wh, new T.TorusGeometry(radius, t, 8, 44), mat, s * off, 0, 0).rotation.y = Math.PI / 2
      }
      for (let j = 0; j < 10; j++) {
        let angle = (j / 10) * TAU
        const spoke = (a, l) => [s * 0.177, Math.cos(a) * l, Math.sin(a) * l]
        line(wh, j % 2 ? carbon : alloy, [spoke(angle, 0.047), spoke(angle + 0.21, 0.291)], 0.021)
        line(wh, carbon, [spoke(angle, 0.085), spoke(angle - 0.054, 0.292)], 0.016)
      }
      const disc = mount(pivot, new T.RingGeometry(0.127, 0.222, 40), rotor, 0.167 * s, 0, 0)
      disc.rotation.y = (s * Math.PI) / 2
      bake(wh)
      wh.children.forEach((m) => {
        if (m.material !== black && m.material !== carbon) m.layers.set(1)
      })
      box(pivot, stripe, s * 0.166, 0.044, 0.161, 0.04, 0.182, 0.072)
      wheels.push({ pivot, wh, z, side: s, disc })
    }
  const rear = halos(
    [
      [-0.77, 0.693, 2.36, tint(0xff001c, 0.49), 0.68],
      [0.77, 0.693, 2.36, tint(0xff001c, 0.49), 0.68],
    ],
    group,
  )
  const front = halos(
    [
      [-0.79, 0.632, -2.26, tint(0xafefff, 1.5), 1.34],
      [0.79, 0.632, -2.26, tint(0xafefff, 1.5), 1.34],
    ],
    group,
  )
  const choose = coachwork(group, body, wheels, front, rear, {
    box,
    line,
    loft,
    mount,
    bake,
    enamel,
    glass,
    carbon,
    alloy,
    black,
    red,
    led,
    stripe,
  })
  const blink = [-1, 1].map((side) => [
    box(group, stripe, 0.95 * side, 0.645, 2.241, 0.125, 0.04, 0.08),
    box(group, stripe, 0.93 * side, 0.603, -2.159, 0.135, 0.05, 0.08),
  ])
  return {
    choose,
    group,
    enamel,
    update(p, dt, t) {
      if (p.doorTime > 0) p.doorTime = Math.max(0, p.doorTime - dt * 1.55)
      choose.animate(p)
      blink.forEach((pair, i) =>
        pair.forEach((b, j) => {
          b.visible = !!p.signal && p.signal === (i ? -1 : 1) && Math.sin(10 * t) > 0
          if (b.visible)
            b.position.set(
              (i ? 1 : -1) * (p.model === 2 ? 0.211 : 0.946),
              p.model === 1 ? 0.898 : p.model === 2 ? 0.975 : 0.659,
              (j ? -1 : 1) * (p.model === 2 ? 1.079 : p.model === 1 ? 2.303 : 2.242),
            )
        }),
      )
      group.position.copy(p.pos)
      group.rotation.set(
        p.air ? p.airPitch : Math.atan(p.grade || 0),
        p.yaw,
        p.model === 2 ? p.lean || 0 : p.ride?.bank || 0,
        'YXZ',
      )
      if (p.tumble) {
        group.quaternion.copy(p.tumble.q)
        group.position.add(centerOffset.set(0, -p.tumble.center, 0).applyQuaternion(group.quaternion))
        group.position.y += p.tumble.center
      }
      if (p.ride) {
        body.rotation.x = p.ride.pitch
        body.rotation.z = p.ride.roll
      } else {
        body.rotation.x = damp(body.rotation.x, p.braking ? -0.023 : p.throttle ? 0.012 : 0, 7, dt)
        body.rotation.z = damp(
          body.rotation.z,
          -p.steer * Math.min(1, Math.abs(p.speed) * 0.055) * 0.044,
          7,
          dt,
        )
      }
      body.position.y =
        (p.ride?.heave || 0) -
        (p.landing || 0) +
        0.0021 * Math.sin(t * 35) +
        Math.sin(t * 12) * Math.min(0.004, Math.abs(p.speed) * 0.00012)
      for (let i = 0; i < wheels.length; i++) {
        const { pivot, wh, z, disc } = wheels[i]
        disc.visible = (p.brakeHeat || 0) > 0.31
        pivot.position.y = 0.381 * pivot.scale.y + (p.ride?.contacts[i].offset || 0)
        wh.rotation.x -= (p.speed * dt) / (0.38 * pivot.scale.y)
        if (z < 0) pivot.rotation.y = p.steer * 0.43
      }
      const heat = Math.max(0, ((p.brakeHeat || 0) - 0.31) / 0.69)
      rotor.color.setRGB(0.16 + heat * 3.8, 0.17 + heat * heat * 0.78, 0.17 * (1 - heat))
      enamel.roughness = 0.225 + 0.49 * (p.damage || 0)
      red.color.copy(tint(0xff0216, p.braking ? 7 : 2.16))
      rear.scale.y = p.braking ? 1.025 : 1
      front.visible = p.lights
      led.color.copy(tint(0xc7eaff, p.lights ? 4.6 : 0.07))
    },
  }
}
