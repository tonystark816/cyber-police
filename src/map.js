import { stops } from './stops.js'
import { serviceBay, outer, districts, streetPath } from './network.js'
import { LIMIT, SIZE } from './common.js'
import { nearestStreet } from './physics.js'
import { navRoute, stashes } from './missions.js'
import { profile } from './storage.js'
export function pickPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect()
  return nearestStreet(
    2370 * ((event.clientX - rect.left) / rect.width - 0.5),
    1185 * ((event.clientY - rect.top) / rect.height - 0.5),
  )
}
// The course legs never change within a run. Only the first leg follows the car.
const routeMemo = new WeakMap()
function remainingLegs(run) {
  const cached = routeMemo.get(run)
  if (cached?.gate === run.gate && cached.mission === run.mission) return cached.path
  const points = run.mission.points,
    path = []
  for (let i = run.gate + 1; i < points.length; i++) {
    const [x, z] = points[i - 1]
    if (Math.abs(x) > 420 || Math.abs(points[i][0]) > 420) path.push(...streetPath({ x, z }, points[i]))
    else path.push(points[i])
  }
  routeMemo.set(run, { mission: run.mission, gate: run.gate, path })
  return path
}
export function drawMap(canvas, p, run, wp, car, full = false) {
  const g = canvas.getContext('2d'),
    w = canvas.width,
    h = canvas.height
  const scale = full ? w / 2370 : w / 302
  const px = (1 / scale) * (full ? 1.45 : 1.88)
  g.fillStyle = '#0a101ef2'
  g.fillRect(0, 0, w, h)
  g.save()
  g.translate(w / 2, h / 2)
  g.scale(scale, scale)
  if (!full) {
    g.rotate(p.yaw)
    g.translate(-p.pos.x, -p.pos.z)
  }
  const path = (pts, color, width) => {
    g.strokeStyle = color
    g.lineCap = 'round'
    g.lineJoin = 'round'
    g.lineWidth = width
    g.beginPath()
    pts.forEach(([x, z], i) => (i === 0 ? g.moveTo(x, z) : g.lineTo(x, z)))
    g.stroke()
  }
  function dot(x, z, r, color, outline = '#081120') {
    if (!full && (Math.abs(x - p.pos.x) > 220 + r || Math.abs(z - p.pos.z) > 220 + r)) return
    g.fillStyle = color
    g.strokeStyle = outline
    g.lineWidth = px * 1.9
    g.beginPath()
    g.arc(x, z, r, 0, Math.PI * 2)
    g.fill()
    g.stroke()
  }
  for (let x = -LIMIT; x < LIMIT; x += SIZE)
    for (let z = -LIMIT; z < LIMIT; z += SIZE) {
      // A rotated 302 m minimap fits inside a 214 m radius.
      if (!full && (Math.abs(x + 52 - p.pos.x) > 268 || Math.abs(z + 52 - p.pos.z) > 268)) continue
      g.fillStyle = '#192239'
      g.fillRect(x + 13, z + 13, 78, 78)
      g.fillStyle = '#22314b'
      g.fillRect(x + 19, z + 19, 66, 66)
    }
  for (let i = -LIMIT; i <= LIMIT; i += SIZE) {
    path(
      [
        [i, -426],
        [i, 426],
      ],
      '#465573',
      18,
    )
    path(
      [
        [-426, i],
        [426, i],
      ],
      '#465573',
      18,
    )
  }
  for (let lane of outer) {
    path(lane, '#20334b', 26)
    path(lane, '#6e829a', 17)
  }
  if (full) {
    g.font = 'bold 32px "Chakra Petch",sans-serif'
    g.textAlign = 'center'
    g.lineWidth = 8
    g.strokeStyle = '#060f20'
    for (const [name, x, z] of districts) {
      const px = x > 940 ? 932 : x === 208 ? 266 : x
      g.strokeText(name.toUpperCase(), px, z + (x === 208 ? 60 : -41))
      g.fillStyle = '#c4d2e9'
      g.fillText(name.toUpperCase(), px, z + (x === 208 ? 60 : -41))
    }
    g.textAlign = 'left'
    g.fillStyle = '#e2ff4d'
    g.fillText('N ↑', -1120, -508)
  }
  if (!run) {
    dot(...serviceBay, 6 * px, '#75ffb6')
    if (full) {
      g.textAlign = 'right'
      g.fillStyle = '#75ffb6'
      g.font = 'bold 25px "Chakra Petch",sans-serif'
      g.strokeText('SORA SERVICE', 1140, 119)
      g.fillText('SORA SERVICE', 1140, 119)
    }
  }
  if (car.patrol?.level) {
    const h = car.patrol.heli
    if (h) {
      if (car.patrol.air)
        path(
          [
            [h.x, h.z],
            [h.aimX, h.aimZ],
          ],
          '#a8e4ff',
          1.5 * px,
        )
      dot(h.x, h.z, 6 * px, car.patrol.air ? '#c3eeff' : '#8092ae')
    }
    for (const unit of car.patrol.units) if (unit.active) dot(unit.x, unit.z, 5.3 * px, '#ff3748')
    for (const b of car.patrol.blocks) if (b.active) dot(b.x, b.z, 5.6 * px, '#ff9855')
  }
  const points = run ? run.mission.points.slice(run.gate) : null
  if (run?.mission.alternate && !run.branch) {
    path(run.mission.alternate, '#63ffcf', 4.5 * px)
    if (run.gate === 1) path([[p.pos.x, p.pos.z], run.mission.points[0]], '#63ffcf', 4.5 * px)
  }
  if (points?.length || wp) {
    const route = navRoute(p.pos, points?.[0] || wp)
    const list = [[p.pos.x, p.pos.z], ...route]
    if (points) list.push(...remainingLegs(run))
    path(list, '#171d25', 8 * px)
    path(list, '#dcff30', 4.5 * px)
    if (points) for (let [x, z] of points) dot(x, z, 4.8 * px, '#f8ffb3')
    dot(...(points?.[0] || wp), 7.2 * px, '#dfff16')
  }
  if (!run) for (let [x, z] of stops) dot(x, z, 3.55 * px, '#bf83ff')
  if (!run)
    stashes.forEach(([x, z], n) => {
      if (!profile.found.includes(n)) dot(x, z, 3.8 * px, '#23efef')
    })
  if (run?.field) for (const v of run.field) if (!v.finished) dot(v.pos.x, v.pos.z, 4.2 * px, '#ff647d')
  if (p.walk) dot(car.pos.x, car.pos.z, 6 * px, '#ffad24')
  g.translate(p.pos.x, p.pos.z)
  g.rotate(-p.yaw)
  g.scale(px, px)
  g.fillStyle = '#fff'
  g.lineWidth = 2
  g.strokeStyle = '#090e1e'
  g.beginPath()
  g.moveTo(0, -12)
  g.lineTo(9, 10)
  g.lineTo(0, 6)
  g.lineTo(-9, 10)
  g.closePath()
  g.stroke()
  g.fill()
  g.restore()
  if (full) return
  g.save()
  g.translate(w / 2, h / 2)
  g.rotate(p.yaw)
  g.translate(0, -h * 0.4)
  g.rotate(-p.yaw)
  g.font = 'bold 22px Arial'
  g.textAlign = 'center'
  g.fillStyle = 'white'
  g.fillText('N', 0, 8)
  g.restore()
}
