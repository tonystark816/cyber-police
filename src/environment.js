import * as T from 'three'
import { Batch, planeMap, tint, rnd, halos, SIZE as S } from './common.js'
import { shops, windows, signs } from './textures.js'
import posters from './ads.png'
const colors = [0x24cfff, 0xff1968, 0x726dff, 0xff583b, 0x18ffdb, 0xe84cff, 0xffb452]
const pi = Math.PI
export async function buildCity(scene) {
  const map = await new T.TextureLoader().loadAsync(posters)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const ad = planeMap(map),
    ticker = planeMap(signs()),
    store = planeMap(shops())
  const phase = { value: 0 }
  ad.onBeforeCompile = (s) => {
    s.uniforms.clock = phase
    s.fragmentShader =
      'uniform float clock;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
    vec2 screen=vMapUv;
    float scan=fract(screen.y*2.-clock*.14);
    screen.x+=step(.994,scan)*.002*sin(clock*80.);
    diffuseColor*=texture2D(map,screen);
    diffuseColor.rgb*=.96+.1*sin(clock*3.0+screen.x*10.)+.24*step(.97,scan);`,
      )
  }
  const lamps = [new Batch(), new Batch()]
  const frame = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  const glass = [0, 1, 2, 3].map((i) => {
    const m = planeMap(windows(i))
    m.onBeforeCompile = (s) => {
      s.vertexShader =
        'varying vec3 wp;\n' +
        s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nwp=position;')
      s.fragmentShader =
        'varying vec3 wp;\n' +
        s.fragmentShader.replace(
          '#include <color_fragment>',
          `
    #include <color_fragment>
    vec3 ray=normalize(wp-cameraPosition);
    float f=pow(abs(sin(atan(ray.z,ray.x)*9.+ray.y*1.7)),10.);
    diffuseColor.rgb+=vec3(.023,.05,.097)*f*max(.16,1.-ray.y);
   `,
        )
    }
    return m
  })
  const sectors = [],
    light = []
  const cube = new Batch(),
    distant = new Batch()
  for (let ix = -4; ix < 4; ix++)
    for (let iz = -4; iz < 4; iz++) {
      const X = (ix + 0.5) * S,
        Z = (iz + 0.5) * S,
        rd = rnd(640 + ix * 972 + iz * 9731)
      const detail = new T.Group(),
        shell = new T.Group()
      const b = new Batch(),
        f = new Batch(),
        retail = new Batch(),
        logo = new Batch(),
        art = new Batch()
      const windows = glass.map(() => new Batch())
      const near = Math.abs(X) < 150 && Math.abs(Z) < 150
      const zone = ix <= -2 ? 1 : iz < -1 ? 2 : ix > 1 ? 3 : 0
      b.box(X, 0.05, Z, 78, 0.22, 78, 0x41455d)
      b.box(X, 0.18, Z, 77.6, 0.08, 77.6, 0x222439)
      const boost = near ? 1 : 0.72
      for (const u of [-1, 1])
        for (const v of [-1, 1]) {
          const x = X + 17 * u,
            z = Z + 17 * v,
            style = Math.floor(rd() * 4)
          const color = colors[Math.floor(rd() * colors.length)],
            lit = tint(color, 2.5 * boost),
            soft = tint(color, 0.6)
          let h = 25 + Math.pow(rd(), 1.9) * 112
          if (rd() < 0.2) h += 56
          if (!near) h += rd() * 45
          let w = 24 + rd() * 9,
            d = 24 + rd() * 9
          const fac = windows[style],
            levels = 1 + Math.floor(rd() * 3),
            step = (h - 8) / levels
          // Articulated towers with terrace setbacks, corner mullions and inset mechanical floors.
          for (let k = 0; k < levels; k++) {
            const py = 8 + (k + 0.5) * step
            f.box(x, py, z, w - 0.13, step, d - 0.13, 0x101833)
            for (let s of [-1, 1]) {
              let tone = tint([0xd6f1ff, 0x88baff, 0xf7cbdf, 0xa898ff][style], 0.73 + rd() * 0.6)
              fac.panel(x, py, z + (s * d) / 2, w, step, s === 1 ? 0 : pi, tone, [
                0,
                0,
                w / 40,
                step / 65,
              ])
              fac.panel(x + (s * w) / 2, py, z, d, step, (s * pi) / 2, tone, [0, 0, d / 40, step / 65])
              f.box(x + (s * w) / 2, py, z + (s * d) / 2, 0.38, step, 0.38, style === 0 ? lit : 0x334261)
              if (style === 2)
                for (let t = -1; t <= 1; t++) {
                  f.box(x + t * w * 0.34, py, z + (s * d) / 2, 0.16, step, 0.3, soft)
                  f.box(x + (s * w) / 2, py, z + t * d * 0.34, 0.3, step, 0.16, soft)
                }
            }
            f.box(x, py + step / 2 - 0.32, z, w + 0.7, 0.9, d + 0.7, 0x20293e)
            f.box(x, py + step / 2 - 0.44, z, w + 0.8, 0.16, d + 0.8, lit)
            if (style === 1)
              for (let j = 9; j < step - 3; j += 10)
                f.box(x, py - step / 2 + j, z, w + 0.5, 0.2, d + 0.5, soft)
            w *= 0.84
            d *= 0.84
          }
          f.box(x, h + 1.7, z, w * 0.73, 3.5, d * 0.7, 0x162137)
          f.box(x, h + 3.5, z, w * 0.74, 0.23, d * 0.71, soft)
          if (rd() > 0.3) {
            f.box(x, h + 7, z, 0.4, 14, 0.4, 0x374664)
            f.box(x, h + 14, z, 0.48, 0.53, 0.48, tint(0xff2049, 5))
            light.push([x, h + 14, z, tint(0xff2434, 1.6), 3])
          }
          b.box(x, 4, z, 34, 8, 34, 0x142039)
          b.box(x, 5.2, z, 34.8, 0.44, 34.8, 0x43475b)
          b.box(x, 5.14, z, 34.88, 0.105, 34.88, lit)
          b.box(x, 7.7, z, 34.2, 0.15, 34.2, soft)
          for (let side of [0, 1]) {
            const nx = side ? u : 0,
              nz = side ? 0 : v,
              ax = nz,
              az = -nx,
              ang = Math.atan2(nx, nz)
            function block(off, r, y, width, height, depth, c) {
              b.box(
                x + ax * off + nx * r,
                y,
                z + az * off + nz * r,
                side ? depth : width,
                height,
                side ? width : depth,
                c,
              )
            }
            const panel = (batch, off, r, y, width, height, c, uv) =>
              batch.panel(x + ax * off + nx * r, y, z + az * off + nz * r, width, height, ang, c, uv)
            panel(
              retail,
              0,
              17.06,
              2.6,
              33,
              4.55,
              tint([0xffffff, 0x88dcff, 0xf8c4a3, 0xd8a6ff][zone], 0.65 + ((style + 1) % 4) * 0.23),
              [0, 0, 1.15 + style * 0.33, 1],
            )
            for (let j = -16; j <= 16; j += 4) block(j, 17.16, 2.63, 0.31, 5, 0.47, 0x21273e)
            for (let j of [-8, 8]) {
              let idx = Math.floor(rd() * 16)
              panel(logo, j, 17.2, 6.44, 15.2, 2.08, rd() > 0.4 ? lit : tint(0xcceaff, 2), [
                0,
                1 - (idx + 1) / 16,
                0.5,
                1 - idx / 16,
              ])
            }
            // Cantilevered portrait screens and blade signs project into the street.
            const featured = side && ix === -1 && u === 1 && iz === 0
            if (featured || rd() < 0.57) {
              const a = featured ? (v === 1 ? 1 : 0) : Math.floor(rd() * 4),
                col = [0xff0369, 0x00cfff, 0xff4f19, 0x8846ff][a]
              const H = featured ? 23 : 13 + rd() * 17,
                W = H / 1.5
              const y = 8.4 + H / 2 + rd() * 3
              block(0, 16.8, y, W + 0.84, H + 0.84, 1.35, 0x090f1f)
              block(0, 17.5, y, W + 0.24, H + 0.26, 0.06, tint(col, 2))
              panel(art, 0, 17.56, y, W, H, tint(0xffffff, 1.6), [
                (a % 2) * 0.5 + 0.002,
                a > 1 ? 0.002 : 0.502,
                ((a % 2) + 1) * 0.5 - 0.002,
                a > 1 ? 0.498 : 0.998,
              ])
              light.push([x + nx * 19, y, z + nz * 19, tint(col, 0.24), H])
            }
            const idx = Math.floor(rd() * 8) * 2 + 1
            block(13.1, 18.4, 10, 0.53, 8.2, 3.5, 0x16182e)
            for (let s of [-1, 1]) {
              const cx = x + nx * 18.5 + ax * (13.1 + s * 0.29),
                cz = z + nz * 18.5 + az * (13.1 + s * 0.29)
              logo.panel(cx, 10, cz, 3.4, 8, ang + (s * pi) / 2, lit, [
                0.14,
                1 - (idx + 1) / 16,
                0.36,
                1 - idx / 16,
              ])
            }
            // Pavement joints, curb reflectors, bench, bollards, power cabinets, street lamps.
            for (let j = -16; j < 17; j += 4) {
              block(j, 19.5, 0.225, 0.025, 0.01, 4.9, 0x101628)
              block(j, 22, 0.13, 1.9, 0.09, 0.045, rd() < 0.6 ? 0x8290ac : soft)
              block(j, 21.3, 0.56, 0.13, 0.75, 0.13, 0x465379)
              block(j, 21.3, 0.83, 0.14, 0.08, 0.14, 0xfac267)
            }
            block(7, 18.4, 0.84, 1.05, 1.25, 0.76, 0x3e4960)
            block(7, 18.81, 1.14, 0.68, 0.12, 0.09, soft)
            block(-9, 19.9, 0.6, 3, 0.28, 0.8, 0x553f50)
            for (let k of [-10, -8]) block(k, 19.9, 0.38, 0.15, 0.42, 0.73, 0x151e2b)
            block(-3, 21.1, 4.1, 0.16, 8, 0.16, 0x536182)
            block(-3, 22.78, 8, 0.16, 0.17, 3.55, 0x485578)
            block(-3, 24.4, 8, 0.65, 0.18, 1.45, 0x222940)
            block(-3, 24.4, 7.88, 0.58, 0.09, 1.34, tint(0xc1eaff, 6))
            block(-3, 21.18, 4, 0.065, 3.7, 0.12, lit)
            light.push([x + nx * 24.4 - ax * 3, 7.71, z + nz * 24.4 - az * 3, tint(0xa1d7ff, 1.2), 5])
            if ((side && u === v) || (!side && u !== v)) {
              block(16, 21.45, 3.58, 0.21, 7, 0.21, 0x566389)
              block(16, 25.3, 6.9, 0.19, 0.18, 8, 0x617195)
              block(16, 28.6, 6.2, 0.58, 1.53, 0.45, 0x0a1220)
              for (let j = 0; j < 3; j++) {
                for (let ph = 0; ph < 2; ph++)
                  lamps[ph].box(
                    x + ax * 16 + nx * 28.6,
                    6.66 - j * 0.46,
                    z + az * 16 + nz * 28.6,
                    side ? 0.31 : 0.61,
                    0.3,
                    side ? 0.61 : 0.31,
                    j === (side === ph ? 2 : 0) ? tint(j === 2 ? 0x37ffaa : 0xff2211, 5) : 0x292333,
                  )
              }
            }
          }
        }
      b.build(detail, frame)
      f.build(shell, frame)
      retail.build(detail, store)
      art.build(detail, ad)
      logo.build(detail, ticker)
      windows.forEach((a, i) => a.build(shell, glass[i]))
      scene.add(shell, detail)
      sectors.push({ X, Z, shell, detail })
    }
  // A ring of elevated office bridges with suspended lanes of light.
  for (let i = -4; i <= 4; i++)
    for (let j = -3; j <= 3; j++) {
      if ((i + j) % 3 === 1) continue
      let x = i * S,
        z = j * S - 35
      cube.box(x, 11.5, z, 38, 1, 5, 0x202840)
      cube.box(x, 15, z, 38, 0.5, 5, 0x364059)
      cube.box(x, 11.1, z, 38, 0.13, 5.1, tint(i % 2 ? 0xff1772 : 0x03cdff, 2))
      for (let a = -17; a <= 17; a += 2) {
        cube.box(x + a, 13.37, z, 0.15, 3.08, 4.9, 0x384265)
        cube.box(x + a, 14.65, z, 1.4, 0.16, 2, tint(0xb4ddff, 2))
      }
      for (let a of [-1, 1]) cube.box(x + a * 14, 5.7, z, 0.8, 11.5, 4, 0x30395a)
    }
  const rand = rnd(171)
  for (let i = 0; i < 210; i++) {
    const a = (i / 210) * pi * 2,
      r = 640 + rand() * 130,
      y = 46 + rand() * 218,
      x = Math.sin(a) * r,
      z = Math.cos(a) * r
    distant.panel(x, y / 2, z, 32 + rand() * 40, y, a + pi, tint(0x9ec5ff, 0.65), [0, 0, 1, y / 60])
  }
  distant.build(scene, glass[3])
  cube.build(scene, frame)
  halos(light, scene)
  const rim = new Batch()
  for (let s of [-1, 1])
    for (let j = -440; j < 440; j += 4) {
      const c = Math.abs(j % 8) ? 0x465678 : 0xff6428
      rim.box(j, 0.62, 429 * s, 4, 1.25, 0.6, c)
      rim.box(429 * s, 0.62, j, 0.6, 1.25, 4, c)
    }
  rim.build(scene, frame)
  const signals = lamps.map((l) => l.build(scene, frame))
  return (p, time, range) => {
    signals[0].visible = Math.floor(time / 9) % 2 === 0
    signals[1].visible = !signals[0].visible
    phase.value = time
    for (const q of sectors) {
      const d = Math.hypot(p.x - q.X, p.z - q.Z)
      q.detail.visible = d < range
      q.shell.visible = d < range * 2.06
    }
  }
}
