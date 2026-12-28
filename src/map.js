import { LIMIT, SIZE } from './common.js'
import { nearestStreet } from './physics.js'
import { navRoute, stashes } from './missions.js'
import { profile } from './storage.js'
export function pickPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect()
  return nearestStreet(
    936 * ((event.clientX - rect.left) / rect.width - 0.5),
    936 * ((event.clientY - rect.top) / rect.height - 0.5),
  )
}
export function drawMap(canvas, p, run, wp, car, full = false) {
  const g = canvas.getContext('2d'),
    w = canvas.width,
    h = canvas.height
  const scale = full ? w / 936 : w / 302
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
  const points = run ? run.mission.points.slice(run.gate) : null
  if (points?.length || wp) {
    const route = navRoute(p.pos, points?.[0] || wp)
    const list = points ? [...route, ...points.slice(1)] : route
    path(list, '#171d25', 8 * px)
    path(list, '#dcff30', 4.5 * px)
    if (points) for (let [x, z] of points) dot(x, z, 4.8 * px, '#f8ffb3')
    dot(...(points?.[0] || wp), 7.2 * px, '#dfff16')
  }
  if (!run)
    stashes.forEach(([x, z], n) => {
      if (!profile.found.includes(n)) dot(x, z, 3.8 * px, '#23efef')
    })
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
