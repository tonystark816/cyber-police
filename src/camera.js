import { access, ground } from './network.js'
import { V, clamp, damp, grid } from './common.js'
export function rig(camera) {
  let yaw = 0,
    fov = 55,
    orbit = 0,
    pitch = 0,
    hold = 0,
    selected = 0,
    distance = 6.7,
    photoDist = 5.6
  const focus = new V()
  const names = ['Chase', 'Low chase', 'Hood', 'Tracking', 'Cockpit']
  function update(p, t, dt, view, snap = false) {
    const mode = p.tumble ? 0 : selected
    const menu = view === 'menu',
      photo = view === 'photo',
      walk = !!p.walk
    const aspect = innerWidth / innerHeight,
      narrow = aspect < 1.15
    const speed = clamp(Math.abs(p.speed) / 52, 0, 1)
    let d = 6.57 + speed * 1.6,
      camH = 2.76 + speed * 0.5,
      look = 0.87,
      pan = 0.0,
      targetFov = 59 + speed * 12
    const lift = walk ? Math.max(0, p.pos.y - ground(p.pos.x, p.pos.z)) : 0
    let aim = p.yaw
    hold -= dt
    if (hold < 0 && !photo && !walk) {
      orbit = damp(orbit, 0, 5, dt)
      pitch = damp(pitch, 0, 6, dt)
    }
    if (menu) {
      aim = 0.756 + Math.sin(t * 0.143) * 0.119
      d = narrow ? 6.92 / aspect : (6.55 + Math.cos(t * 0.19) * 0.23) * Math.max(1, 1.72 / aspect)
      camH = 1.33 + Math.sin(t * 0.23) * 0.134
      targetFov = narrow ? 44 : 39
      look = narrow ? 0.98 : 1.08
      pan = narrow ? 0 : 0.165
    } else if (photo) {
      aim += orbit + 0.7
      d = photoDist
      camH = 1.3 + pitch * 6
      targetFov = 49
      look = 0.69
    } else if (walk) {
      aim = p.look + orbit
      d = 3.64
      camH = 1.9 + pitch * 3 + lift * 0.72
      look = 1.27 + lift * 0.88
      targetFov = 63
    } else {
      if (mode === 1) {
        d = 5.73
        camH = 1.56
        look = 0.81
        targetFov += 6
      }
      if (mode === 4) {
        d = -0.16
        camH = p.model === 1 ? 1.56 : p.model === 2 ? 1.635 : 1.125
        look = camH - 0.18
        targetFov = 69 + speed * 8
      }
      if (mode === 2) {
        d = p.model === 1 ? -1.16 : -0.52
        camH = p.model === 1 ? 1.58 : p.model === 2 ? 1.48 : 1.27
        look = camH - 0.1
        targetFov += 9
      }
      if (mode === 3) {
        d = 7.4
        camH = 2.05
        aim += 0.82 + Math.sin(t * 0.44) * 0.46
        targetFov = 48
      }
      if (mode !== 2 && mode !== 4) {
        aim += orbit
        camH += pitch * 4
      }
      if (narrow && mode !== 2 && mode !== 4) {
        d += (1.22 / aspect - 1) * 2.45
        camH += 1.26
        targetFov += 6
      }
    }
    const instant = snap || mode === 4 || mode === 2 || menu || photo
    yaw = instant
      ? aim
      : yaw +
        Math.atan2(Math.sin(aim - yaw), Math.cos(aim - yaw)) * (1 - Math.exp(-dt * (walk ? 17 : 8.7)))
    const sx = Math.sin(yaw),
      cz = Math.cos(yaw)
    // Shorten the camera boom before it crosses a shop wall.
    if (!menu && d > 0) {
      for (let q = 0.48; q < d; q += 0.21) {
        const x = p.pos.x + sx * q,
          z = p.pos.z + cz * q
        if ((Math.abs(x) < 430 || x > 1052) && !access(x, z, walk)) {
          d = Math.max(0.25, q - 0.28)
          break
        }
      }
    }
    distance = instant || d < distance ? d : damp(distance, d, 8, dt)
    fov = instant ? targetFov : damp(fov, targetFov, 6, dt)
    camera.fov = fov
    camera.aspect = aspect
    camera.clearViewOffset()
    if (pan || (menu && narrow))
      camera.setViewOffset(
        innerWidth,
        innerHeight,
        -innerWidth * pan,
        narrow ? innerHeight * 0.085 : 0,
        innerWidth,
        innerHeight,
      )
    const shake = menu || photo ? 0 : p.impact * 0.083
    camera.position.set(
      p.pos.x + sx * distance,
      ground(p.pos.x + sx * distance, p.pos.z + cz * distance) +
        Math.max(0.27, camH) +
        Math.sin(t * 99) * shake,
      p.pos.z + cz * distance,
    )
    const ahead = (mode === 4 || mode === 2) && !menu && !walk && !photo ? 5.7 : menu || photo ? 0 : 1.62
    focus.set(
      p.pos.x - sx * ahead,
      ground(p.pos.x - sx * ahead, p.pos.z - cz * ahead) + look,
      p.pos.z - cz * ahead,
    )
    if (mode === 4 && p.ride && !walk && !menu && !photo) {
      camera.position.y += p.ride.heave
      focus.y += p.ride.heave + p.ride.pitch * 2.75
    }
    if (!menu && !walk) {
      const lift = (p.air || 0) - (p.landing || 0)
      camera.position.y += lift
      focus.y += lift
      if (p.air && !photo) {
        const lookY = p.pos.y + look + ahead * Math.sin(p.airPitch)
        focus.y += (lookY - focus.y) * clamp(p.air * 2, 0, 1)
      }
    }
    camera.lookAt(focus)
    if (mode === 4 && p.ride && !walk && !menu && !photo)
      camera.rotateZ(p.ride.bank + p.ride.roll * 0.57 + (p.model === 2 ? (p.lean || 0) * 0.45 : 0))
    camera.rotateZ(Math.sin(t * 64) * shake * 0.22)
    camera.updateProjectionMatrix()
  }
  return {
    update,
    turn: (x, y) => {
      orbit -= x * 0.005
      pitch = clamp(pitch + y * 0.003, -0.16, 1.13)
      hold = 1.6
    },
    zoom: (y) => {
      photoDist = clamp(photoDist + y * 0.009, 3.3, 16)
    },
    cycle: () => names[(selected = (selected + 1) % names.length)],
    get yaw() {
      return yaw
    },
    get mode() {
      return selected
    },
    reset() {
      orbit = pitch = 0
      selected = 0
    },
  }
}
