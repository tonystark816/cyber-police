import { profile, colors, money } from './storage.js'
import { models, properties, achievements } from './catalog.js'
import { districts } from './network.js'
import { icon } from './brand.js'

const tab = (key, caption, active = false) =>
  `<button class="tab ${active ? 'active' : ''}" data-act="${key}">${caption}</button>`
const buy = (id, title, cost, disabled = false) =>
  `<button class="upgrade" data-act="${id}" ${disabled ? 'disabled' : ''}><span>${title}</span><strong>${cost}</strong></button>`
const cash = (n) => money(n) + ' CR'
export function dealer(state) {
  const id = state.preview,
    m = models[id],
    owned = profile.owned.includes(id)
  return `<div class="workshop"><div class="garage">
 <header><button class="square" aria-label="Back" data-act="back">${icon('back')}</button><h2>Dealership</h2></header>
 <div class="shelf">${models.map((m, i) => tab('preview-' + i, m.code, id === i)).join('')}</div>
 <sub>${m.type}   /   ${owned ? 'Owned' : cash(m.cost)}</sub><h3>${m.name}</h3>
 <div class="ratings">${[
   ['Power', m.power],
   ['Grip', m.grip],
   ['Brakes', m.brakes],
   ['Agility', m.turn],
 ]
   .map(
     ([label, v]) => `<div>${label}<b>${Math.round(100 * v)}</b><i style="width:${v * 70}%"></i></div>`,
   )
   .join('')}</div>
 <p>Balance · ${cash(profile.credits)}<br>All owned vehicles share your upgrades.</p>
 ${buy('acquire-' + id, owned ? (id === profile.model ? 'Selected' : 'Drive') : 'Buy & drive', owned ? m.code : cash(m.cost), id === profile.model || (!owned && m.cost > profile.credits))}
 ${tab('back', 'Return to garage')}</div></div>`
}
export function career() {
  return `<div class="opts progress"><div>
 <sub>Driver  /  ${profile.xp} XP</sub>
 <p>${profile.wins} wins · ${profile.visited.length} / ${districts.length} districts<br>${profile.found.length} / 16 caches · ${profile.escapes} escapes<br>Best free-roam jump · ${Math.floor(profile.jumpBest)} m</p>
 <sub>Suit finish</sub><div class="paints">${colors.map((c, i) => `<button aria-label="Suit finish ${i + 1}" data-act="outfit-${i}" class="${i === profile.outfit ? 'selected' : ''}" style="--paint:${c}"></button>`).join('')}</div>
 <sub>Inventory  /  ${cash(profile.credits)}</sub>
 <p>Health ${Math.round(100 * profile.health)}% · ${profile.kits} / 5 kits</p>
 ${buy('heal', 'Use medkit', '+ HP', !profile.kits || profile.health >= 1)}
 ${buy('supply', 'Buy medkit', '175 CR', profile.kits >= 5 || profile.credits < 175)}
 </div><div><sub>Achievements  /  ${profile.awards.length} of ${achievements.length}</sub>
 ${achievements.map(([name, goal]) => `<p class="award ${profile.awards.includes(name) ? 'done' : ''}"><b>${profile.awards.includes(name) ? '✓ ' : ''}${name}</b><br>${goal}</p>`).join('')}</div></div>`
}
export function homes() {
  return `<sub>Balance  /  ${cash(profile.credits)}</sub><p>Buy a home for instant travel, full health and free vehicle repairs on arrival.</p>
 ${properties
   .map((m, i) => {
     const owned = profile.homes.includes(i)
     return buy(
       (owned ? 'travel-' : 'house-') + i,
       m.name,
       owned ? 'Travel →' : cash(m.price),
       !owned && profile.credits < m.price,
     )
   })
   .join('')}`
}
export function services() {
  const price = Math.ceil(profile.damage[profile.model] * 800)
  return `${price ? buy('service', 'Repair · ' + Math.round(100 * profile.damage[profile.model]) + '%', cash(price), profile.credits < price) : ''}
 <div class="shelf">${tab('dealer', 'Dealership', true)}${tab('estate', 'Homes')}${tab('career', 'Driver')}</div>`
}
