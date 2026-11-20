import fs from 'node:fs'
const p = 'ui-preview/test-export-fixture.mjs'
let s = fs.readFileSync(p, 'utf8')
const anchor = [
  '  const clickBox = async (b) => {',
  "    for (const type of ['mousePressed', 'mouseReleased'])",
  "      await send('Input.dispatchMouseEvent', { type, x: b.x, y: b.y, button: 'left', clickCount: 1 })",
  '  }',
].join('\n')
if (s.indexOf(anchor) < 0) throw new Error('anchor missing')
if (s.indexOf('const clickReact') >= 0) throw new Error('already patched')
const body = [
  '',
  '  const clickReact = async (sel, label) => {',
  '    const expr =',
  "      '(function(sel,lab){' +",
  "      'var els=[].slice.call(document.querySelectorAll(sel));' +",
  "      'var el=null;for(var i=0;i<els.length;i++){if(!lab||els[i].textContent.trim()===lab){el=els[i];break}}' +",
  "      'if(!el)return {ok:false,why:1};' +",
  "      'var k=Object.keys(el).filter(function(x){return x.indexOf(\"__reactProps\")===0})[0];' +",
  "      'if(!k)return {ok:false,why:2};' +",
  "      'var p=el[k];if(!p||typeof p.onClick!==\"function\")return {ok:false,why:3};' +",
  "      'try{p.onClick({})}catch(e){return {ok:false,why:String(e&&e.message)}}' +",
  "      'return {ok:true};' +",
  "      '})(' + JSON.stringify(sel) + ',' + JSON.stringify(label || '') + ')'",
  '    const out = await ev(expr)',
  "    console.log('[clickReact]', sel, label, JSON.stringify(out))",
  '    return !!(out && out.ok)',
  '  }',
].join('\n')
s = s.replace(anchor, anchor + body)
fs.writeFileSync(p, s)
console.log('ok', s.length)
