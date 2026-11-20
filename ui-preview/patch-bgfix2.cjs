const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const before = c.length

c = c.replace('.uis-bgimg{position:absolute;inset:-12px;z-index:0;pointer-events:none;background-repeat:no-repeat;background-position:center}',
  '.uis-bgimg{position:absolute;inset:0;z-index:0;pointer-events:none;background-repeat:no-repeat;background-position:center;transform-origin:center center}')
if (!c.includes('.uis-canvas{overflow:hidden}')) c = c.replace('var CSS = `', 'var CSS = `\n.uis-canvas{overflow:hidden}')
if (!c.includes('.uis-seg:has(> div:nth-child(5))')) {
  c = c.replace('.uis-seg{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}',
    '.uis-seg{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}\n.uis-seg:has(> div:nth-child(5)):not(:has(> div:nth-child(6))){grid-template-columns:repeat(5,1fr)}\n.uis-seg>div{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}')
}

c = c.replace("backgroundSize: doc.bgImg.fit === 'tile' ? 'auto' : doc.bgImg.fit === 'center' ? 'contain' : 'cover',",
  "backgroundSize: doc.bgImg.fit === 'tile' ? 'auto' : doc.bgImg.fit === 'center' ? 'contain' : 'cover',\n                            backgroundPosition: (doc.bgImg.px == null ? 50 : doc.bgImg.px) + '% ' + (doc.bgImg.py == null ? 50 : doc.bgImg.py) + '%',\n                            transform: 'scale(' + ((doc.bgImg.scale || 100) / 100) + ')',")

const sl = "            bgImg ? slider('明暗', bgImg.dim || 0, 0, 70, 1, function (v) { docPatch({ bgImg: Object.assign({}, bgImg, { dim: v }) }, 'bgdim') }, '%') : null,\n"
if (!c.includes(sl)) throw new Error('anchor 明暗 not found')
if (!c.includes("slider('缩放'")) {
  c = c.replace(sl, sl +
    "            bgImg ? slider('缩放', bgImg.scale || 100, 50, 200, 5, function (v) { docPatch({ bgImg: Object.assign({}, bgImg, { scale: v }) }, 'bgscale') }, '%') : null,\n" +
    "            bgImg ? slider('左右', bgImg.px == null ? 50 : bgImg.px, 0, 100, 5, function (v) { docPatch({ bgImg: Object.assign({}, bgImg, { px: v }) }, 'bgpx') }, '%') : null,\n" +
    "            bgImg ? slider('上下', bgImg.py == null ? 50 : bgImg.py, 0, 100, 5, function (v) { docPatch({ bgImg: Object.assign({}, bgImg, { py: v }) }, 'bgpy') }, '%') : null,\n")
}
fs.writeFileSync(p, c, 'utf8')
console.log('patched', before, '->', c.length)
