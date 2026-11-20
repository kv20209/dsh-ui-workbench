import fs from 'node:fs'
const F = 'ui-preview/shot-v11p.mjs'
let s = fs.readFileSync(F, 'utf8')
const a = `await send('Page.navigate', { url: BASE + '/?t=' + Date.now() })
await sleep(4500)`
const b = `await send('Page.navigate', { url: BASE + '/?t=' + Date.now() })
await sleep(4500)
if (process.env.RESET_DOC === '1') {
  await evalJs("(() => { try { localStorage.clear(); sessionStorage.clear(); } catch (e) {} ; return 'cleared' })()")
  await send('Page.reload', { ignoreCache: true })
  await sleep(4500)
  console.log('reset doc:', await evalJs("(() => { try { return Object.keys(localStorage).join(',') } catch (e) { return 'n/a' } })()"))
}`
if (s.split(a).length - 1 !== 1) throw new Error('anchor missing')
s = s.replace(a, b)
fs.writeFileSync(F, s, 'utf8')
console.log('reset hook added')
