import { clamp } from './common.js'

// Dent directions use car-local coordinates. Re-evaluate from the undamaged mesh
// on a hit, repair or model change so switching between shared shells is lossless.
export function deform(geometry, rest, dents) {
  const pos = geometry.attributes.position
  const [front, back, left, right] = dents
  for (let n = 0; n < rest.length; n += 3) {
    const x = rest[n],
      y = rest[n + 1],
      z = rest[n + 2]
    const end = clamp((Math.abs(z) - 1.62) * 1.45, 0, 1)
    const middle = clamp(1 - Math.abs(z) / 1.26, 0, 1)
    const fold = (z < 0 ? front : back) * end * end
    const side = (x < 0 ? left : right) * middle * clamp((Math.abs(x) - 0.61) * 2.6, 0, 1)
    const ripple = Math.sin(21 * y + 7 * z) * 0.018 + Math.cos(17 * x + 13 * z) * 0.014
    pos.array[n] = x - Math.sign(x) * side * (0.116 + ripple)
    pos.array[n + 1] = y + (fold + side) * ripple
    pos.array[n + 2] = z - Math.sign(z) * fold * (0.216 + ripple)
  }
  pos.needsUpdate = true
}
export function panelWear(shells) {
  const original = new WeakMap()
  let model = -1,
    prior = null
  const clean = [0, 0, 0, 0]
  return (p) => {
    if (p.model == null || p.model === 2) return
    const dents = p.dents || clean
    if (model === p.model && prior && prior.every((w, i) => w === dents[i])) return
    model = p.model
    prior = dents.slice()
    for (const g of shells) {
      if (!g?.visible) continue
      for (const mesh of g.children) {
        if (!mesh.isMesh) continue
        if (mesh.material.map) {
          mesh.position.z = 2.318 - dents[1] * 0.213
          continue
        }
        const geo = mesh.geometry
        if (!original.has(geo)) {
          if (dents.every((w) => !w)) continue
          original.set(geo, geo.attributes.position.array.slice())
        }
        deform(geo, original.get(geo), dents)
      }
    }
  }
}
