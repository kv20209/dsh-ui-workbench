import fs from 'node:fs'

const src = fs.readFileSync('ui-preview/test-export-fixture.mjs', 'utf8')
let s = src

function once(needle, repl) {
  if (s.split(needle).length - 1 !== 1) throw new Error('anchor: ' + needle.slice(0, 50))
  s = s.replace(needle, repl)
}

once(
  "style: { size: 14 }, props: { text: '第一行文字\\n第二行文字' } },",
  "style: { size: 14, anim: 'fadeUp', animDur: 700, animDelay: 120, animClick: true }, props: { text: '第一行文字\\n第二行文字' } },",
)

once(
  "els: [{ id: 't2', kind: 'text', name: '第二页文字', x: 40, y: 40, w: 300, h: 26, style: {}, props: { text: '这是第二页的内容' } }],",
  [
    'els: [',
    "        { id: 't2', kind: 'text', name: '第二页文字', x: 40, y: 40, w: 300, h: 26, style: {}, props: { text: '这是第二页的内容' } },",
    "        { id: 'b3', kind: 'button', name: '回第一页', x: 40, y: 90, w: 120, h: 32, style: { link: { mode: 'page', page: 'p1' } }, props: { text: '回第一页' } },",
    '      ],',
  ].join('\n'),
)

const marker = "await c.shot('75-v11-export-page2.png')"
const cut = s.indexOf(marker)
if (cut < 0) throw new Error('marker missing')
s = s.slice(0, cut + marker.length)

s += `
await sleep(300)

// ---- animation export checks ----
const html = fs.readFileSync(dir + '\\\\index.html', 'utf8')
console.log('keyframes fadeUp:', html.indexOf('@keyframes uis-fadeUp') >= 0, '| total kf:', (html.match(/@keyframes uis-/g) || []).length)
const t1tag = (html.match(/<div class="uis-el"[^>]*data-el="t1"[^>]*>/) || [''])[0]
console.log('t1 anim name:', /animation-name:\\s*uis-fadeUp/.test(t1tag), '| dur:', /animation-duration:\\s*700ms/.test(t1tag), '| delay:', /animation-delay:\\s*120ms/.test(t1tag))
console.log('t1 attrs:', /data-anim-enter="1"/.test(t1tag), /data-anim-click="1"/.test(t1tag))

await c.nav(url)
await c.send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 780, deviceScaleFactor: 1, mobile: false })
await sleep(500)
await c.clickBox(await c.rect('[data-el="b2"]'))
await sleep(400)
await c.clickBox(await c.rect('[data-el="b3"]'))
await sleep(90)
console.log('replay currentTime:', await c.ev("(function(){var e=document.querySelector('[data-el=\\"t1\\"]');var as=e.getAnimations();return as.length?Math.round(as[0].currentTime):-1})()"))
await c.shot('78-v11-export-anim.png')

await c.clickBox(await c.rect('[data-el="t1"]'))
await sleep(120)
console.log('click replay:', await c.ev("(function(){var e=document.querySelector('[data-el=\\"t1\\"]');var as=e.getAnimations();return {n:getComputedStyle(e).animationName,t:as.length?Math.round(as[0].currentTime):-1}})()"))
c.ws.close()
process.exit(0)
`

fs.writeFileSync('ui-preview/test-export-anim.mjs', s)
console.log('written', s.length)
