import { readFileSync, writeFileSync } from 'node:fs'
const read = (name) => readFileSync('dist/' + name, 'utf8')
let html = read('index.html')
const script = html.match(/<script [^>]*src="\.\/([^"]+)"[^>]*><\/script>/)
if (!script) throw Error('Missing Vite entry point')
const code = read(script[1]).replaceAll('</script', '<\\/script')
html = html
  .replace(script[0], '')
  .replace(/<link [^>]*href="\.\/([^"]+\.css)"[^>]*>/g, (_, href) => '<style>' + read(href) + '</style>')
html = html.replace('</body>', () => '<script type="module">' + code + '</script></body>')
const notices = read('THIRD-PARTY.txt').replaceAll('-->', '-- >')
writeFileSync('dist/Play.html', html + '\n<!--\n' + notices + '\n-->')
console.log('Single-file edition: dist/Play.html')
