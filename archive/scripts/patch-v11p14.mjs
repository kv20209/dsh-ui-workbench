import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
let n = 0
const rep = (a, b) => {
  const c = s.split(a).length - 1
  if (c !== 1) throw new Error('anchor x' + c + ': ' + a.slice(0, 90))
  s = s.replace(a, b); n++
}

// ① pagesHtml：section 永远带 data-page，弹窗再额外带 data-modal
rep(
  `var tag = isModal ? ' data-modal="' + s.page.id + '"' : ' data-page="' + s.page.id + '"'`,
  `var tag = ' data-page="' + s.page.id + '"' + (isModal ? ' data-modal="' + s.page.id + '"' : '')`,
)

// ② 导出运行时 openModal 双向兜底（源码是单引号转义串）
rep(
  String.raw`'    var sec=document.querySelector(\'[data-modal="\'+id+\'"]\');',`,
  String.raw`'    var sec=document.querySelector(\'[data-modal="\'+id+\'"]\')||document.querySelector(\'[data-page="\'+id+\'"]\');',`,
)

// ③ 规范.json 的 pages 带上 modal 标记
rep(
  `pages: synced.pages.map(function (p) { return { id: p.id, name: p.name, w: p.w, h: p.h, elements: (p.els || []).length } })`,
  `pages: synced.pages.map(function (p) { return { id: p.id, name: p.name, w: p.w, h: p.h, modal: !!p.modal, elements: (p.els || []).length } })`,
)

fs.writeFileSync(F, s, 'utf8')
console.log('patched', n, 'edits; size', s.length)
