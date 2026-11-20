import fs from 'node:fs'
const F = 'ui-preview/probe-cat-save.mjs'
let s = fs.readFileSync(F, 'utf8')
const anchor = `const rb = await ev(`
const dump = `const dumpBind = await ev(\`(function(){
  var out=[];
  document.querySelectorAll('*').forEach(function(n){
    var t=(n.textContent||'').trim();
    if(t==='绑定成一个整体'||t==='绑定'){
      var r=n.getBoundingClientRect();
      out.push({tag:n.tagName,cls:n.className,left:Math.round(r.left),top:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height),t:t.slice(0,10)});
    }
  });
  return out.slice(0,12);
})()\`)
console.log('bind candidates', JSON.stringify(dumpBind))

`
if (!s.includes('bind candidates')) s = s.replace(anchor, dump + anchor)
fs.writeFileSync(F, s, 'utf8')
console.log('dump added')
