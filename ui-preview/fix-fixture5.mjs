import fs from 'node:fs'
const p = 'ui-preview/test-export-fixture.mjs'
let s = fs.readFileSync(p, 'utf8')
if (s.indexOf('Emulation.setDeviceMetricsOverride') >= 0 && s.indexOf("await c.nav(url)\nawait c.send('Emulation.setDeviceMetricsOverride'") >= 0) {
  throw new Error('already patched')
}
const a = "await c.nav(url)\n"
const b =
  "await c.nav(url)\n" +
  "await c.send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 780, deviceScaleFactor: 1, mobile: false })\n" +
  'await sleep(400)\n'
if (s.indexOf(a) < 0) throw new Error('anchor missing')
s = s.replace(a, b)
fs.writeFileSync(p, s)
console.log('ok', s.length)
