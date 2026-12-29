import { clamp } from './common.js'
import { stops } from './stops.js'

// Parameterize each straight and quarter circle by metres, with separate lanes
// for opposing walkers. Absolute time keeps routes continuous across culling.
export function sidewalk(a, t, observer, out) {
  const r = 3.2 + 0.44 * a.side,
    straight = 66,
    leg = straight + (Math.PI * r) / 2
  const phase = ((a.t * leg) / Math.PI) * 2 + t * a.v * a.side
  const d = ((phase % (leg * 4)) + leg * 4) % (leg * 4)
  const edge = Math.floor(d / leg)
  const along = d - edge * leg
  const theta = Math.max(0, along - straight) / r
  const x = along < straight ? along - 33 : 33 + r * Math.sin(theta)
  const z = -33 - r * Math.cos(theta)
  const cx = edge === 0 ? x : edge === 1 ? -z : edge === 2 ? -x : z
  const cz = edge === 0 ? z : edge === 1 ? x : edge === 2 ? -z : -x
  const angle = (edge * Math.PI) / 2 + theta
  const nx = Math.sin(angle),
    nz = -Math.cos(angle)
  const X = a.x + cx,
    Z = a.z + cz
  let dodge = 0
  for (const [u, v] of stops) {
    if (Math.abs(u - X) > 4 || Math.abs(v - Z) > 4) continue
    const along = Math.abs((u - X) * nz - (v - Z) * nx)
    dodge = Math.max(dodge, clamp(4 - along, 0, 1) * Math.max(0, 1.75 + (u - X) * nx + (v - Z) * nz))
  }
  const panic = clamp(1 - Math.hypot(X - observer.x, Z - observer.z) / 8, 0, 1)
  const shift = dodge - panic * 1.4 * (1 - clamp(dodge * 2, 0, 1))
  out.x = X + nx * shift
  out.z = Z + nz * shift
  out.yaw = Math.PI / 2 - angle + (a.side < 0 ? Math.PI : 0)
  out.stride = Math.sin(t * a.v * 4.68 + a.t)
  return out
}
