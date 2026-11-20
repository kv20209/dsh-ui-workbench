import fs from "node:fs"
const p = "plugin/client.js"
let s = fs.readFileSync(p, "utf8")
const rep = (a, b) => { if (!s.includes(a)) throw new Error("missing: " + a.slice(0, 90)); s = s.replace(a, b) }

// 4) 导出：元素写入触发次数属性
rep("        if (lk.blank) node.setAttribute('data-link-blank', '1')", [
  "        if (lk.blank) node.setAttribute('data-link-blank', '1')",
  "        if (lk.on === 'clicks') {",
  "          node.setAttribute('data-link-on', 'clicks')",
  "          node.setAttribute('data-link-n', String(lk.n || 3))",
  "        }",
].join("\n"))

// 5) 导出：页面 section 写入自动跳转属性
rep("            '<section class=\"uis-page\" data-page=\"' + s.page.id + '\" style=\"display:' + display + '\">' +", [
  "            '<section class=\"uis-page\" data-page=\"' + s.page.id + '\" data-auto-sec=\"' + (((s.page.auto || {}).sec) || 0) + '\" data-auto-to=\"' + (((s.page.auto || {}).to) || '') + '\" style=\"display:' + display + '\">' +",
].join("\n"))

// 6) 导出运行时：累计点击 + 进入 N 秒自动跳
rep("      \"  function show(id){\",\n      \"    var list=document.querySelectorAll('.uis-page');\",\n      \"    for(var i=0;i<list.length;i++){list[i].style.display=list[i].getAttribute('data-page')===id?'flex':'none'}\",\n      '  }',", [
  "      '  var autoTimer=0;',",
  "      \"  function show(id){\",",
  "      \"    var list=document.querySelectorAll('.uis-page');\",",
  "      \"    for(var i=0;i<list.length;i++){list[i].style.display=list[i].getAttribute('data-page')===id?'flex':'none'}\",",
  "      '    clearTimeout(autoTimer);',",
  "      \"    var sec=document.querySelector('[data-page=\\\"'+id+'\\\"]');\",",
  "      '    if(!sec)return;',",
  "      \"    var s=parseInt(sec.getAttribute('data-auto-sec')||'0',10)||0;\",",
  "      \"    var to=sec.getAttribute('data-auto-to')||'';\",",
  "      '    if(s>0&&to){autoTimer=setTimeout(function(){show(to)},s*1000)}',",
  "      '  }',",
].join("\n"))

rep("      \"    e.preventDefault();\",\n      \"    if(mode==='page'&&t)show(t);\",", [
  "      '    e.preventDefault();',",
  "      \"    if(n.getAttribute('data-link-on')==='clicks'){\",",
  "      \"      var need=parseInt(n.getAttribute('data-link-n')||'3',10)||3;\",",
  "      \"      var k=n.getAttribute('data-el')||'x';hit[k]=(hit[k]||0)+1;\",",
  "      '      if(hit[k]<need)return;',",
  "      '    }',",
  "      \"    if(mode==='page'&&t)show(t);\",",
].join("\n"))

rep("      \"  document.addEventListener('click',function(e){\",", [
  "      '  var hit={};',",
  "      \"  document.addEventListener('click',function(e){\",",
].join("\n"))

// 7) 打开导出页时按当前页启动一次（让「进入 N 秒」立刻计时）
rep("      \"    else if(mode==='scroll'&&t){var el=document.querySelector('[data-el=\\\"'+t+'\\\"]');if(el)el.scrollIntoView({behavior:'smooth',block:'center'})}\",\n      '  });',\n      \"})();\",", [
  "      \"    else if(mode==='scroll'&&t){var el=document.querySelector('[data-el=\\\"'+t+'\\\"]');if(el)el.scrollIntoView({behavior:'smooth',block:'center'})}\",",
  "      '  });',",
  "      \"  (function(){var ps=document.querySelectorAll('.uis-page');for(var i=0;i<ps.length;i++){if(ps[i].style.display==='flex'){show(ps[i].getAttribute('data-page'));break}}})();\",",
  "      \"})();\",",
].join("\n"))

fs.writeFileSync(p, s, "utf8")
console.log("v11b part2 ok", s.length)
