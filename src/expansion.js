import * as T from 'three'
import { Batch, tint, rnd, halos, bitmap, TAU, V, clamp } from './common.js'
import { bridges, ridge, sidePoint, barriers, pierHeight } from './network.js'
const ice = tint(0x58eaff, 2.55),
  rose = tint(0xff295c, 3.4),
  warm = tint(0xffb069, 2.36)
const frame = 0x47566b,
  steel = 0x222f46
function beam(b, a, c, r, col) {
  const u = new V(...a),
    v = new V(...c),
    axis = v.clone().sub(u).normalize()
  const side = axis
    .clone()
    .cross(Math.abs(axis.y) > 0.91 ? new V(1, 0, 0) : new V(0, 1, 0))
    .normalize()
    .multiplyScalar(r)
  const normal = side.clone().cross(axis)
  const row = (p) =>
    [side, normal, side.clone().negate(), normal.clone().negate()].map((d) => d.clone().add(p).toArray())
  const m = row(u),
    n = row(v)
  for (let i = 0; i < 4; i++) b.face(m[i], n[i], n[(i + 1) % 4], m[(i + 1) % 4], col)
}
function palm(b, x, y, z, r, type = false) {
  const h = 4 + r() * 4
  beam(b, [x, y, z], [x + 0.36, y + h, z], 0.22, 0x614937)
  if (type) {
    const size = 0.64 + r() * 0.83,
      shade = r() > 0.65 ? 0x356254 : 0x235953
    for (let j = 0; j < 4; j++) {
      const R = size * (2.95 - j * 0.49),
        H = h * 0.52 + j * size * 1.62
      const q = (t, d, y) => [x + 0.26 + R * d * Math.cos(t), y + H, z + R * d * Math.sin(t)]
      const v = [x + 0.32, y + H + size * 4.15, z]
      for (let k = 0; k < 11; k++) {
        const a = (k * TAU) / 11 + j,
          c = a + TAU / 11
        const end = q((c + a) * 0.5, 0.89 + r() * 0.39, y - 0.68 * r())
        const l = q(a, 0.54, y + 0.55),
          m = q(c, 0.54, y + 0.55)
        const hue = tint(shade, (0.42 + r() * 0.55) * (1 + 0.14 * j))
        b.face(l, end, m, v, hue)
        b.face(l, q(a, 0.93, y), end, end, hue.clone().multiplyScalar(0.72))
      }
    }
    return
  }
  for (let j = 0; j < 13; j++) {
    const a = j * 2.4,
      d = 2.6 + r() * 2,
      dy = r() * 3
    const point = (t, w) => [
      x + 0.36 + Math.cos(a) * t * d - Math.sin(a) * w,
      y + h + Math.sin(t * 3) * 1.53 - (dy - 0.6) * t,
      z + Math.sin(a) * t * d + Math.cos(a) * w,
    ]
    for (let k = 0; k < 7; k++) {
      const f = k / 7,
        w = 0.09 + 0.38 * Math.sin(f * Math.PI)
      b.face(point(f, 0), point(f + 0.15, 0), point(f + 0.25, w), point(f, w * 0.46), 0x287568)
      b.face(point(f, 0), point(f + 0.15, 0), point(f + 0.25, -w), point(f, -w * 0.46), 0x194e50)
    }
  }
}
function span(parent, z, mat) {
  const b = new Batch(),
    lights = [],
    tone = z === 0 ? ice : z > 0 ? rose : warm
  for (const x of [510, 636]) {
    for (const s of [-1, 1]) {
      const foot = [x, -7, z + s * 14],
        cap = [x, 48, z + s * 3.8]
      beam(b, foot, cap, 2.27, frame)
      beam(b, [x + 1.52, 2, z + s * 12.27], [x + 1.52, 47, z + s * 3.95], 0.21, tone)
      beam(b, [x - 1.52, 2, z + s * 12.27], [x - 1.52, 47, z + s * 3.95], 0.21, tone)
      b.box(x, 48, z + s * 3.8, 2.72, 0.66, 2.7, rose)
      lights.push([x, 48.7, z + s * 3.8, tint(0xff426f, 2.3), 5])
      for (let dir of [-1, 1])
        for (let k = 1; k <= 8; k++) {
          const deck = [x + dir * (k * 7.4), 1.22, z + s * 12.1]
          beam(
            b,
            deck,
            [x, 27 + k * 2.38, z + s * (7.7 - k * 0.44)],
            0.093,
            k % 3 === 0 ? tone : 0xabbdd9,
          )
        }
    }
    b.box(x, 30, z, 3, 1.3, 15, steel)
    b.box(x, 29.42, z, 3.2, 0.2, 15, tone)
  }
  for (let s of [-1, 1])
    for (let i = 0; i < 12; i++) {
      const x = 443 + i * 24,
        off = z + s * 11.94
      b.box(x, 3.19, off, 0.149, 6.54, 0.149, frame)
      beam(b, [x, 6.38, off], [x, 7.3, off - s * 2.22], 0.14, 0xaab2cd)
      b.box(x, 7.21, off - s * 2.23, 0.6, 0.12, 0.94, tint(0xfff1d9, 6))
      lights.push([x, 7.1, off - s * 2.23, tint(0xffdebc, 1.6), 4.6])
    }
  for (let s of [-1, 1]) {
    b.box(574, 1.03, z + s * 12, 287, 0.085, 0.13, tone)
    for (let k = 0; k < 120; k++) b.box(432 + k * 2.38, 0.72, z + s * 12.08, 0.092, 1.45, 0.14, steel)
  }
  b.build(parent, mat)
  halos(lights, parent)
}
function port(parent, mat) {
  const b = new Batch(),
    r = rnd(116)
  for (let j = 0; j < 4; j++) {
    let z = -268 + 66 * j
    for (let x of [766, 794]) {
      b.box(x, 11, z, 2.62, 22, 3.1, 0xf16428)
      b.box(x, 3, z, 5, 6, 8, steel)
      beam(b, [x, 22, z], [x + 15, 38, z], 1.13, 0xff9b52)
      beam(b, [x, 22, z], [x + 15, 38, z], 0.17, warm)
    }
    b.box(761, 24, z, 98, 2, 4, 0xee7131)
    b.box(761, 22.92, z, 98, 0.16, 4.1, warm)
    b.box(760, 20.75, z, 6, 3.8, 4.5, frame)
    b.box(760, 20.74, z, 6.11, 1.68, 4.6, ice)
    for (let s of [-1, 1]) beam(b, [780, 37.6, z], [757 + s * 43, 24.66, z], 0.124, 0xd9ecff)
    beam(b, [749, 22, z], [749, 11, z], 0.083, 0x0e1120)
    b.box(749, 10.5, z, 4, 1.4, 7, steel)
    b.box(781, 38, z, 0.8, 0.52, 2, rose)
  }
  const palette = [0xed5739, 0x0f837f, 0xffac32, 0x397ab2, 0xb6c9cb]
  for (let i = 0; i < 13; i++)
    for (let j = 0; j < 7; j++) {
      const x = 755 + i * 12.4,
        z = -288 + j * 42
      for (let k = 0; k < 1 + r() * 2.8; k++) {
        const t = tint(palette[Math.floor(r() * 5)])
        b.box(x, 1.5 + k * 3.14, z, 11.9, 3.05, 4.64, t)
        for (let l = -5; l <= 5; l++)
          b.box(x + l, 1.54 + k * 3.14, z, 0.105, 2.95, 4.75, t.clone().multiplyScalar(0.58))
      }
    }
  for (let i = 0; i < 6; i++) {
    const x = 923 + i * 16,
      z = -90 - 108 * (i % 2)
    b.box(x, 13, z, 14, 26, 51, 0x4c5b6c)
    b.box(x, 22, z, 14.2, 3.24, 51.1, 0xffb267)
    b.box(x, 26, z, 14.4, 0.38, 51.4, ice)
    b.box(x, 34, z, 2.84, 16, 3.46, 0xbfc2bb)
    b.box(x, 42, z, 3.04, 0.83, 3.72, rose)
  }
  b.build(parent, mat)
}
function aircraft(b, x, y, z) {
  const profile = [
    [-15.9, 0.14, -0.38],
    [-15.51, 0.82, -0.31],
    [-14.52, 1.47, -0.17],
    [-13.1, 1.81, -0.05],
    [-11, 1.96, 0],
    [8, 1.96, 0],
    [11, 1.59, 0.21],
    [14, 1.09, 0.62],
    [16, 0.13, 0.96],
  ]
  const ring = ([d, r, h], a) => [x + r * Math.sin(a), y + h + r * Math.cos(a), z + d]
  for (let i = 1; i < profile.length; i++)
    for (let j = 0; j < 16; j++) {
      const r = profile[i - 1],
        t = profile[i],
        a = (j * TAU) / 16,
        c = ((j + 1) * TAU) / 16
      const glass = i === 3 && (j < 3 || j >= 13)
      b.face(
        ring(r, a),
        ring(r, c),
        ring(t, c),
        ring(t, a),
        glass ? 0x142c47 : tint(i > 6 ? 0x2193ce : 0xe0e4df, 0.73 + 0.27 * Math.cos(a)),
      )
    }
  for (let s of [-1, 1]) {
    const p = [x + s * 1.77, y, z - 4],
      q = [x + s * 17, y + 0.78, z + 4]
    b.face(p, q, [x + s * 17, y + 0.77, z + 6], [x + s * 1.77, y, z + 4], 0xaebbd6)
    b.box(x + s * 17, y + 0.89, z + 5, 0.24, 0.33, 1.78, s === 1 ? rose : ice)
    for (let j = 0; j < 12; j++) {
      const ring = (a, d) => [x + s * 6 + Math.cos(a) * 1.11, y - 1.38 + Math.sin(a) * 1.11, z + d]
      const a = (j * TAU) / 12,
        c = ((j + 1) * TAU) / 12
      b.face(
        ring(a, -2.9),
        ring(c, -2.9),
        ring(c, 2.9),
        ring(a, 2.9),
        tint(0x304465, 0.82 + 0.29 * Math.sin(a)),
      )
      b.face(
        ring(a, -2.9),
        ring(c, -2.9),
        [x + s * 6, y - 1.38, z - 2.9],
        [x + s * 6, y - 1.38, z - 2.9],
        0x0c1829,
      )
    }
    b.box(x + s * 1.07, y - 2.18, z + 3.52, 0.31, 0.82, 0.81, 0x162237)
    b.box(x + s * 6, y - 1.5, z + 3, 1.4, 1.4, 0.23, ice)
    for (let k = -5; k <= 5; k++)
      b.box(x + s * 1.932, y + 0.34, z + k * 1.99, 0.09, 0.29, 0.67, 0xffffd8)
  }
  b.box(x, y + 1.3, z + 11, 13, 0.31, 3.29, 0xb2c2dc)
  b.face(
    [x, y + 1.6, z + 7],
    [x, y + 7.8, z + 13],
    [x, y + 7.8, z + 15],
    [x, y + 1.56, z + 14],
    0x177daf,
  )
}
function serviceHangar(parent, mat) {
  const b = new Batch(),
    mint = tint(0x65ffc6, 2.6)
  b.box(1109, 11.6, 156, 59, 1.2, 26.5, steel)
  b.box(1137.4, 5.5, 156, 0.85, 11, 26, 0x202839)
  for (const side of [-1, 1]) {
    const z = 156 + side * 12.7
    b.box(1109, 5.5, z, 58, 11, 0.6, 0x23324a)
    b.box(1109, 2.6, z - side * 0.34, 58, 0.36, 0.1, warm)
    b.box(1109, 6, z - side * 0.35, 58, 2, 0.1, 0x355372)
    b.box(1109, 6, z - side * 0.43, 58, 0.065, 0.1, ice)
    for (let i = 0; i < 7; i++) {
      const x = 1080 + i * 9
      b.box(x, 5.5, z - side * 0.55, 0.64, 11, 0.86, frame)
      b.box(x, 3.6, z - side, 0.17, 5.7, 0.08, i % 2 ? warm : mint)
      beam(b, [x, 6.8, z - side * 0.8], [x, 11, 156 + side * 6.1], 0.26, steel)
      beam(b, [x - 0.29, 6.8, z - side * 0.81], [x - 0.29, 10.94, 156 + side * 6.1], 0.063, ice)
      b.box(x, 10.65, 156 + side * 3, 0.52, 0.21, 5.7, tint(0xb6ecff, 2.4))
      b.box(x + 4.5, 1.1, z - side * 0.59, 6, 2, 0.51, i % 2 ? 0x374861 : 0x874339)
      for (let j = 0; j < 5; j++)
        b.box(x + 4.5, 0.58 + j * 0.29, z - side * 0.88, 5.8, 0.044, 0.09, steel)
    }
    for (let i = 0; i < 9; i++) {
      b.box(1055 + i * 2.9, 0.4, 156 + side * 12.1, 1.6, 0.18, 0.4, mint)
    }
    b.box(1136.8, 3, 156 + side * 7, 0.25, 6, 0.25, mint)
  }
  for (let j = 0; j < 18; j++) b.box(1136.9, 0.25 + j * 0.33, 156, 0.23, 0.29, 13.6, 0x455372)
  b.build(parent, mat)
  const sign = bitmap(1024, 128, (g, w, h) => {
    g.fillStyle = '#0b1929'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#6affbf'
    g.fillRect(12, 12, 105, 104)
    g.fillStyle = '#0b1929'
    g.fillRect(53, 30, 23, 68)
    g.fillRect(30, 53, 68, 22)
    g.font = '900 87px "Barlow Condensed",sans-serif'
    g.fillStyle = '#edffff'
    g.fillText('SORA   /   SERVICE', 150, 95, 680)
    g.fillStyle = '#6affbf'
    g.fillText('01', 880, 95)
  })
  const panel = new T.MeshBasicMaterial({ map: sign })
  for (const x of [1079.4, 1136.7]) {
    const mesh = new T.Mesh(new T.PlaneGeometry(20, 2.5), panel)
    mesh.rotation.y = -Math.PI / 2
    mesh.position.set(x, x < 1100 ? 10.7 : 8.3, 156)
    parent.add(mesh)
  }
  panel.addEventListener('dispose', () => sign.dispose())
}
function airport(parent, mat) {
  const b = new Batch(),
    lights = []
  for (let s of [-1, 1])
    for (let i = -31; i < 32; i++) {
      if (s === 1 && (i === 15 || i === 16)) continue
      const x = 1040 + 10.97 * s,
        z = i * 10
      b.box(x, 0.18, z, 0.39, 0.34, 0.4, ice)
      lights.push([x, 0.4, z, tint(0x35bcff, 0.86), 2.8])
      if (i % 3 === 0) b.box(x, 0.61, z, 0.37, 1.22, 0.37, warm)
    }
  for (let k = 0; k < 5; k++) {
    const x = 844 + k * 34
    b.box(x, 6, 158, 31, 12, 232, 0x49677e)
    b.box(x, 11, 158, 34, 3, 234, 0x8ba9ba)
    b.box(x, 12.7, 158, 34.44, 0.21, 234.1, ice)
  }
  for (let j = 0; j < 6; j++) {
    let z = 54 + j * 39
    b.box(990, 5.39, z, 27, 3.2, 6.13, 0x657998)
    b.box(990, 5.45, z, 27, 1.43, 6.2, 0xffc884)
    b.box(979, 8.59, z, 2, 17, 1.53, 0x657580)
    aircraft(b, 1010, 2.55, z)
  }
  b.box(944, 21, 28, 6.6, 42, 6.6, frame)
  b.box(944, 42, 28, 17, 7.5, 18, 0x202d50)
  b.box(944, 42, 28, 17.29, 4.46, 18.44, ice)
  b.box(944, 45.1, 28, 19, 0.32, 19, 0x556a78)
  b.box(944, 48, 28, 0.47, 11, 0.47, 0xe0dae2)
  b.box(944, 53, 28, 0.71, 0.67, 0.71, rose)
  b.build(parent, mat)
  halos(lights, parent)
}
function tunnelMesh(parent, mat) {
  const b = new Batch(),
    h = new Batch()
  for (let i = 0; i < 51; i++) {
    const x = 782 + i * 4,
      y = pierHeight(x, 312)
    const color = i % 5 === 0 ? rose : ice
    h.box(x, y + 7.95, 312, 4.1, 1.66, 29, 0x141628)
    h.box(x, y + 7, 312, 0.34, 0.21, 24, color)
    for (let s of [-1, 1]) {
      h.box(x, y + 3.88, 312 + s * 13, 4.1, 8.93, 1.3, 0x263143)
      h.box(x, y + 3.98, 312 + s * 12.18, 0.29, 6, 0.12, color)
      h.box(x, y + 1, 312 + s * 12.1, 4.17, 0.28, 0.23, rose)
      b.box(x, 2, 312 + s * 16, 4.26, 6, 5, 0x293049)
    }
  }
  for (let x of [782, 982])
    for (let k = 0; k < 8; k++) b.box(x, 5.8 + k * 0.49, 312, 2.56, 0.42, 27, frame)
  b.build(parent, mat)
  h.build(parent, mat)
}
function summit(parent, mat, from, to) {
  const b = new Batch(),
    r = rnd(342 + from),
    lights = []
  for (let i = from; i < to; i++) {
    const a = ridge[i],
      next = ridge[i + 1]
    for (const s of [-1, 1]) {
      if (i % 3 === 0) {
        const [x, y, z] = sidePoint(a, 11.8 * s)
        b.box(x, y + 0.87, z, 0.21, 1.74, 0.21, steel)
        b.box(x, y + 1.71, z, 0.29, 0.25, 0.29, warm)
        lights.push([x, y + 1.76, z, tint(0xff9427, 0.88), 2.1])
      }
      const inVilla = i > 147 && i < 182
      if (inVilla && i % 4 === 0) {
        const [x, y, z] = sidePoint(a, 34 * s)
        b.box(x, y - 5, z, 31, 10, 28, frame)
        b.box(x, y + 3.6, z, 24, 7.2, 17, 0xc3c4bd)
        b.box(x - 2, y + 7.66, z, 18, 4.6, 17, 0xaabdc4)
        b.box(x, y + 2.91, z, 24.1, 2.5, 17.3, 0xffc38e)
        b.box(x, y + 5.2, z, 25.6, 0.33, 18.5, steel)
        b.box(x - 2, y + 8, z, 18.18, 2.3, 17.25, 0x83b4cd)
        for (let k = -11; k < 12; k += 3) b.box(x + k, y + 2.8, z, 0.18, 5, 17.5, steel)
        b.box(x - 2, y + 10, z, 20, 0.42, 19, 0xe7e4cf)
        b.box(x - 2, y + 10.22, z, 20.1, 0.11, 19.1, warm)
      }
      if (a.x < -461) {
        const shoulder = sidePoint(a, 12.6 * s, -0.23),
          end = sidePoint(next, 12.6 * s, -0.23)
        const wide = sidePoint(a, 64 * s, -5),
          wideEnd = sidePoint(next, 64 * s, -5)
        b.face(shoulder, end, wideEnd, wide, tint(0x213e42, 0.64 + r() * 0.57))
        b.face(wide, wideEnd, [wideEnd[0], -12, wideEnd[2]], [wide[0], -12, wide[2]], 0x142335)
        for (let j = 0; j < 3; j++) {
          const [x, y, z] = sidePoint(a, s * (16 + r() * 43), -3)
          if (!inVilla || j === 0) palm(b, x, y, z, r, true)
        }
      }
      beam(
        b,
        sidePoint(a, 12 * s, 1.14),
        sidePoint(next, 12 * s, 1.14),
        0.063,
        i % 7 === 0 ? warm : 0x8e9eae,
      )
    }
  }
  b.build(parent, mat)
  if (lights.length) halos(lights, parent)
}
function water(scene, road) {
  const u = road.material.uniforms
  const sea = new T.Mesh(
    new T.PlaneGeometry(4000, 3000),
    new T.ShaderMaterial({
      uniforms: u,
      vertexShader: `varying vec3 wp;varying vec4 clip;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=clip=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
      fragmentShader: `varying vec3 wp;varying vec4 clip;
  uniform float clock,day,density;uniform vec3 sun,fogCol;uniform sampler2D noiseMap,mirror;
  void main(){
   if(wp.x>712.&&wp.x<1055.&&wp.z>293.&&wp.z<331.)discard;
   vec2 p=wp.xz;
   vec2 n=texture2D(noiseMap,p*vec2(.0017,.0051)+clock*.003).rg-.5;
   n+=.4*(texture2D(noiseMap,p*vec2(.011,.027)-clock*.005).gr-.5);
   vec2 uv=clip.xy/clip.w*.5+.5;uv.y=1.-uv.y;
   vec3 V=normalize(cameraPosition-wp);
   vec3 N=normalize(vec3(n.x*.52,1.,n.y*.44));
   float spec=pow(max(0.,dot(normalize(V+sun),N)),125.);
   vec3 mirrorCol=texture2D(mirror,uv+n*vec2(.034,.123)).rgb;
   vec3 col=mix(vec3(.003,.024,.048)+day*vec3(.007,.115,.16),mirrorCol,.17+.56*pow(1.-abs(dot(V,N)),3.));
   col+=vec3(1.5,.96,.52)*day*spec;
   float d=length(wp-cameraPosition);
   gl_FragColor=vec4(mix(col,fogCol,1.-exp(-density*density*d*d*.45)),1.);
  }`,
    }),
  )
  sea.rotation.x = -Math.PI / 2
  sea.position.y = -1.21
  sea.layers.set(1)
  scene.add(sea)
  return sea
}
function roadways(scene, road) {
  const b = new Batch(),
    rails = new Batch()
  function slice(a, c, start, end, width = 12.5) {
    b.face(
      sidePoint(a, -width),
      sidePoint(a, width),
      sidePoint(c, width),
      sidePoint(c, -width),
      0xffffff,
      [-width, start, width, end],
    )
  }
  for (let i = 0; i < ridge.length - 1; i++) {
    const a = ridge[i],
      c = ridge[i + 1]
    if (Math.min(a.x, c.x) > -429) continue
    slice(a, c, a.along, c.along)
  }
  for (const z of bridges) {
    for (let x = 429; x < 1053; x += z === 0 && x >= 845 && x < 925 ? 1 : 4) {
      const pt = (x) => ({ x, z, h: pierHeight(x, z), nx: 0, nz: 1 })
      const step = z === 0 && x >= 845 && x < 925 ? 1 : 4
      slice(pt(x), pt(x + step), x, x + step)
    }
  }
  for (const x of [728, 1040])
    for (const z of [-312, 0]) {
      const pt = (z) => ({ x, z, h: 0, nx: -1, nz: 0 })
      slice(pt(z + 12.5), pt(z + 299.5), z, z + 287)
    }
  const bay = (x) => ({ x, z: 156, h: 0, nx: 0, nz: 1 })
  slice(bay(1052.5), bay(1137), 0, 84.5)
  const deck = b.build(scene, road.material)
  for (let x = 806; x <= 964; x += 13) {
    const y = pierHeight(x, 0),
      tone = x === 884 ? warm : ice
    for (let s of [-1, 1]) {
      const foot = [x, y + 0.25, 12.26 * s],
        knee = [x + 1.6, y + 8.6, 11.55 * s],
        top = [x + 2, y + 14, 6.12 * s]
      beam(rails, foot, knee, 0.37, steel)
      beam(rails, knee, top, 0.42, frame)
      beam(rails, [x, y + 0.55, 11.83 * s], [x + 1.6, y + 8.4, 11.12 * s], 0.094, tone)
      beam(rails, [x + 1.6, y + 8.4, 11.12 * s], [x + 2, y + 13.56, 5.91 * s], 0.097, tone)
      rails.box(x + 2, y + 14, 6.12 * s, 0.98, 0.84, 0.88, steel)
    }
    rails.box(x + 2, y + 14, 0, 0.65, 0.62, 12.36, frame)
    rails.box(x + 2, y + 13.58, 0, 0.21, 0.14, 12, tone)
  }
  deck.layers.set(1)
  barriers(([x, y, z], [a, h, c], hill) => {
    if ((z > 299 || Math.abs(z) < 15) && x > 730 && a > 730 && z === c) {
      for (let i = x; i < a; i += 3) {
        const j = Math.min(i + 3, a)
        if (Math.abs(z) < 15 && i > 784 && i < 984) {
          const y = pierHeight(i, z)
          rails.box(i, y + 0.98, z, 0.15, 1.85, 0.15, steel)
          rails.box(i, y + 1.9, z, 0.23, 0.19, 0.23, i % 2 ? ice : warm)
          beam(rails, [i, y + 1.22, z], [j, pierHeight(j, z) + 1.22, z], 0.072, ice)
        }
        beam(rails, [i, pierHeight(i, z) + 0.32, z], [j, pierHeight(j, z) + 0.32, z], 0.41, frame)
      }
    } else beam(rails, [x, y + 0.32, z], [a, h + 0.32, c], hill ? 0.32 : 0.48, frame)
  })
  return [deck, rails.build(scene, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))]
}
export function expansion(scene, road) {
  const mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  const [deck, rails] = roadways(scene, road),
    sea = water(scene, road)
  const chunks = []
  const register = (x, z, r, create) => chunks.push({ x, z, r, create, object: null })
  for (const z of bridges) register(570, z, 156, (g) => span(g, z, mat))
  register(883, -149, 236, (g) => port(g, mat))
  register(1109, 156, 49, (g) => serviceHangar(g, mat))
  register(954, 142, 211, (g) => airport(g, mat))
  register(889, 312, 116, (g) => tunnelMesh(g, mat))
  for (let i = 0; i < 202; i += 20) {
    let mid = ridge[Math.min(i + 10, 201)]
    register(mid.x, mid.z, 153, (g) => summit(g, mat, i, Math.min(i + 20, 202)))
  }
  const background = new Batch(),
    r = rnd(446)
  for (let i = 0; i < 88; i++) {
    const x = -1280 + r() * 105,
      z = r() * 1400 - 700,
      h = 116 + r() * 237
    for (let j = 0; j < 8; j++) {
      const base = (a) => [x + Math.sin(a) * 86, -15, z + Math.cos(a) * 86]
      background.face(
        base((j * TAU) / 8),
        base(((j + 1) * TAU) / 8),
        [x, h, z],
        [x, h, z],
        tint(0x2f485e, 0.45 + 0.69 * r()),
      )
    }
  }
  background.box(885, -2, -151, 286, 3.82, 272, 0x354457)
  background.box(885, -2, 151, 286, 3.82, 272, 0x445069)
  for (let i = 0; i < 21; i++) palm(background, 745, -0.1, -278 + 27 * i, r)
  const coast = background.build(scene, mat)
  const jet = new Batch()
  aircraft(jet, 0, 0, 0)
  const flight = jet.build(scene, mat)
  return (p, t, light, range) => {
    deck.visible = rails.visible = coast.visible = Math.abs(p.x) > 125
    sea.visible = Math.max(Math.abs(p.x), Math.abs(p.z)) > 183
    flight.visible = p.x > 178
    const v = ((t * 42) % 1300) - 650
    flight.position.set(1172, Math.max(2.65, 38 + v * 0.17), -v)
    flight.rotation.x = v > -208 ? 0.14 : 0
    mat.color.setScalar(1 + 0.43 * light.day)
    let budget = 1
    for (const c of chunks) {
      const d = Math.hypot(c.x - p.x, c.z - p.z) - c.r
      if (d < range + 110 && !c.object && (budget > 0 || d < 65)) {
        c.object = new T.Group()
        c.create(c.object)
        scene.add(c.object)
        budget--
      }
      if (c.object && d > range + 280) {
        scene.remove(c.object)
        c.object.traverse((m) => {
          m.geometry?.dispose()
          if (m.material && m.material !== mat) m.material.dispose()
        })
        c.object = null
      }
    }
  }
}
