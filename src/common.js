import * as T from 'three'
export const V = T.Vector3,
  TAU = Math.PI * 2,
  SIZE = 104,
  LIMIT = 416,
  ROAD = 13
export const clamp = (v, min, max) => Math.max(min, Math.min(max, v))
export const damp = (a, b, s, dt) => a + (b - a) * (1 - Math.exp(-s * dt))
export const grid = (x) => Math.round(x / SIZE) * SIZE
export const tint = (hex, power = 1) => new T.Color(hex).multiplyScalar(power)
export const rnd = (seed) => () => {
  seed = (1664525 * seed + 1013904223) >>> 0
  return seed / 4294967296
}
export function bitmap(w, h, draw, srgb = true) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const tex = new T.CanvasTexture(c)
  if (srgb) tex.colorSpace = T.SRGBColorSpace
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.anisotropy = 4
  return tex
}
export function planeMap(tex) {
  return new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide, vertexColors: true })
}
// Write indexed quads directly. All static street props in a sector share a handful of draws.
export class Batch {
  constructor() {
    this.pos = []
    this.uv = []
    this.col = []
    this.idx = []
  }
  face(a, b, c, d, color, uv = [0, 0, 1, 1]) {
    const i = this.pos.length / 3
    const [u, v, s, t] = uv,
      col = color.isColor ? color : tint(color)
    this.pos.push(...a, ...b, ...c, ...d)
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3)
    for (let j = 0; j < 4; j++) this.col.push(col.r, col.g, col.b)
    this.uv.push(u, v, s, v, s, t, u, t)
  }
  box(x, y, z, w, h, d, color) {
    let a = x - w / 2,
      b = x + w / 2,
      c = y - h / 2,
      e = y + h / 2,
      f = z - d / 2,
      g = z + d / 2
    const col = color.isColor ? color : tint(color)
    const side = col.clone().multiplyScalar(0.68)
    this.face([a, c, g], [b, c, g], [b, e, g], [a, e, g], col)
    this.face([b, c, f], [a, c, f], [a, e, f], [b, e, f], col)
    this.face([b, c, g], [b, c, f], [b, e, f], [b, e, g], side)
    this.face([a, c, f], [a, c, g], [a, e, g], [a, e, f], side)
    this.face([a, e, g], [b, e, g], [b, e, f], [a, e, f], col)
    this.face([a, c, f], [b, c, f], [b, c, g], [a, c, g], side)
  }
  panel(x, y, z, w, h, yaw, col, uv) {
    const dx = (Math.cos(yaw) * w) / 2,
      dz = (-Math.sin(yaw) * w) / 2
    this.face(
      [x - dx, y - h / 2, z - dz],
      [x + dx, y - h / 2, z + dz],
      [x + dx, y + h / 2, z + dz],
      [x - dx, y + h / 2, z - dz],
      col,
      uv,
    )
  }
  build(parent, material) {
    if (!this.idx.length) return
    const geo = new T.BufferGeometry()
    for (let [name, a, n] of [
      ['position', this.pos, 3],
      ['color', this.col, 3],
      ['uv', this.uv, 2],
    ])
      geo.setAttribute(name, new T.Float32BufferAttribute(a, n))
    geo.setIndex(this.idx)
    const m = new T.Mesh(geo, material)
    parent.add(m)
    return m
  }
}
export function halos(points, parent) {
  const geo = new T.BufferGeometry()
  const list = points.flatMap((p) => p.slice(0, 3))
  geo.setAttribute('position', new T.Float32BufferAttribute(list, 3))
  geo.setAttribute(
    'aTint',
    new T.Float32BufferAttribute(
      points.flatMap((p) => p[3].toArray()),
      3,
    ),
  )
  geo.setAttribute(
    'radius',
    new T.Float32BufferAttribute(
      points.map((p) => p[4]),
      1,
    ),
  )
  const mat = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    uniforms: { height: { value: 750 } },
    vertexShader: `attribute vec3 aTint;attribute float radius;varying vec3 v;uniform float height;
 void main(){vec4 p=modelViewMatrix*vec4(position,1.);v=aTint*exp(p.z*.005);
 gl_Position=projectionMatrix*p;gl_PointSize=clamp(height*projectionMatrix[1][1]*radius/(-p.z),1.,440.);}`,
    fragmentShader: `varying vec3 v;void main(){vec2 p=gl_PointCoord-.5;float d=length(p)*2.;float a=pow(max(0.,1.-d),4.);gl_FragColor=vec4(v,a);}`,
  })
  const m = new T.Points(geo, mat)
  m.onBeforeRender = (r) => (mat.uniforms.height.value = r.getRenderTarget()?.height || innerHeight)
  parent.add(m)
  return m
}
