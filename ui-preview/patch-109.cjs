const fs=require('fs')
let c=fs.readFileSync('client.js','utf8').replace(/\r\n/g,'\n')
if(!c.includes('__rightKeyed')){
 c=c.replace(`      h('div', { className: 'uis-right' }, right),`,`      h('div', { className: 'uis-right' }, (function () {
        var pk = selected ? 'el-' + selected.id : 'doc'
        return right.map(function (el, i) { return React.cloneElement(el, { key: pk + '-' + i + '-' + (el.key || 's') }) })
      })()),`)
}
fs.writeFileSync('client.js',c,'utf8')
const j=fs.readFileSync('package.json','utf8').replace('"version": "1.0.8"','"version": "1.0.9"');fs.writeFileSync('package.json',j,'utf8')
console.log('keyed ok')
