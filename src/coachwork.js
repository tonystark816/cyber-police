import { panelWear } from './panels.js'
import * as T from 'three'
import { TAU } from './common.js'

// Alternate bodies share wheel assemblies and paint, glass and lamp materials.
export function coachwork(group, body, wheels, front, rear, kit) {
  const { box, line, loft, mount, bake, enamel, glass, carbon, alloy, black, red, led, stripe } = kit
  const base = new T.Group()
  base.add(...body.children)
  body.add(base)
  const shells = [base],
    suit = enamel.clone(),
    rider = new T.Group()
  function seated(g, parent, start) {
    rider.add(...g.children.slice(start))
    if (!rider.parent) parent.add(rider)
  }
  function create(id) {
    const g = new T.Group()
    const panel = (...a) => box(g, ...a)
    const rail = (m, r, ...pts) => line(g, m, pts, r, pts.length > 2)
    const ellipse = (m, x, y, z, w, h, d, angle = 0) => {
      const o = mount(g, new T.SphereGeometry(1, 22, 14), m, x, y, z)
      o.scale.set(w, h, d)
      o.rotation.x = angle
      return o
    }
    if (id === 1) {
      // High-clearance long roof with flared wheel arches, skid guards, panoramic glazing and cargo rails.
      panel(carbon, 0, 0.53, 0, 1.87, 0.53, 4.47, 0.13)
      panel(enamel, 0, 0.86, 0, 2.02, 0.54, 4.5, 0.16)
      panel(glass, 0, 1.166, 0.331, 1.59, 0.158, 2.79, 0.078)
      const roof = [
        [-1.4, 0.916, 1.13],
        [-0.635, 0.804, 1.703],
        [-0.41, 0.797, 1.756],
        [1.528, 0.794, 1.736],
        [1.761, 0.806, 1.69],
        [2.161, 0.915, 1.08],
      ]
      loft(
        g,
        glass,
        roof.map(([z, w, y]) => [
          [-0.984, 1.06, z],
          [-w, y - 0.029, z],
          [0, y, z],
          [w, y - 0.029, z],
          [0.984, 1.06, z],
        ]),
      )
      panel(enamel, 0, 1.733, 0.552, 1.638, 0.102, 2.326, 0.05)
      panel(carbon, 0, 1.794, 0.43, 1.18, 0.026, 1.76, 0.01)
      panel(carbon, 0, 1.707, 1.746, 1.785, 0.092, 0.35, 0.039)
      panel(carbon, 0, 0.491, -2.195, 2.06, 0.276, 0.24, 0.056)
      panel(black, 0, 0.868, -2.24, 1.95, 0.349, 0.13, 0.06)
      panel(carbon, 0, 0.52, 2.216, 2.04, 0.29, 0.18, 0.05)
      panel(alloy, 0, 0.384, 2.223, 1.208, 0.074, 0.193, 0.022)
      panel(glass, 0, 0.878, 2.217, 1.99, 0.323, 0.132, 0.06)
      panel(red, 0, 0.975, 2.294, 1.786, 0.036, 0.02)
      panel(led, 0, 1.119, -2.17, 1.97, 0.041, 0.034)
      panel(black, 0, 0.799, 2.302, 0.53, 0.176, 0.014)
      for (let j = -4; j <= 4; j++)
        panel(alloy, j * 0.062, 0.808, 2.312, 0.035, 0.074, 0.012).rotation.z = -0.4
      for (let j = -7; j <= 7; j++) panel(carbon, j * 0.074, 0.856, -2.305, 0.045, 0.294, 0.022)
      for (const s of [-1, 1]) {
        rail(enamel, 0.048, ...roof.map(([z, w, y]) => [w * s, y, z]))
        rail(
          carbon,
          0.042,
          [0.674 * s, 1.77, -0.446],
          [0.674 * s, 1.853, -0.219],
          [0.674 * s, 1.85, 1.299],
          [0.674 * s, 1.752, 1.55],
        )
        for (let z of [-0.05, 1.054, 1.762])
          rail(
            z > 1.5 ? enamel : carbon,
            z > 1.5 ? 0.094 : 0.049,
            [0.954 * s, 1.068, z],
            [0.81 * s, 1.696, z - 0.139],
          )
        for (let z of [-0.26, 0.856]) panel(black, s * 1.017, 1.003, z, 0.036, 0.04, 0.22, 0.015)
        panel(carbon, s * 1.01, 0.42, 0, 0.127, 0.161, 1.97, 0.052)
        panel(stripe, s * 1.079, 0.448, 0, 0.019, 0.023, 1.85)
        panel(carbon, 1.09 * s, 1.214, -0.92, 0.312, 0.157, 0.23, 0.063)
        for (let z of [-1.43, 1.43]) {
          const arch = Array.from({ length: 17 }, (_, i) => [
            s * 1.014,
            0.419 + 0.527 * Math.sin((i * TAU) / 32),
            z + 0.552 * Math.cos((i * TAU) / 32),
          ])
          rail(carbon, 0.084, ...arch)
          rail(enamel, 0.019, ...arch.map(([x, y, z]) => [x + s * 0.079, y + 0.013, z]))
        }
        if (s === 1) for (let z of [-0.096, 1.19]) panel(carbon, 0, 1.876, z, 1.571, 0.05, 0.075)
        for (let j = 0; j < 3; j++) {
          panel(red, s * (0.69 + j * 0.092), 0.892, 2.289, 0.051, 0.172, 0.049, 0.018)
          panel(led, s * (0.664 + j * 0.097), 0.906, -2.313, 0.062, 0.103, 0.066, 0.016)
        }
        panel(led, s * 0.799, 0.52, -2.321, 0.287, 0.043, 0.022)
        panel(alloy, s * 0.77, 0.331, 2.207, 0.298, 0.095, 0.249, 0.042)
        panel(black, s * 0.77, 0.331, 2.337, 0.267, 0.065, 0.017)
        panel(enamel, s * 0.612, 1.125, -1.71, 0.378, 0.07, 0.887, 0.035)
      }
    } else if (id === 2) {
      ellipse(carbon, 0, 0.567, 0.02, 0.325, 0.358, 0.566)
      ellipse(enamel, 0, 0.919, -0.128, 0.32, 0.287, 0.5, 0.26)
      ellipse(black, 0, 0.824, 0.335, 0.283, 0.107, 0.486, -0.21)
      ellipse(enamel, 0, 0.942, 0.694, 0.235, 0.125, 0.458, -0.29)
      ellipse(glass, 0, 1.025, -0.71, 0.253, 0.327, 0.236, 0.57)
      ellipse(enamel, 0, 0.914, -0.839, 0.286, 0.196, 0.322, 0.37)
      ellipse(led, 0, 0.928, -1.139, 0.214, 0.038, 0.055)
      panel(red, 0, 1.057, 1.1, 0.31, 0.047, 0.082, 0.017)
      panel(carbon, 0, 0.76, 1.092, 0.297, 0.152, 0.039)
      for (const s of [-1, 1]) {
        rail(alloy, 0.046, [0.143 * s, 0.35, -0.933], [0.19 * s, 1.077, -0.566])
        rail(carbon, 0.073, [0.154 * s, 0.349, 0.927], [0.222 * s, 0.417, 0.022])
        rail(enamel, 0.049, [0.256 * s, 0.41, 0.091], [0.255 * s, 0.851, 0.662])
        rail(enamel, 0.055, [0.245 * s, 0.399, 0.09], [0.242 * s, 0.981, -0.55])
        rail(alloy, 0.028, [0.255 * s, 0.281, 0.16], [0.267 * s, 0.411, 0.583], [0.24 * s, 0.611, 0.829])
        rail(black, 0.084, [0.245 * s, 0.511, 0.686], [0.219 * s, 0.688, 0.951])
        rail(carbon, 0.035, [0, 1.11, -0.635], [0.411 * s, 1.074, -0.432])
        ellipse(glass, s * 0.437, 1.173, -0.503, 0.109, 0.057, 0.045)
        ellipse(enamel, s * 0.22, 0.636, -0.318, 0.112, 0.319, 0.32, 0.34)
        for (let i = 0; i < 4; i++)
          panel(carbon, s * 0.31, 0.657 + i * 0.064, -0.357, 0.053, 0.032, 0.22, 0.014).rotation.x = 0.21
        const start = g.children.length
        // Seated rider with arms reaching the bars and boots on pegs.
        ellipse(black, 0.202 * s, 0.782, 0.118, 0.14, 0.13, 0.338, 0.28)
        ellipse(carbon, 0.239 * s, 0.599, 0.068, 0.129, 0.289, 0.118, 0.55)
        ellipse(black, 0.25 * s, 0.389, 0.133, 0.118, 0.098, 0.221)
        seated(g, g, start)
        rail(suit, 0.101, [0.21 * s, 1.345, -0.089], [0.32 * s, 1.15, 0.015])
        rail(black, 0.082, [0.32 * s, 1.15, 0.015], [0.365 * s, 1.09, -0.443])
      }
      const start = g.children.length
      ellipse(black, 0, 1.156, 0.124, 0.264, 0.42, 0.19, -0.67)
      ellipse(suit, 0, 1.293, 0.067, 0.279, 0.277, 0.184, -0.69)
      ellipse(carbon, 0, 1.319, 0.209, 0.18, 0.211, 0.067, -0.69)
      ellipse(black, 0, 1.57, -0.229, 0.204, 0.221, 0.219, -0.25)
      ellipse(glass, 0, 1.582, -0.309, 0.21, 0.117, 0.193)
      ellipse(suit, 0, 1.682, -0.224, 0.2, 0.137, 0.213)
      rail(red, 0.02, [-0.095, 1.347, 0.281], [0.095, 1.347, 0.281])
      seated(g, g, start)
      bake(rider)
    } else {
      // Extended diffuser, split wing, roof scoop, aero wheel blades and dorsal fin.
      panel(black, 0, 1.232, 2.052, 2.286, 0.062, 0.338, 0.029).rotation.x = 0.123
      panel(red, 0, 1.235, 2.226, 2.171, 0.024, 0.026)
      panel(carbon, 0, 1.326, 0.344, 0.365, 0.107, 0.55, 0.048)
      panel(black, 0, 1.327, 0.075, 0.292, 0.065, 0.04, 0.017)
      loft(g, carbon, [
        [
          [-0.036, 1.283, 0.5],
          [0.036, 1.283, 0.5],
        ],
        [
          [-0.033, 1.248, 2.05],
          [0.033, 1.248, 2.05],
        ],
      ])
      for (let s of [-1, 1]) {
        loft(g, enamel, [
          [
            [0, 1.323, 0.46],
            [0, 1.117, 1.02],
          ],
          [
            [s * 0.031, 1.255, 2.07],
            [s * 0.022, 0.786, 2.1],
          ],
        ])
        rail(carbon, 0.041, [s * 0.499, 0.819, 1.632], [s * 0.586, 1.228, 2.074])
        panel(enamel, s * 1.118, 1.231, 2.04, 0.064, 0.268, 0.494, 0.027).rotation.x = 0.19
        panel(stripe, s * 1.154, 1.236, 2.037, 0.012, 0.034, 0.441).rotation.x = 0.19
        rail(
          carbon,
          0.089,
          [s * 1.06, 0.195, -1.022],
          [s * 1.093, 0.157, 0.487],
          [s * 1.066, 0.379, 0.868],
        )
        for (let j = 0; j < 4; j++) {
          panel(black, s * 1.062, 0.36 + j * 0.099, 0.662, 0.079, 0.041, 0.509, 0.013).rotation.x =
            -0.236
          panel(carbon, s * (0.25 + j * 0.096), 0.146, 2.241, 0.038, 0.227, 0.439).rotation.x = -0.31
          panel(black, s * 0.907, 0.87, -1.661 + 0.107 * j, 0.241, 0.036, 0.043, 0.015)
        }
        rail(stripe, 0.013, [s * 1.128, 0.171, -0.748], [s * 1.145, 0.162, 0.493])
      }
    }
    bake(g)
    body.add(g)
    return g
  }
  let active = -1
  function choose(id, color) {
    suit.color.set(color)
    if (active === id) return
    active = id
    const suv = id === 1,
      bike = id === 2,
      hyper = id === 3
    if (!shells[id]) shells[id] = create(id)
    shells.forEach((g, i) => {
      g.visible = i === id || (hyper && i === 0)
    })
    base.scale.set(1, hyper ? 0.95 : 1, 1)
    front.position.set(0, suv ? 0.32 : bike ? 0.3 : 0, bike ? 1.1 : 0)
    rear.position.set(0, suv ? 0.245 : bike ? 0.35 : 0, bike ? -1.23 : 0)
    front.scale.x = rear.scale.x = bike ? 0.14 : 1
    for (let { pivot, z, side } of wheels) {
      pivot.visible = !bike || side > 0
      const scale = bike ? 0.918 : suv ? 1.157 : 1
      pivot.scale.set(bike ? 0.64 : scale, scale, scale)
      pivot.position.set(
        bike ? 0 : side * (suv ? 0.938 : z > 0 ? 0.926 : 0.891),
        0.381 * scale,
        bike ? Math.sign(z) * 0.933 : z,
      )
    }
  }
  const doors = [-1, 1].map((side) => {
    const g = new T.Group()
    box(g, enamel, 0, 0, 0.69, 0.081, 0.512, 1.4, 0.031)
    box(g, glass, 0, 0.422, 0.69, 0.037, 0.38, 1.35, 0.016)
    box(g, carbon, -0.035 * side, 0, 0.69, 0.071, 0.396, 1.27, 0.03)
    box(g, alloy, 0.047 * side, 0.139, 1.179, 0.022, 0.035, 0.22)
    box(g, red, 0, -0.155, 1.396, 0.061, 0.061, 0.019)
    bake(g)
    body.add(g)
    return g
  })
  const wear = panelWear(shells)
  choose.animate = (p) => {
    wear(p)
    rider.visible = !p.parked && !(p.doorTime > 0.42)
    for (let i = 0; i < 2; i++) {
      const g = doors[i],
        side = i === 0 ? -1 : 1
      g.visible = p.doorTime > 0 && p.door === side && p.model !== 2
      if (g.visible) {
        g.position.set(side * 0.991, p.model === 1 ? 0.839 : 0.486, -0.796)
        g.scale.y = p.model === 1 ? 1.36 : 1
        const open = Math.sin(Math.PI * p.doorTime)
        g.rotation.set(p.model === 1 ? 0 : -open * 0.81, side * open * (p.model === 1 ? 1.03 : 0.58), 0)
      }
    }
  }
  return choose
}
