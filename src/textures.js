import * as T from 'three'
import { bitmap, rnd } from './common.js'
export function windows(seed) {
  const r = rnd(seed + 87)
  return bitmap(1024, 1024, (g, w, h) => {
    g.fillStyle = ['#112139', '#121428', '#102337', '#15203a'][seed % 4]
    g.fillRect(0, 0, w, h)
    const cols = [24, 16, 12, 20][seed % 4],
      rows = 24,
      dx = w / cols,
      dy = h / rows
    for (let j = 0; j < rows; j++) {
      let tone = r(),
        on = r() * 0.7
      for (let i = 0; i < cols; i++) {
        const x = i * dx,
          y = j * dy
        let color = ['#a1c9ef', '#ffd2a0', '#91efff', '#a99afa', '#dcfaff'][
          r() < 0.65 ? Math.floor(tone * 5) : Math.floor(r() * 5)
        ]
        let value = r() < on ? 0.2 + r() * 0.79 : r() * 0.115
        g.globalAlpha = value
        g.fillStyle = color
        g.fillRect(x + 1, y + 2, dx - 3, dy * 0.72)
        g.fillStyle = 'white'
        g.fillRect(x + 3, y + 3, dx - 8, 2)
        g.globalAlpha = r() * 0.6
        g.fillStyle = '#030715'
        g.fillRect(x + 2, y + 5 + r() * 12, dx * 0.36, dy * 0.4)
        g.fillRect(x + dx * 0.62, y + 10, dx * 0.23, dy * 0.48)
        if (r() < 0.5) for (let k = 0; k < 5; k++) g.fillRect(x, y + 4 * k + 2, dx, 1)
        g.globalAlpha = 1
        g.fillRect(x, y, 2, dy)
        g.fillRect(x, y + dy * 0.78, dx, 3)
        if (seed % 2 === 1) g.fillRect(x + dx * 0.48, y, 3, dy)
      }
      g.fillStyle = '#304056'
      g.fillRect(0, dy * j, w, 1)
    }
    const grad = g.createLinearGradient(0, h, w, 0)
    for (let i = 0; i <= 20; i++) {
      grad.addColorStop(i / 20, 'rgba(8,13,35,' + r() * 0.7 + ')')
    }
    g.fillStyle = grad
    g.fillRect(0, 0, w, h)
  })
}
export function shops() {
  const r = rnd(59)
  return bitmap(2048, 512, (g, w, h) => {
    g.fillStyle = '#071022'
    g.fillRect(0, 0, w, h)
    for (let j = 0; j < 16; j++) {
      let x = j * 128
      const grad = g.createLinearGradient(0, 0, 0, h)
      let c = ['#ffe7b0', '#cbedff', '#ffc29c', '#8ddfff'][Math.floor(j / 4)]
      grad.addColorStop(0, c)
      grad.addColorStop(0.6, '#283047')
      grad.addColorStop(1, '#60576d')
      g.fillStyle = grad
      g.fillRect(x + 5, 0, 120, h)
      g.fillStyle = '#feffee'
      g.fillRect(x + 9, 8, 110, 8)
      g.fillStyle = '#111626'
      g.fillRect(x + 3, 82, 125, 9)
      for (let k = 0; k < 4; k++) {
        for (let i = 0; i < 7; i++) {
          g.fillStyle = ['#76849c', '#3d4959', '#ffab86', '#aae4eb', '#897e76'][Math.floor(r() * 5)]
          g.fillRect(x + i * 16 + 10, 180 + k * 56, 14, -12 - r() * 33)
        }
        g.fillStyle = '#111c2b'
        g.fillRect(x, 180 + k * 56, 128, 10)
      }
      g.fillStyle = '#00061b77'
      g.fillRect(x, 100, 126, 408)
      g.fillStyle = '#132235'
      g.fillRect(x + 2, 488, 126, 24)
      g.fillStyle = '#bceaff27'
      g.fillRect(x + 8, 0, 5, 490)
    }
  })
}
export const brands = [
  'N O V A',
  '夜  光',
  'AERIS',
  '天 空',
  'K A I T O',
  '地下鉄',
  'V E C T O R',
  '百 貨 店',
  'SYNTH',
  '新 世 界',
  'MIRAI',
  '電 気',
  'M O N O',
  '速 度',
  'H Y P E R',
  '食 堂',
]
export function signs() {
  return bitmap(2048, 2048, (g) => {
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    for (let i = 0; i < 16; i++) {
      const y = i * 128
      g.fillStyle = '#060817'
      g.fillRect(0, y, 2048, 128)
      g.fillStyle = 'white'
      g.font = 'italic 900 96px "Barlow Condensed", Arial, sans-serif'
      g.fillText(brands[i], 512, y + 60, 895)
      g.fillRect(18, y + 15, 6, 96)
      g.fillRect(998, y + 15, 6, 96)
      for (let n = 0; n < 7; n++) g.fillRect(1100 + n * 120, y + 29, 65, 70)
    }
  })
}
export function asphalt() {
  const r = rnd(343)
  return bitmap(2048, 2048, (g, w, h) => {
    g.fillStyle = '#181b24'
    g.fillRect(0, 0, w, h)
    const path = (x, y, x2, y2, col, size, dash = []) => {
      g.strokeStyle = col
      g.lineWidth = size
      g.setLineDash(dash)
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(x2, y2)
      g.stroke()
    }
    for (let i = 0; i < 2; i++) {
      for (let offset of [-1024, 1024]) {
        g.save()
        g.translate(0, offset)
        for (let side of [-1, 1]) {
          const x = 1024
          g.fillStyle = '#0f141f'
          g.fillRect(x + side * 92 - 12, 0, 24, h)
          g.fillRect(x + side * 177 - 10, 0, 20, h)
          path(x + side * 5, 322, x + side * 5, 1726, '#efa152', 3)
          path(x + side * 127, 328, x + side * 127, 1720, '#bfcddc', 4, [62, 57])
          path(x + side * 234, 268, x + side * 234, 1780, '#b3bccc', 4)
          path(x + side * 244, 270, x + side * 244, 1780, '#f69442', 2, [40, 8])
          for (let a of [280, 1768]) {
            path(802, a, 1246, a, '#9ca4ad', 38, [16, 12])
            path(x, a < 1000 ? 319 : 1729, x + side * 230, a < 1000 ? 319 : 1729, '#c5ccd1', 5)
          }
          g.save()
          g.translate(x + side * 67, 1024 - side * 550)
          g.scale(side, side)
          g.fillStyle = '#b3c0cf'
          g.beginPath()
          g.moveTo(0, -64)
          g.lineTo(-24, -4)
          g.lineTo(-6, -15)
          g.lineTo(-6, 56)
          g.lineTo(6, 56)
          g.lineTo(6, -15)
          g.lineTo(24, -4)
          g.closePath()
          g.fill()
          g.restore()
        }
        g.restore()
      }
      g.translate(2048, 0)
      g.rotate(Math.PI / 2)
    }
    for (let i = 0; i < 27000; i++) {
      g.fillStyle = r() < 0.5 ? '#07091388' : '#74809133'
      g.fillRect(r() * w, r() * h, r() * 4, 1 + r() * 5)
    }
  })
}
// Four independent, periodic noise bands for the road's normal, aggregate and standing water.
export function grit() {
  const r = rnd(27)
  return bitmap(
    512,
    512,
    (g, w, h) => {
      const data = g.createImageData(w, h)
      for (let i = 0; i < data.data.length; i += 4) {
        data.data[i] = r() * 255
        data.data[i + 1] = r() * 255
        data.data[i + 2] = r() * 255
        data.data[i + 3] = 255
      }
      g.putImageData(data, 0, 0)
    },
    false,
  )
}
