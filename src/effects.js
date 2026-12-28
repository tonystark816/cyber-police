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
        jet.scale.y = 0.47 + r() * 0.61
        jet.position.z = 2.332 + jet.scale.y * 0.5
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
    limit +=
      dt * clamp((p.speed - 7) / 28, 0, 1) * (0.19 + rain + Math.min(1, Math.abs(p.slip) * 0.18)) * 340
    while (limit >= 1) {
      limit--
      index = (index + 1) % num
      let x = (r() > 0.5 ? -1 : 1) * (0.88 + r() * 0.16)
      const z = 1.67 + r() * 0.15
      pos.setXYZ(index, p.pos.x + x * c + z * s, 0.11, p.pos.z + z * c - x * s)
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
