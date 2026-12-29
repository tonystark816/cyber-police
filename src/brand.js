const letters = {
  C: 'M12 0H70V18H23V62H70V80H0V12Z',
  Y: 'M0 0H25L35 25L46 0H70L46 46V80H24V46Z',
  B: 'M0 0H59L70 11V33L63 40L70 47V69L59 80H0ZM22 17V32H47V17ZM22 48V63H47V48Z',
  P: 'M0 0H70V42L58 54H22V80H0ZM22 17V36H47V17Z',
  L: 'M0 0H23V62H70V80H0Z',
  N: 'M0 80V0H22L48 43V0H70V80H49L22 37V80Z',
  E: 'M0 0H70V17H22V31H63V47H22V62H70V80H0Z',
  O: 'M12 0H70V68L58 80H0V12ZM23 18V62H47V18Z',
  R: 'M0 0H70V39L56 51L73 80H47L32 53H22V80H0ZM22 17V35H47V17Z',
  I: 'M0 0H26V80H0Z',
  G: 'M13 0H70V18H23V62H48V49H34V33H70V68L58 80H0V13Z',
  2: 'M0 0H70V37L57 49H22V62H70V80H0V44L12 32H48V18H0Z',
  9: 'M12 0H70V68L58 80H0V62H47V49H0V12ZM23 17V32H47V17Z',
}
function word(text, x, y, sx = 1, sy = 1) {
  let offset = 0
  return (
    `<g transform="translate(${x} ${y}) scale(${sx} ${sy})">` +
    Array.from(text)
      .map((c) => {
        const path = `<path fill-rule="evenodd" transform="translate(${offset} 0)" d="${letters[c]}"/>`
        offset += c === 'I' ? 33 : 77
        return path
      })
      .join('') +
    '</g>'
  )
}
export const brand = `<svg role="img" aria-label="Cyber Police" viewBox="0 0 392 223" fill="currentColor">
<g transform="translate(53 2) skewX(-13)">${word('CYBER', 0, 0, 0.887)}${word('POLICE', 0, 86, 0.816)}
<g fill="var(--yellow)">
<path d="M0 177H335V184H0ZM0 188H335V195H0ZM0 199H335V206H0ZM0 210H335V217H0Z"/>
</g></g></svg>`
const icons = {
  race: 'M5 21V3c5-4 9 5 16 0v11c-6 5-11-5-16 0M6 7l4 1V4m0 4v4m0-4 5 2v4m0-4V6m0 4h5',
  roam: 'M4 21 10 3m10 18L14 3m-2 17v-5m0-4V8',
  garage: 'M3 20V8l9-5 9 5v12M6 20V10h12v10M7 14h10M7 18h10',
  settings: 'M3 6h4m4 0h10M3 12h11m4 0h3M3 18h5m4 0h9M7 4v4h4V4H7Zm7 6v4h4v-4h-4Zm-6 6v4h4v-4H8Z',
  controls: 'M9 6h6c3-2 5 0 6 4 3 10 0 12-5 6H8c-5 6-8 4-5-6 1-4 3-6 6-4ZM6 11h5m-2-2v4m6-1h.1M18 10h.1',
  arrow: 'M3 12h17m-7-7 7 7-7 7',
  back: 'M21 12H4m7 7-7-7 7-7',
  go: 'M7 4l11 8-11 8V4Z',
  cam: 'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
  pause: 'M8 5v14M16 5v14',
  map: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3ZM9 3v15m6-12v15',
  home: 'M3 11l9-8 9 8m-16-1v11h14V10m-9 11v-8h4v8',
  save: 'M4 4h13l3 3v13H4ZM8 4v6h8V4M8 20v-6h8v6',
  reset: 'M3 11a9 9 0 1 1 2 7M3 4v7h7',
  rain: 'M6 14a4 4 0 0 1 0-8 6 6 0 0 1 11 1 4 4 0 0 1 0 8M10 13l-2 5m7-5-3 8m6-3-1 2',
  light: 'M10 7q11-6 11 5t-11 5ZM2 7l5-1m-5 6 5-1m-5 6 5-1',
  location: 'M12 22S4 13 4 9a8 8 0 0 1 16 0c0 5-8 13-8 13Zm3-13a3 3 0 1 0-6 0 3 3 0 1 0 6 0Z',
  car: 'M3 17v-5l2-1 2-6h10l2 6 2 1v5H3ZM5 11h14M5 17v2m14-2v2M6 14h2m8 0h2',
  full: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  clock: 'M12 6v6l4 2m6-2a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
}
export const icon = (name) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="${icons[name] || icons.arrow}"/></svg>`
