import fs from 'node:fs'
const s = fs.readFileSync('plugin/client.js', 'utf8')
for (const pat of ['useEffect', 'useRef', 'useState']) {
  const i = s.indexOf(pat)
  console.log('---', pat, i)
  if (i > 0) console.log(s.slice(Math.max(0, i - 200), i + 200))
}
