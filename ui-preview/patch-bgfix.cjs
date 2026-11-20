const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const before = c.length

// 1) 背景图不再外扩（原来 inset:-12px 会溢出画布）+ 画布裁切
c = c.replace('.uis-bgimg{position:absolute;inset:-12px;z-index:0;pointer-events:none;background-repeat:no-repeat;background-position:center}',
  '.uis-bgimg{position:absolute;inset:0;z-index:0;pointer-events:none;background-repeat:no-repeat;background-position:center;transform-origin:center center}')
if (!c.includes('.uis-canvas{overflow:hidden}')) {
  c = c.replace('var CSS = `', 'var CSS = `\n.uis-canvas{overflow:hidden}')
}

// 2) 点击跳转 5 个按钮等宽排一行
c = c.replace(".uis-mini4{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}",
  ".uis-mini4{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}\n.uis-mini5{display:grid;grid-template-columns:repeat(5,1fr);gap:4px}\n.uis-mini5>div{font-size:10.5px;padding:0 2px;white-space:nowrap}")

// 3) 背景图：加缩放/横向/纵向
c = c.replace("backgroundSize: doc.bgImg.fit === 'tile' ? 'auto' : doc.bgImg.fit === 'center' ? 'contain' : 'cover',",
  "backgroundSize: doc.bgImg.fit === 'tile' ? 'auto' : doc.bgImg.fit === 'center' ? 'contain' : 'cover',\n                            backgroundPosition: (doc.bgImg.px == null ? 50 : doc.bgImg.px) + '% ' + (doc.bgImg.py == null ? 50 : doc.bgImg.py) + '%',\n                            transform: 'scale(' + ((doc.bgImg.scale || 100) / 100) + ')',")

const sl = "            bgImg ? slider('明暗', bgImg.dim || 0, 0, 70, 1, function (v) { docPatch({ bgImg: Object.assign({}, bgImg, { dim: v }) }, 'bgdim') }, '%') : null,\n"
const add = sl +
  "            bgImg ? slider('缩放', bgImg.scale || 100, 50, 200, 5, function (v) { docPatch({ bgImg: Object.assign({}, bgImg, { scale: v }) }, 'bgscale') }, '%') : null,\n" +
  "            bgImg ? slider('左右', bgImg.px == null ? 50 : bgImg.px, 0, 100, 5, function (v) { docPatch({ bgImg: Object.assign({}, bgImg, { px: v }) }, 'bgpx') }, '%') : null,\n" +
  "            bgImg ? slider('上下', bgImg.py == null ? 50 : bgImg.py, 0, 100, 5, function (v) { docPatch({ bgImg: Object.assign({}, bgImg, { py: v }) }, 'bgpy') }, '%') : null,\n"
if (!c.includes(sl)) throw new Error('anchor 明暗 not found')
c = c.replace(sl, add)

// 4) 点击跳转五键改用 uis-mini5
const i = c.indexOf("['modal', '打开弹窗']")
if (i < 0) throw new Error('link seg not found')
const seg = c.lastIndexOf("seg(", i)
const after = c.slice(i, i + 400)
const j = after.indexOf("'uis-mini4'")
if (j < 0) throw new Error('link seg cls not found: ' + after.slice(0, 200))
c = c.slice(0, i) + after.slice(0, j) + "'uis-mini5'" + after.slice(j + 11) + c.slice(i + 400)

fs.writeFileSync(p, c, 'utf8')
console.log('patched', before, '->', c.length)
