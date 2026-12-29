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
const selected = read('activeDriver', 0)
export let activeDriver = [0, 1, 2].includes(selected) ? selected : 0
const slotKey = (i) => (i === 0 ? 'profile' : 'profile.' + i)
function loadDriver(i) {
  const profile = {
    driverName: 'Driver ' + (i + 1),
    xp: 0,
    jumpBest: 0,
    credits: 1500,
    best: [0, 0, 0],
    wins: 0,
    paint: 0,
    engine: 0,
    tires: 0,
    found: [],
    slot: null,
    manual: null,
    owned: [0],
    model: 0,
    homes: [],
    awards: [],
    escapes: 0,
    visited: [],
    cleared: [],
    dents: Array.from({ length: 4 }, () => [0, 0, 0, 0]),
    damage: [0, 0, 0, 0],
    outfit: 0,
    kits: 1,
    health: 1,
    ...read(slotKey(i), {}),
  }
  while (profile.best.length < 9) profile.best.push(0)
  for (let i = 0; i < 3; i++)
    if (profile.best[i] > 0 && profile.best[i] <= [51, 68, 75][i] && !profile.cleared.includes(i))
      profile.cleared.push(i)
  return profile
}
export const profile = loadDriver(activeDriver)
export function driverList() {
  return [0, 1, 2].map((i) => (i === activeDriver ? profile : loadDriver(i)))
}
export function switchDriver(i, name) {
  if (![0, 1, 2].includes(i) || !persist()) return false
  const next = loadDriver(i)
  next.driverName = name.trim().slice(0, 18) || 'Driver ' + (i + 1)
  if (!save(slotKey(i), next) || !save('activeDriver', i)) return false
  activeDriver = i
  Object.assign(profile, next)
  return true
}
export const touch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0
const modest = touch || navigator.hardwareConcurrency < 6
export const settings = {
  quality: modest ? 1 : 2,
  adaptive: true,
  detail: 179,
  reflection: 0.51,
  renderScale: 1,
  height: 0,
  exposure: 0.96,
  bloom: true,
  blur: false,
  occlusion: !modest,
  dof: true,
  shafts: true,
  rain: -1,
  hour: -1,
  music: 0.52,
  effects: 0.63,
  ambient: 0.46,
  stats: false,
  bindings: {},
  ...read('settings', {}),
}
export const money = (n) => n.toLocaleString('en-US')
export const level = () => 1 + Math.floor(profile.xp / 1000)
export const persist = () => save(slotKey(activeDriver), profile)
