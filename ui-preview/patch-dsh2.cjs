const fs=require('fs')
const p='C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n')
const NL='String.fromCharCode(10)'
const dshFn=`function dshGen(text, d, onFail) {
  fetch('/dsh-ui-studio/ai-dsh', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ prompt: text, w: (d && d.w) || 900, h: (d && d.h) || 640 }),
  })
    .then(function (r) { return r.json() })
    .then(function (res) {
      if (!res || !res.ok) { onFail((res && res.message) || 'DSH 通道没有返回结果'); return }
      var els = (res.els || []).map(function (e, i) {
        return Object.assign({}, e, { id: 'g' + Date.now().toString(36) + i, props: e.props || {}, style: e.style || {} })
      })
      if (!els.length) { onFail('DSH 返回了空画布'); return }
      addPage()
      setTimeout(function () {
        layerMutate(function (list) { return list.concat(els) })
        tip('已用 DSH 生成 ' + els.length + ' 个元素（可继续拖改）')
      }, 260)
    })
    .catch(function (e) { onFail((e && e.message) || 'DSH 请求失败') })
}

function runGen() {`
if(!c.includes('function runGen() {')) throw new Error('runGen anchor missing')
c=c.replace('function runGen() {', dshFn)

const oldGuard=`  if (gmode === 'dsh') { tip('DSH 模型通道正在接通（下一版）：先切「本机免费」或「在线 API」'); return }`
const newGuard=`  var forceLocal = window.__genForceLocal === true
  window.__genForceLocal = false
  if ((gmode === 'dsh' || gmode === 'auto') && !forceLocal) {
    tip(gmode === 'auto' ? '正在用 DSH 模型生成…' : '正在用 DSH 模型生成…')
    dshGen(text, d, function (msg) {
      if (gmode === 'dsh') { tip('DSH 生成失败：' + msg); return }
      window.__genForceLocal = true
      tip('DSH 不可用（' + msg + '）；已改用本机/在线通道')
      runGen()
    })
    return
  }`
if(!c.includes(oldGuard)) throw new Error('guard missing')
c=c.replace(oldGuard,newGuard)

c=c.replace("else if (gmode === 'auto') {`n    tip('DSH 通道待接通、本机也没有免费服务：请在「接口设置」填在线 API'); return`n  }".replace(/`n/g,'\n'),
"' else if (gmode === 'auto') {\n    tip('本机没有免费服务、DSH 也不可用：请在「接口设置」填在线 API'); return\n  }".replace(/^'/,''))

fs.writeFileSync(p,c,'utf8')
console.log('client wired')
