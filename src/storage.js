const key = 'nr2099.v1.'
export function read(id, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key + id)) ?? fallback
  } catch {
    return fallback
  }
}
export function save(id, value) {
  try {
    localStorage.setItem(key + id, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
export const colors = ['#ffac16', '#f1f2ff', '#11f3ed', '#fd1454', '#9a55ff', '#c4ff20', '#303348']
export const profile = read('profile', {
  xp: 0,
  credits: 1500,
  best: [0, 0, 0],
  wins: 0,
  paint: 0,
  engine: 0,
  tires: 0,
  found: [],
  slot: null,
})
export const touch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0
const modest = touch || navigator.hardwareConcurrency < 6
export const settings = {
  quality: modest ? 1 : 2,
  adaptive: true,
  height: 0,
  exposure: 0.96,
  bloom: true,
  blur: false,
  rain: -1,
  music: 0.52,
  effects: 0.63,
  ambient: 0.46,
  stats: false,
  bindings: {},
  ...read('settings', {}),
}
export const money = (n) => n.toLocaleString('en-US')
export const level = () => 1 + Math.floor(profile.xp / 1000)
export const persist = () => save('profile', profile)
