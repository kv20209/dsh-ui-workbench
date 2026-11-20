const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const before = c.length

// A. 编辑器：悬停轮廓（未选中也能看出边界）
const hoverRule = '.uis-canvas .uis-el:hover{outline:1px dashed rgba(79,124,255,.55);outline-offset:0}'
if (!c.includes(hoverRule)) c = c.replace('var CSS = `', 'var CSS = `\n' + hoverRule)

// B. 导出成品：交互体验（过渡、悬停/按下反馈、平滑滚动、键盘焦点环、切页淡入）
const anchor = "'.uis-el{z-index:2}\\n' +"
if (!c.includes(anchor)) throw new Error('export anchor missing')
const extra = [
  "'.uis-el{transition:background .15s ease,box-shadow .15s ease,transform .12s ease}\\n' +",
  "'.e-btn{transition:filter .12s ease,transform .12s ease}\\n' +",
  "'.e-btn:hover{filter:brightness(1.07)}\\n' +",
  "'.e-btn:active{transform:translateY(1px)}\\n' +",
  "'.uis-el[data-link-mode]{cursor:pointer}\\n' +",
  "'.uis-el[data-link-mode]:hover{box-shadow:0 6px 18px rgba(47,95,208,.18)}\\n' +",
  "'.uis-el:focus-visible,[data-link-mode]:focus-visible{outline:2px solid #7aa2ff;outline-offset:2px}\\n' +",
  "'.uis-page{animation:uis-pgin .22s ease both}\\n' +",
  "'@keyframes uis-pgin{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}\\n' +",
  "'html{scroll-behavior:smooth}\\n' +"
].join('\n')
if (!c.includes('@keyframes uis-pgin')) c = c.replace(anchor, anchor + '\n' + extra)

// C. 导出成品：让可点击元素可被 Tab 聚焦
const mk = "if (e.style && e.style.link && e.style.link.mode && e.style.link.mode !== 'none') {"
if (c.includes(mk) && !c.includes("data-link-mode'] = lk.mode + '\\' tabindex")) {
  c = c.replace(mk, mk + "\n            tag.setAttribute('tabindex', '0');")
}

fs.writeFileSync(p, c, 'utf8')
console.log('patched', before, '->', c.length, 'pgin:', c.includes('@keyframes uis-pgin'))
