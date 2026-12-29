import { CatmullRomCurve3 } from 'three'
import { V, clamp, grid, SIZE } from './common.js'

// x,z for the road network. Elevation is sampled along the same cross-sections used by the mesh.
const graph = new Map(),
  edges = []
function node(x, z) {
  const id = x + ',' + z
  if (!graph.has(id)) graph.set(id, { x, z, links: [] })
  return graph.get(id)
}
function segment(x, z, X, Z, h = 0, H = 0) {
  const a = node(x, z),
    b = node(X, Z),
    length = Math.hypot(X - x, Z - z)
  a.links.push([b, length])
  b.links.push([a, length])
  edges.push({ a, b, length, h, H, dx: (X - x) / length, dz: (Z - z) / length })
}
for (let i = -416; i <= 416; i += SIZE)
  for (let j = -416; j < 416; j += SIZE) {
    segment(i, j, i, j + SIZE)
    segment(j, i, j + SIZE, i)
  }
export const bridges = [-312, 0, 312]
export const outer = []
for (let z of bridges) {
  for (const [x, X] of [
    [416, 728],
    [728, 1040],
  ]) {
    outer.push([
      [x, z],
      [X, z],
    ])
    segment(x, z, X, z)
  }
}
for (let x of [728, 1040])
  for (let z of [-312, 0]) {
    outer.push([
      [x, z],
      [x, z + 312],
    ])
    if (x === 1040 && z === 0) {
      segment(x, 0, x, 156)
      segment(x, 156, x, 312)
    } else segment(x, z, x, z + 312)
  }
