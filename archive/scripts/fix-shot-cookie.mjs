import fs from 'node:fs'
const F = 'ui-preview/shot-v11p.mjs'
let s = fs.readFileSync(F, 'utf8')
const a = "await send('Network.setCookie', { name: cookie.name, value: cookie.value, domain: '127.0.0.1', path: '/', httpOnly: true })"
const b = "await send('Network.setCookie', { name: cookie.name, value: cookie.value, url: cookie.url || (BASE + '/'), path: '/', httpOnly: true })"
if (!s.includes(a)) throw new Error('anchor missing')
s = s.replace(a, b)
// 打印自检信息
s = s.replace("console.log('open panel:'", "console.log('page:', await evalJs('({ title: document.title, href: location.href, text: document.body.innerText.slice(0,120) })'))\nconsole.log('open panel:'")
fs.writeFileSync(F, s, 'utf8')
console.log('patched cookie + probe')
