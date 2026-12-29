import { ground } from './network.js'
import * as T from 'three'
import { rnd, V, clamp, tint } from './common.js'
export function wheelEffects(scene, group) {
  const r = rnd(2831),
    num = 420,
    points = new T.BufferGeometry()
  const positions = new Float32Array(num * 3),
    life = new Float32Array(num)
  const velocity = Array.from({ length: num }, () => new V())
  const pos = new T.BufferAttribute(positions, 3),
    strength = new T.BufferAttribute(life, 1)
  points.setAttribute('position', pos)
  points.setAttribute('power', strength)
  const spray = new T.Points(
    points,
    new T.ShaderMaterial({
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      vertexShader: `attribute float power;varying float a;
    void main(){vec4 p=modelViewMatrix*vec4(position,1.);a=max(power,0.);
    gl_Position=projectionMatrix*p;gl_PointSize=clamp(240.*(1.3-a)/max(1.,-p.z),1.,65.);}`,
      fragmentShader: `varying float a;void main(){
    float k=max(0.,1.-length(gl_PointCoord-.5)*2.);
    gl_FragColor=vec4(mix(vec3(.24,.38,.61),vec3(.82,.16,.21),a*a),k*k*a*.13);}`,
    }),
  )
  scene.add(spray)
  spray.frustumCulled = false
  const jets = []
  for (let side of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      const jet = new T.Mesh(
        new T.ConeGeometry(0.072, 1, 12, 1, true),
        new T.MeshBasicMaterial({
          color: tint(0x32dfff, 3),
          transparent: true,
          opacity: 0.76,
          blending: T.AdditiveBlending,
          side: T.DoubleSide,
        }),
      )
      jet.rotation.x = Math.PI / 2
      jet.position.set((0.686 + i * 0.171) * side, 0.242, 2.36)
      group.add(jet)
      jets.push(jet)
    }
  }
  let index = 0,
    limit = 0
  return (p, dt, rain, hide) => {
    const c = Math.cos(p.yaw),
      s = Math.sin(p.yaw)
    for (let jet of jets) {
      jet.visible = !!p.boosting && !hide
      if (jet.visible) {
        const j = jets.indexOf(jet),
          side = j < 2 ? -1 : 1
        jet.visible = p.model !== 2 || j % 2 === 0
        jet.position.x = side * (p.model === 2 ? 0.219 : p.model === 1 ? 0.77 : 0.686 + (j % 2) * 0.171)
        jet.position.y = p.model === 2 ? 0.688 : p.model === 1 ? 0.33 : 0.242
        jet.scale.y = 0.47 + r() * 0.61
        jet.position.z = (p.model === 2 ? 0.95 : 2.332) + jet.scale.y * 0.5
      }
    }
    if (hide) {
      spray.visible = false
      life.fill(0)
      return
    }
    let visible = false
    for (let i = 0; i < num; i++) {
      if (life[i] <= 0) continue
      const v = velocity[i]
      positions[i * 3] += v.x * dt
      positions[i * 3 + 1] += v.y * dt
      positions[i * 3 + 2] += v.z * dt
      life[i] = Math.max(0, life[i] - dt * 2.26)
      visible = true
    }
    if (!p.air && !p.tumble)
      limit +=
        dt * clamp((p.speed - 7) / 28, 0, 1) * (0.19 + rain + Math.min(1, Math.abs(p.slip) * 0.18)) * 340
    while (limit >= 1) {
      limit--
      index = (index + 1) % num
      let x = (r() > 0.5 ? -1 : 1) * (0.88 + r() * 0.16)
      if (p.model === 2) x *= 0.1
      const z = (p.model === 2 ? 0.94 : 1.67) + r() * 0.15
      pos.setXYZ(index, p.pos.x + x * c + z * s, 0.11 + p.pos.y, p.pos.z + z * c - x * s)
      life[index] = 0.77 + r() * 0.22
      velocity[index].set(
        x * c * 2 - s * p.speed * 0.56,
        0.3 + r() * 0.96,
        -s * x * 2 - c * p.speed * 0.56,
      )
    }
    spray.visible = visible
    pos.needsUpdate = strength.needsUpdate = visible
  }
}

// One dynamic line buffer for hot fragments. Each strike emits from the damaged panel.
export function sparks(scene) {
  const max = 112,
    rand = rnd(311),
    geo = new T.BufferGeometry()
  const pos = new T.BufferAttribute(new Float32Array(max * 6), 3).setUsage(T.DynamicDrawUsage)
  const colors = new T.BufferAttribute(new Float32Array(max * 6), 3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position', pos)
  geo.setAttribute('color', colors)
  const streaks = new T.LineSegments(
    geo,
    new T.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  streaks.frustumCulled = false
  streaks.visible = false
  scene.add(streaks)
  const pool = Array.from({ length: max }, () => ({ point: new V(), vel: new V(), life: 0 }))
  let cursor = 0
  function burst(p) {
    const c = Math.cos(p.yaw),
      s = Math.sin(p.yaw)
    const x = p.contact >= 2 ? (p.contact === 2 ? -1 : 1) : p.tumble ? p.tumble.side : 0
    const z = p.contact < 2 ? (p.contact === 0 ? -1 : 1) * 2 : 0
    for (let j = 0; j < 24 + 84 * p.hit; j++) {
      const part = pool[cursor++ % max]
      const u = x * (p.model === 2 ? 0.28 : 0.95) + (rand() - 0.5) * (z ? 1.35 : 0.15)
      const v = z * (p.model === 2 ? 0.52 : 1) + (rand() - 0.5) * (z ? 0.15 : 2.3)
      part.point.set(p.pos.x + c * u + s * v, p.pos.y + 0.22 + 0.5 * rand(), p.pos.z + c * v - s * u)
      part.vel.set(
        (rand() - 0.5) * 13 - s * p.speed * 0.55,
        1 + rand() * 6,
        (rand() - 0.5) * 13 - c * p.speed * 0.55,
      )
      part.life = 0.26 + rand() * 0.56
    }
    streaks.visible = true
  }
  function update(dt, hide) {
    if (!streaks.visible) return
    let count = 0
    for (const part of pool) {
      if (hide) part.life = 0
      if (part.life <= 0) continue
      const { point: a, vel: v } = part
      part.life -= dt
      v.y -= 15 * dt
      a.addScaledVector(v, dt)
      const floor = ground(a.x, a.z) + 0.025
      if (a.y < floor) {
        a.y = floor
        v.y = Math.abs(v.y) * 0.43
        v.x *= 0.68
        v.z *= 0.68
      }
      const k = Math.max(0, part.life) * 6
      pos.setXYZ(count, a.x, a.y, a.z)
      colors.setXYZ(count++, k * 2.2, k * 0.83, k * k * 0.08)
      pos.setXYZ(count, a.x - v.x * 0.027, a.y - v.y * 0.027, a.z - v.z * 0.027)
      colors.setXYZ(count++, k * 0.31, k * 0.047, 0)
    }
    streaks.visible = count > 0
    geo.setDrawRange(0, count)
    pos.needsUpdate = colors.needsUpdate = true
  }
  return { burst, update }
}
