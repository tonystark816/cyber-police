import * as T from 'three'
import { ground } from './network.js'

// Fixed ring of skid segments. The GPU fades rubber left by a slide.
export function skids(scene) {
  const capacity = 576,
    verts = new Float32Array(capacity * 18)
  const born = new Float32Array(capacity * 6).fill(-100)
  const geo = new T.BufferGeometry(),
    clock = { value: 0 }
  const pos = new T.BufferAttribute(verts, 3).setUsage(T.DynamicDrawUsage)
  const age = new T.BufferAttribute(born, 1).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position', pos)
  geo.setAttribute('start', age)
  const marks = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: { clock },
      vertexShader: `attribute float start;varying float alpha;uniform float clock;
      void main(){alpha=.54*(1.-smoothstep(13.,24.,clock-start));gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying float alpha;void main(){gl_FragColor=vec4(.009,.012,.02,alpha);}`,
    }),
  )
  marks.layers.set(1)
  marks.frustumCulled = false
  scene.add(marks)
  let cursor = 0,
    prior = null,
    last = -100
  return (p, t, hide) => {
    clock.value = t
    marks.visible = !hide && t - last < 24
    if (
      hide ||
      p.tumble ||
      p.air > 0 ||
      Math.abs(p.speed) < 5 ||
      (!p.braking && Math.abs(p.slip) < 3.4)
    ) {
      prior = null
      return
    }
    const { x, z } = p.pos,
      c = Math.cos(p.yaw),
      s = Math.sin(p.yaw)
    const dist = prior ? Math.hypot(prior.x - x, prior.z - z) : Infinity
    if (dist < 0.28) return
    const bike = p.model === 2
    const strip = (k) => {
      const a = bike ? 0.93 : 1.43,
        X = x + c * k + s * a,
        Z = z - s * k + c * a
      return [X, ground(X, Z) + 0.033, Z]
    }
    const lanes = bike
      ? [[strip(-0.077), strip(0.077)]]
      : [[-0.92], [0.92]].map(([d]) => [strip(d - 0.114), strip(d + 0.114)])
    if (prior && dist < 4 && prior.lanes.length === lanes.length) {
      lanes.forEach(([a, b], i) => {
        const [A, B] = prior.lanes[i]
        verts.set([...A, ...B, ...b, ...b, ...a, ...A], cursor * 18)
        born.fill(t, cursor * 6, cursor * 6 + 6)
        cursor = (cursor + 1) % capacity
      })
      age.needsUpdate = pos.needsUpdate = true
      last = t
    }
    prior = { lanes, x, z }
  }
}
