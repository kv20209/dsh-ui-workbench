const fs = require('fs')
const P = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(P, 'utf8').replace(/\r\n/g, '\n')
fs.writeFileSync(P + '.bak-gm', c, 'utf8')
const must = (cond, msg) => { if (!cond) throw new Error(msg) }

// 1) module-level helpers next to AI_DEF
const anchor1 = `var AI_DEF = { url: 'http://127.0.0.1:11434/v1', model: 'qwen2.5', key: '' }`
must(c.includes(anchor1), 'AI_DEF missing')
c = c.replace(anchor1, anchor1 + `
var GEN_LABEL = { auto: '自动（DSH→本机→在线）', dsh: 'DSH 模型', local: '本机免费', api: '在线 API' }
function genMode() { try { return localStorage.getItem('dsh-ui-studio:genmode:v1') || 'auto' } catch (e) { return 'auto' } }
function probeLocal() {
  var bases = ['http://127.0.0.1:11434/v1', 'http://127.0.0.1:1234/v1', 'http://127.0.0.1:8080/v1']
  function one(u) {
    return new Promise(function (res) {
      var t = setTimeout(function () { res('') }, 1200)
      fetch(u + '/models').then(function (r) { clearTimeout(t); res(r && r.ok ? u : '') }).catch(function () { clearTimeout(t); res('') })
    })
  }
  return bases.reduce(function (p, u) {
    return p.then(function (hit) { return hit ? hit : one(u) })
  }, Promise.resolve(''))
}`)

// 2) CSS
const cssAnchor = `.uis-pbtn{`
must(c.includes(cssAnchor), 'pbtn css missing')
c = c.replace(cssAnchor, `.uis-gm{border:1px solid #2a3446;border-radius:9px;background:#1b2230;margin:0 0 8px}
.uis-gm-h{display:flex;align-items:center;gap:6px;height:30px;padding:0 8px;font-size:11px;color:#8f9bb0;cursor:pointer}
.uis-gm-h b{color:#cfe0ff;font-weight:600}
.uis-gm-h .ar{margin-left:auto;color:#6c778a}
.uis-gm[open] .ar,.uis-gm.open .ar{transform:rotate(180deg)}
.uis-gm-b{display:none;padding:2px 6px 6px}
.uis-gm.open .uis-gm-b{display:block}
.uis-gm-o{display:flex;align-items:baseline;gap:6px;height:26px;line-height:26px;padding:0 6px;border-radius:6px;font-size:11px;color:#aeb8c8;cursor:pointer}
.uis-gm-o span{color:#6c778a;font-size:10px}
.uis-gm-o:hover{background:#222b3a;color:#e7eaf2}
.uis-gm-o.on{background:rgba(79,124,255,.16);color:#cfe0ff}
.uis-pbtn{`)

// 3) markup block before generate button
const btnLine = `'<button class="uis-pbtn" data-gen="go">生成新画布</button>',`
must(c.includes(btnLine), 'gen button missing')
c = c.replace(btnLine, `'<div class="uis-gm" data-gm-root="1">' +
'<div class="uis-gm-h" data-gm-toggle="1">生成方式：<b>' + (GEN_LABEL[genMode()] || genMode()) + '</b><span class="ar">▾</span></div>' +
'<div class="uis-gm-b">' +
'<div class="uis-gm-o' + (genMode() === 'auto' ? ' on' : '') + '" data-gm="auto">自动<span>DSH 额度不可用时自动换免费</span></div>' +
'<div class="uis-gm-o' + (genMode() === 'dsh' ? ' on' : '') + '" data-gm="dsh">DSH 模型<span>待接通，会消耗额度</span></div>' +
'<div class="uis-gm-o' + (genMode() === 'local' ? ' on' : '') + '" data-gm="local">本机免费<span>自动探测 ollama / LM Studio</span></div>' +
'<div class="uis-gm-o' + (genMode() === 'api' ? ' on' : '') + '" data-gm="api">在线 API<span>用下面接口设置里的地址与 Key</span></div>' +
'</div></div>' +
` + btnLine)

// 4) click handling
const genBlock = `var gen = event.target.closest ? event.target.closest('[data-gen]') : null
if (gen) {
  event.stopPropagation()
  var gmode = gen.getAttribute('data-gen')
  runGen()
  return
}`
must(c.includes(genBlock), 'gen handler missing')
c = c.replace(genBlock, genBlock + `
var gmTgl = event.target.closest ? event.target.closest('[data-gm-toggle]') : null
if (gmTgl) {
  event.stopPropagation()
  var gmRoot = gmTgl.closest('.uis-gm')
  if (gmRoot) gmRoot.classList.toggle('open')
  return
}
var gmPick = event.target.closest ? event.target.closest('[data-gm]') : null
if (gmPick) {
  event.stopPropagation()
  var gmVal = gmPick.getAttribute('data-gm')
  try { localStorage.setItem('dsh-ui-studio:genmode:v1', gmVal) } catch (e) {}
  var gmBox = gmPick.closest('.uis-gm')
  if (gmBox) {
    Array.prototype.forEach.call(gmBox.querySelectorAll('.uis-gm-o'), function (n) { n.classList.toggle('on', n === gmPick) })
    var lb = gmBox.querySelector('.uis-gm-h b')
    if (lb) lb.textContent = GEN_LABEL[gmVal] || gmVal
    gmBox.classList.add('open')
  }
  tip('生成方式已切换为「' + (GEN_LABEL[gmVal] || gmVal) + '」')
  return
}`)

// 5) runGen head: mode-aware
const rgHead = `  var d = docRef.current
  var cfg = aiCfg()
  if (!cfg.url || !cfg.model) { tip('先在下面填接口地址和模型名，再点「保存接口设置」'); return }
  tip('正在调用外部 AI 生成，稍等…')
  fetch('/dsh-ui-studio/ai', {`
must(c.includes(rgHead), 'runGen head missing')
c = c.replace(rgHead, `  var d = docRef.current
  var gmode = genMode()
  if (gmode === 'dsh') { tip('DSH 模型通道正在接通（下一版）：先切「本机免费」或「在线 API」'); return }
  var cfg = aiCfg()
  probeLocal().then(function (localBase) {
  if ((gmode === 'auto' || gmode === 'local') && localBase) {
    cfg = Object.assign({}, cfg, { url: localBase, model: cfg.model || 'qwen2.5', key: '' })
    tip('已自动改用本机免费服务（' + localBase + '）')
  } else if (gmode === 'local' && !localBase) {
    tip('没探测到本机免费服务（ollama 11434 / LM Studio 1234 / 8080）'); return
  } else if (gmode === 'auto') {
    tip('DSH 通道待接通、本机也没有免费服务：请在「接口设置」填在线 API'); return
  }
  if (!cfg.url || !cfg.model) { tip('先在「接口设置」里填接口地址和模型名，再点保存'); return }
  fetch('/dsh-ui-studio/ai', {`)

// 6) runGen tail: close the probe .then
const rgTail = `    .catch(function (err) { tip('生成失败：' + String((err && err.message) || err)) })
}`
must(c.includes(rgTail), 'runGen tail missing')
c = c.replace(rgTail, `    .catch(function (err) { tip('生成失败：' + String((err && err.message) || err)) })
  })
}`)

fs.writeFileSync(P, c, 'utf8')
console.log('gen-mode patched')
