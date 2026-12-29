import { serviceBay, ridge } from './network.js'
export const models = [
  {
    name: 'Vesper',
    code: 'VX–01',
    type: 'Supersport',
    cost: 0,
    power: 1,
    grip: 1,
    turn: 1,
    brakes: 1,
    armor: 1,
  },
  {
    name: 'Talon',
    code: 'TR–4',
    type: 'Rally SUV',
    cost: 3250,
    power: 0.95,
    grip: 1.19,
    turn: 0.94,
    brakes: 1.1,
    armor: 0.56,
  },
  {
    name: 'Kestrel',
    code: 'K–9',
    type: 'Superbike',
    cost: 4800,
    power: 1.24,
    grip: 0.95,
    turn: 1.15,
    brakes: 1.13,
    armor: 1.18,
  },
  {
    name: 'Nova',
    code: 'NS–R',
    type: 'Hypercar',
    cost: 9200,
    power: 1.38,
    grip: 1.12,
    turn: 1.03,
    brakes: 1.16,
    armor: 1,
  },
]
const villa = ridge[163]
export const properties = [
  { name: 'Meridian loft', price: 2600, at: [-100.6, -282, 0] },
  { name: 'Sora hangar', price: 4100, at: [1036.6, 169, Math.PI] },
  { name: 'Hikari villa', price: 6200, at: [villa.x, villa.z, Math.atan2(-villa.nz, villa.nx)] },
]
export const achievements = [
  ['First light', 'Win an event', (p) => p.wins > 0],
  ['Midnight collector', 'Locate eight caches', (p) => p.found.length >= 8],
  ['Clean getaway', 'Escape a free-roam pursuit', (p) => p.escapes >= 1],
  ['City keys', 'Own a property', (p) => p.homes.length > 0],
  ['Full house', 'Own the complete fleet', (p) => p.owned.length === models.length],
  [
    'Series champion',
    'Win the original six events',
    (p) => [0, 1, 2, 3, 4, 5].every((i) => p.cleared.includes(i)),
  ],
  ['Cartographer', 'Visit every district in free roam', (p) => p.visited.length === 10],
  ['Signal hunter', 'Recover all 16 caches', (p) => p.found.length === 16],
]
export function unlock(profile) {
  let awards = []
  for (let [name, , condition] of achievements)
    if (!profile.awards.includes(name) && condition(profile)) {
      profile.awards.push(name)
      profile.xp += 300
      awards.push(name)
    }
  return awards
}
export function purchase(p, group, index) {
  const vehicle = group === 'owned',
    item = vehicle ? models[index] : properties[index]
  if (!item) return false
  const price = vehicle ? item.cost : item.price
  if (!p[group].includes(index)) {
    if (p.credits < price) return false
    p.credits -= price
    p[group].push(index)
  }
  if (vehicle) p.model = index
  return true
}
export function setup(p, q) {
  const m = models[q.model]
  p.model = q.model
  p.power = m.power * (1 + q.engine * 0.102)
  p.grip = m.grip * (1 + q.tires * 0.12)
  p.turnRate = m.turn
  p.brakes = m.brakes
  p.damage = q.damage[q.model]
  p.armor = m.armor
}

export function atService(state) {
  const { p } = state
  return (
    state.screen === 'play' &&
    !state.run &&
    !state.walk &&
    !p.tumble &&
    !p.patrol.level &&
    Math.abs(p.speed) < 1 &&
    Math.abs(p.pos.x - serviceBay[0]) <= 7 &&
    Math.abs(p.pos.z - serviceBay[1]) <= 6
  )
}
