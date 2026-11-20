const fs=require('fs')
const p='C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n')
c=c.replace(`            (doc.pages || []).filter(function (p) { return !p.modal }).map(function (p) {`,
`            (doc.pages || []).map(function (p) {`)
c=c.replace(`                  className: 'uis-pagetab' + (p.id === doc.pageId ? ' on' : ''),`,
`                  className: 'uis-pagetab' + (p.modal ? ' modal' : '') + (p.id === doc.pageId ? ' on' : ''),`)
c=c.replace(`                [
                  p.name || '画布',`,
`                [
                  (p.modal ? '▣ ' : '') + (p.name || '画布'),`)
if(!c.includes('.uis-pagetab.modal{')){
  c=c.replace(`.uis-modalbanner{`,`.uis-pagetab.modal{border-style:dashed;border-color:#6b4dff;color:#c9bcff}
.uis-pagetab.modal.on{background:#2a2350;border-style:solid}
.uis-modalbanner{`)
}
fs.writeFileSync(p,c,'utf8');console.log('modal tabs added')
