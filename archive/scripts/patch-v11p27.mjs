import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
const a = `        var timer = setInterval(function () { if (!host) attach() }, 500)`
const b = `        var timer = setInterval(function () {
          if (!host || !host.isConnected) attach()
          else sync()
        }, 500)`
if (s.split(a).length - 1 !== 1) throw new Error('anchor')
s = s.replace(a, b)
fs.writeFileSync(F, s, 'utf8')
console.log('ok size', s.length)