export const serviceBay = [1115, 156]
outer.push([[1040, 156], serviceBay])
segment(1040, 156, ...serviceBay)
const firstRidge = edges.length
const curve = new CatmullRomCurve3(
  [
    [-416, 0, -312],
    [-473, 0, -312],
    [-578, 8, -338],
    [-672, 21, -259],
    [-805, 34, -275],
    [-942, 41, -358],
    [-1054, 49, -297],
    [-1005, 59, -155],
    [-875, 66, -41],
    [-904, 64, 63],
    [-1048, 54, 147],
    [-1030, 41, 277],
    [-872, 32, 316],
    [-762, 21, 226],
    [-651, 13, 241],
    [-570, 4, 316],
    [-476, 0, 312],
    [-416, 0, 312],
  ].map((a) => new V(...a)),
  false,
  'catmullrom',
  0.43,
)
export const ridge = curve.getSpacedPoints(202).map((v, i) => ({
  x: v.x,
  z: v.z,
  h: Math.max(0, v.y),
  along: (i * curve.getLength()) / 202,
}))
for (let i = 0; i < ridge.length; i++) {
  const a = ridge[Math.max(0, i - 1)],
    b = ridge[Math.min(i + 1, ridge.length - 1)]
  const d = Math.hypot(b.x - a.x, b.z - a.z)
  Object.assign(ridge[i], { nx: (a.z - b.z) / d, nz: (b.x - a.x) / d })
  if (i) {
    const p = ridge[i]
    segment(a.x, a.z, p.x, p.z, a.h, p.h)
  }
}
outer.push(ridge.map((p) => [p.x, p.z]))
export const districts = [
  ['Downtown', 0, 0],
  ['Meridian Finance', 0, -312],
  ['Arcade Mile', 208, 0],
  ['Garden Ward', -312, 104],
  ['Azure Bay', 572, 0],
  ['Port Sora', 728, -208],
  ['Kabul International', 1040, 0],
  ['Underground', 884, 312],
  ['Summit Pass', -885, -36],
  ['Hikari Villas', -855, 313],
]
export function district(x, z) {
  if (x < -429) return z > 190 ? 9 : 8
  if (x > 429) return x < 713 ? 4 : z > 286 ? 7 : x > 884 || z > 0 ? 6 : 5
  return x < -196 ? 3 : z < -174 ? 1 : x > 156 ? 2 : 0
}
export function tunnel(x, z) {
  return (
    (x >= 1080 && x < 1138 && Math.abs(z - 156) < 12.6) || (z > 298 && z < 326 && x > 782 && x < 992)
  )
}
export function pierHeight(x, z) {
  if (Math.abs(z) < 15 && x > 845 && x < 925) return 1.95 * (1 + Math.cos(((x - 885) * Math.PI) / 40))
  return z < 290 || x < 746 || x > 1022 ? 0 : -10 * Math.sin((Math.PI * (x - 746)) / 276) ** 2
}
// A sample less than 24 m from the pass cannot have a closer segment
// outside this cell's expanded bounds. Off-road samples use the full search.
const ridgeCells = new Map()
const cellKey = (i, j) => i * 1024 + j
for (let n = firstRidge; n < edges.length; n++) {
  const e = edges[n]
  for (
    let i = Math.floor((Math.min(e.a.x, e.b.x) - 24) / 32);
    i <= Math.floor((Math.max(e.a.x, e.b.x) + 24) / 32);
    i++
  )
    for (
      let j = Math.floor((Math.min(e.a.z, e.b.z) - 24) / 32);
      j <= Math.floor((Math.max(e.a.z, e.b.z) + 24) / 32);
      j++
    ) {
      const key = cellKey(i, j)
      if (!ridgeCells.has(key)) ridgeCells.set(key, [])
      ridgeCells.get(key).push(e)
    }
}
function closest(x, z, western = false, fallback = false) {
  const local =
    western && !fallback ? ridgeCells.get(cellKey(Math.floor(x / 32), Math.floor(z / 32))) : null
  const candidates = local || edges
  let best = Infinity,
    edge,
    at
  for (let i = western && !local ? firstRidge : 0; i < candidates.length; i++) {
    const e = candidates[i],
      dx = x - e.a.x,
      dz = z - e.a.z
    const t = clamp(dx * e.dx + dz * e.dz, 0, e.length)
    const ds = (dx - e.dx * t) ** 2 + (dz - e.dz * t) ** 2
    if (ds < best) {
      edge = e
      at = t
      best = ds
    }
  }
  if (local && best >= 24 * 24) return closest(x, z, true, true)
  return {
    x: edge.a.x + at * edge.dx,
    z: edge.a.z + at * edge.dz,
    edge,
    at,
    distance: Math.sqrt(best),
    height: edge.h + ((edge.H - edge.h) * at) / edge.length,
  }
}
export function ground(x, z) {
  if (x < -429) return closest(x, z, true).height
  return x > 429 ? pierHeight(x, z) : 0
}
export function access(x, z, foot = false) {
  if (Math.abs(x) <= 429)
    return (
      Math.abs(z) < 429 &&
      (Math.abs(x - grid(x)) < (foot ? 16.1 : 14.6) || Math.abs(z - grid(z)) < (foot ? 16.1 : 14.6))
    )
  if (x < -429) return closest(x, z, true).distance < (foot ? 11.5 : 14.6)
  return (
    (x >= 1040 && x < 1136 && Math.abs(z - 156) < 12) ||
    (x < 1052 &&
      Math.abs(z) < 324 &&
      (bridges.some((q) => Math.abs(z - q) < 12) || [728, 1040].some((q) => Math.abs(x - q) < 12)))
  )
}
export function projectRoad(x, z) {
  const point = closest(x, z)
  return [point.x, point.z]
}
export function recoverAt(p) {
  const c = closest(p.pos.x, p.pos.z),
    e = c.edge,
    sign = -Math.sin(p.yaw) * e.dx - Math.cos(p.yaw) * e.dz > 0 ? 1 : -1
  let yaw = Math.atan2(-e.dx * sign, -e.dz * sign)
  if (c.x >= 1115) yaw = Math.PI / 2
  else if (c.x >= 1038 && c.x <= 1040 && c.z !== 156 && Math.abs(Math.sin(yaw)) > 0.5)
    yaw = c.z > 1 ? 0 : Math.PI
  return [c.x, c.z, yaw]
}
const routeCache = new Map()
function pathsTo(target) {
  if (routeCache.has(target)) return routeCache.get(target)
  const distance = new Map([[target, 0]]),
    prev = new Map(),
    open = new Set([target])
  while (open.size) {
    let best,
      priority = Infinity
    for (const a of open) {
      const d = distance.get(a)
      if (d < priority) {
        best = a
        priority = d
      }
    }
    open.delete(best)
    for (const [other, len] of best.links) {
      const d = priority + len
      if (d < (distance.get(other) ?? Infinity)) {
        prev.set(other, best)
        distance.set(other, d)
        open.add(other)
      }
    }
  }
  if (routeCache.size > 28) routeCache.clear()
  const table = { distance, prev }
  routeCache.set(target, table)
  return table
}
export function streetPath(pos, target, skip = 8) {
  const p = closest(pos.x, pos.z),
    q = closest(...target)
  if (p.edge === q.edge) return [target]
  let plan,
    cost = Infinity
  for (const b of [q.edge.a, q.edge.b]) {
    const next = pathsTo(b)
    for (const a of [p.edge.a, p.edge.b]) {
      const d =
        next.distance.get(a) + Math.hypot(a.x - p.x, a.z - p.z) + Math.hypot(b.x - q.x, b.z - q.z)
      if (d < cost) {
        cost = d
        plan = { a, b, next }
      }
    }
  }
  const path = []
  let n = plan.a
  while (n) {
    path.push([n.x, n.z])
    if (n === plan.b) break
    n = plan.next.prev.get(n)
  }
  path.push(target)
  const result = []
  for (const pt of path) {
    if (pt !== target && Math.hypot(pos.x - pt[0], pos.z - pt[1]) < skip) continue
    const last = result.at(-1),
      a = result.at(-2) || [pos.x, pos.z]
    if (
      last &&
      Math.abs((last[0] - a[0]) * (pt[1] - last[1]) - (last[1] - a[1]) * (pt[0] - last[0])) < 0.01
    )
      result.pop()
    result.push(pt)
  }
  return result
}
export const sidePoint = (a, s, y = 0) => [a.x + s * a.nx, a.h + y, a.z + s * a.nz]
// Rail intervals are shared between the physical and visual boundaries.
export function barriers(add) {
  for (let i = 0; i < ridge.length - 1; i++) {
    const a = ridge[i],
      b = ridge[i + 1]
    if (a.x > -425 || b.x > -425) continue
    for (const side of [-12.3, 12.3]) add(sidePoint(a, side), sidePoint(b, side), true)
  }
  for (const z of bridges) {
    for (const side of [-12.5, 12.5]) {
      const y = z + side
      add([428, 0, y], [716, 0, y])
      if ((z === -312 && side < 0) || (z === 312 && side > 0)) add([716, 0, y], [1053, 0, y])
      else add([740, 0, y], [1028, 0, y])
    }
  }
  for (let z of [-312, 0]) for (let x of [715.5, 740.5, 1027.5]) add([x, 0, z + 12], [x, 0, z + 300])
  add([1052.5, 0, -325], [1052.5, 0, 143.5])
  add([1052.5, 0, 168.5], [1052.5, 0, 325])
  for (const z of [143.5, 168.5]) add([1052.5, 0, z], [1137, 0, z])
  add([1137, 0, 143.5], [1137, 0, 168.5])
}
export function cityGate(x, z) {
  return bridges.some((q) => Math.abs(z - q) <= 12 && (x > 0 || q !== 0))
}
