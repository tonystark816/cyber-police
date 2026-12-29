import { ground } from './network.js'

// 1 metre samples match the airport ramp. Keep an extra margin for the hull
// and for the maximum possible displacement in one physics tick.
const radius = 12,
  width = radius * 2 + 1
const triangles = new Uint32Array(6 * (width - 1) ** 2)
let n = 0
for (let j = 0; j < width - 1; j++)
  for (let i = 0; i < width - 1; i++) {
    const k = j * width + i
    triangles.set([k, k + width, k + 1, k + 1, k + width, k + width + 1], n)
    n += 6
  }
export function crashRoad(R, world, body) {
  const flat = world.createCollider(
    R.ColliderDesc.cuboid(1400, 0.25, 600)
      .setTranslation(0, -0.25, 0)
      .setFriction(0.85)
      .setEnabled(false),
  )
  let patch = null,
    base = 0,
    x,
    z
  const vertices = new Float32Array(width * width * 3)
  function clear() {
    if (patch) world.removeCollider(patch, false)
    else flat.setEnabled(false)
    patch = null
    base = 0
  }
  function align(a, initial = false) {
    if (!initial && Math.abs(x - a.x) < 8 && Math.abs(z - a.z) < 8) return
    x = Math.round(a.x)
    z = Math.round(a.z)
    const origin = ground(x, z)
    if (patch) world.removeCollider(patch, false)
    patch = null
    if (x < -415 || (x > 730 && x < 1036 && (Math.abs(z) < 28 || z > 275))) {
      flat.setEnabled(false)
      let k = 0
      for (let j = -radius; j <= radius; j++)
        for (let i = -radius; i <= radius; i++) {
          vertices[k++] = i
          vertices[k++] = ground(x + i, z + j) - origin
          vertices[k++] = j
        }
      patch = world.createCollider(
        R.ColliderDesc.trimesh(vertices, triangles, R.TriMeshFlags.FIX_INTERNAL_EDGES)
          .setTranslation(x, 0, z)
          .setFriction(0.85),
      )
    } else flat.setEnabled(true)
    if (!initial && base !== origin)
      body.setTranslation({ x: a.x, y: a.y + base - origin, z: a.z }, true)
    base = origin
  }
  return { align, clear, offset: (x, z) => ground(x, z) - base }
}
