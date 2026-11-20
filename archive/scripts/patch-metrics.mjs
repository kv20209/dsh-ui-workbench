import fs from 'node:fs'
const F = 'ui-preview/test-mine-preset.mjs'
let s = fs.readFileSync(F, 'utf8')
if (!s.includes('setDeviceMetricsOverride')) {
  const a = "await send('Page.enable')"
  const b = "await send('Page.enable')\nawait send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })"
  if (!s.includes(a)) throw new Error('anchor missing')
  s = s.replace(a, b)
  fs.writeFileSync(F, s, 'utf8')
}
console.log('metrics ok:', s.includes('setDeviceMetricsOverride'))
