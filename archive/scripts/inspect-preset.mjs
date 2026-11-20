import fs from 'node:fs'
const t = fs.readFileSync('plugin/client.js', 'utf8')
const lines = t.split('\n')

function show(label, re, ctx = 3) {
  console.log('\n=== ' + label)
  lines.forEach((l, i) => {
    if (re.test(l)) {
      for (let k = Math.max(0, i - ctx); k <= Math.min(lines.length - 1, i + ctx); k++) {
        console.log((k + 1) + ': ' + lines[k])
      }
      console.log('---')
    }
  })
}

show('preset dispatch', /kind === 'preset'|preset:|\['preset'/, 6)
show('uis-sub css', /\.uis-sub/, 1)
show('layer other pages filter', /其他页面/, 3)
show('badge fn', /function badge\(/, 12)
