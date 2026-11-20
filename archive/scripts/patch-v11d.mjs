import fs from "node:fs"
const p = "plugin/client.js"
let s = fs.readFileSync(p, "utf8")
const rep = (a, b) => { if (!s.includes(a)) throw new Error("missing: " + a.slice(0, 90)); s = s.replace(a, b) }

// 导出：元素写触发次数
rep("        if (lk.blank) node.setAttribute('data-link-blank', '1')", [
  "        if (lk.blank) node.setAttribute('data-link-blank', '1')",
  "        if (lk.on === 'clicks') {",
  "          node.setAttribute('data-link-on', 'clicks')",
  "          node.setAttribute('data-link-n', String(lk.n || 3))",
  "        }",
].join("\n"))

// 导出：页面写自动跳转
rep("'<section class=\"uis-page\" data-page=\"' + s.page.id + '\" style=\"display:' + display + '\">' +",
    "'<section class=\"uis-page\" data-page=\"' + s.page.id + '\" data-auto-sec=\"' + (((s.page.auto || {}).sec) || 0) + '\" data-auto-to=\"' + (((s.page.auto || {}).to) || '') + '\" style=\"display:' + display + '\">' +")

// 整块替换 EXPORT_JS
const lines = s.split("\n")
const start = lines.findIndex((l) => l.includes("var EXPORT_JS = ["))
if (start < 0) throw new Error("no EXPORT_JS")
let end = -1
for (let i = start + 1; i < lines.length; i++) if (lines[i].includes("].join('\\n')")) { end = i; break }
if (end < 0) throw new Error("no end")
const block = [
  "    var EXPORT_JS = [",
  "      '(function(){',",
  "      '  var autoTimer=0;',",
  "      '  var hit={};',",
  "      '  function show(id){',",
  "      \"    var list=document.querySelectorAll('.uis-page');\",",
  "      \"    for(var i=0;i<list.length;i++){list[i].style.display=list[i].getAttribute('data-page')===id?'flex':'none'}\",",
  "      '    clearTimeout(autoTimer);',",
  "      \"    var sec=document.querySelector('[data-page=\\\"'+id+'\\\"]');\",",
  "      '    if(!sec)return;',",
  "      \"    var s=parseInt(sec.getAttribute('data-auto-sec')||'0',10)||0;\",",
  "      \"    var to=sec.getAttribute('data-auto-to')||'';\",",
  "      '    if(s>0&&to){autoTimer=setTimeout(function(){show(to)},s*1000)}',",
  "      '  }',",
  "      \"  document.addEventListener('click',function(e){\",",
  "      \"    var n=e.target;while(n&&n!==document.body&&!n.getAttribute('data-link-mode')){n=n.parentElement}\",",
  "      '    if(!n||n===document.body||!n.getAttribute)return;',",
  "      \"    var mode=n.getAttribute('data-link-mode');var t=n.getAttribute('data-link-target')||'';\",",
  "      '    if(!mode||mode===\\'none\\')return;',",
  "      '    e.preventDefault();',",
  "      \"    if(n.getAttribute('data-link-on')==='clicks'){\",",
  "      \"      var need=parseInt(n.getAttribute('data-link-n')||'3',10)||3;\",",
  "      \"      var k=n.getAttribute('data-el')||'x';hit[k]=(hit[k]||0)+1;\",",
  "      '      if(hit[k]<need)return;',",
  "      '    }',",
  "      \"    if(mode==='page'&&t)show(t);\",",
  "      \"    else if(mode==='url'&&t)window.open(t,n.getAttribute('data-link-blank')==='1'?'_blank':'_self');\",",
  "      \"    else if(mode==='scroll'&&t){var el=document.querySelector('[data-el=\\\"'+t+'\\\"]');if(el)el.scrollIntoView({behavior:'smooth',block:'center'})}\",",
  "      '  });',",
  "      \"  (function(){var ps=document.querySelectorAll('.uis-page');for(var i=0;i<ps.length;i++){if(ps[i].style.display==='flex'){show(ps[i].getAttribute('data-page'));break}}})();\",",
  "      '})();',",
  "    ].join('\\n')",
]
lines.splice(start, end - start + 1, ...block)
s = lines.join("\n")
fs.writeFileSync(p, s, "utf8")
console.log("v11c done", s.length)
