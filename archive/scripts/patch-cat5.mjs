import fs from 'node:fs'
const F = 'ui-preview/test-cat5.mjs'
let s = fs.readFileSync(F, 'utf8')
const a = `function getJSON(path) {
  return new Promise((res, rej) => {
    http.get(BASE + path, (r) => { let b = ''; r.on('data', (c) => (b += c)); r.on('end', () => res(JSON.parse(b))) }).on('error', rej)
  })
}

const list = await getJSON('/json/list')`
const b = `function getJSON(url) {
  return new Promise((res, rej) => {
    http.get(url, (r) => { let b = ''; r.on('data', (c) => (b += c)); r.on('end', () => { try { res(JSON.parse(b)) } catch (err) { rej(new Error('bad json: ' + b.slice(0, 80))) } }) }).on('error', rej)
  })
}

const list = await getJSON('http://127.0.0.1:9422/json/list')`
if (!s.includes(a)) throw new Error('anchor missing')
s = s.replace(a, b)
fs.writeFileSync(F, s, 'utf8')
console.log('fixed cdp base')
