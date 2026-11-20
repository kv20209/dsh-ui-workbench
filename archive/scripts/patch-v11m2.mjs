import fs from 'node:fs'
let s = fs.readFileSync('plugin/client.js', 'utf8')
let n = 0
function rep(a, b) {
  const c = s.split(a).length - 1
  if (c !== 1) throw new Error('anchor x' + c + ': ' + a.slice(0, 70))
  s = s.replace(a, b); n++
}

// 1) 点击跳转：加「打开弹窗」
rep(
  `                [['none', '无'], ['page', '切画布'], ['url', '开网址'], ['scroll', '滚动到']],
                mode,`,
  `                [['none', '无'], ['page', '切画布'], ['modal', '打开弹窗'], ['url', '开网址'], ['scroll', '滚动到']],
                mode,`,
)
rep(
  `                  } else if (v === 'url') stylePatch({ link: Object.assign({}, lk, { mode: 'url', url: lk.url || 'https://' }) }, 'lk')`,
  `                  } else if (v === 'modal') {
                    var __mods = pages.filter(function (p) { return p.modal })
                    stylePatch({ link: Object.assign({}, lk, { mode: 'modal', modal: lk.modal || (__mods[0] && __mods[0].id) || '' }) }, 'lk')
                  } else if (v === 'url') stylePatch({ link: Object.assign({}, lk, { mode: 'url', url: lk.url || 'https://' }) }, 'lk')`,
)
rep(
  `              mode === 'url'
                ? h('input', {`,
  `              mode === 'modal'
                ? (function () {
                    var __mods2 = pages.filter(function (p) { return p.modal })
                    if (!__mods2.length) return h('div', { className: 'uis-note', style: { marginTop: '8px' } }, '还没有弹窗，点顶栏「＋ 新建弹窗」先做一个')
                    return h(
                      'select',
                      {
                        className: 'uis-sel',
                        value: lk.modal || '',
                        onChange: function (event) { stylePatch({ link: Object.assign({}, lk, { modal: event.target.value }) }, 'lk') },
                      },
                      __mods2.map(function (p) {
                        return h('option', { key: p.id, value: p.id }, (p.name || '弹窗') + ' · ' + p.w + '×' + p.h)
                      }),
                    )
                  })()
                : null,
              mode === 'url'
                ? h('input', {`,
)

// 2) 元素导出：target 支持 modal
rep(
  `          lk.mode === 'page' ? lk.page || '' : lk.mode === 'url' ? lk.url || '' : lk.el || '',`,
  `          lk.mode === 'page' ? lk.page || '' : lk.mode === 'modal' ? lk.modal || '' : lk.mode === 'url' ? lk.url || '' : lk.el || '',`,
)

// 3) 导出 section：弹窗页写 data-modal 并恒隐藏
rep(
  `          var display = s.page.id === synced.pageId ? 'flex' : 'none'
          return (
            '<section class="uis-page" data-page="' + s.page.id + '" data-pw="' + (s.page.w || 0) + '" data-ph="' + (s.page.h || 0) + '" data-pbg="' + (s.page.bg || '#ffffff') + '"`,
  `          var isModal = !!s.page.modal
          var display = isModal ? 'none' : s.page.id === synced.pageId ? 'flex' : 'none'
          var tag = isModal ? ' data-modal="' + s.page.id + '"' : ' data-page="' + s.page.id + '"'
          return (
            '<section class="uis-page"' + tag + ' data-pw="' + (s.page.w || 0) + '" data-ph="' + (s.page.h || 0) + '" data-pbg="' + (s.page.bg || '#ffffff') + '"`,
)

// 4) 运行时：openModal
rep(
  `      '  var pop=null,popBtn=null;',`,
  `      '  function openModal(id){',
      '    var sec=document.querySelector(\\'[data-modal="\\'+id+\\'"]\\');',
      '    if(!sec)return false;',
      '    closePop();',
      '    var w=parseInt(sec.getAttribute("data-pw")||"360",10)||360;',
      '    var h=parseInt(sec.getAttribute("data-ph")||"220",10)||220;',
      '    var wrap=document.createElement("div");wrap.className="uis-popwrap sheet";',
      '    var bk=document.createElement("div");bk.className="uis-popback";bk.onclick=closePop;wrap.appendChild(bk);',
      '    var box=document.createElement("div");box.className="uis-pop";',
      '    box.style.width=w+"px";box.style.minHeight=h+"px";box.style.background=sec.getAttribute("data-pbg")||"#fff";',
      '    var cv=sec.querySelector(".uis-canvas");',
      '    if(cv){var cl=cv.cloneNode(true);cl.style.margin="0";cl.style.position="relative";box.appendChild(cl);}',
      '    var xb=document.createElement("div");xb.className="uis-popx";xb.textContent="\\\\u00d7";xb.onclick=function(){closePop()};box.appendChild(xb);',
      '    wrap.appendChild(box);document.body.appendChild(wrap);pop=wrap;popBtn=null;return true;',
      '  }',
      '  var pop=null,popBtn=null;',`,
)

// 5) 运行时：click 分支 modal → openModal
rep(
  `      "    else if(mode==='scroll'&&t){var el=document.querySelector('[data-el=\\"'+t+'\\"]');if(el)el.scrollIntoView({behavior:'smooth',block:'center'})}",`,
  `      "    else if(mode==='modal'&&t)openModal(t);",
      "    else if(mode==='scroll'&&t){var el=document.querySelector('[data-el=\\"'+t+'\\"]');if(el)el.scrollIntoView({behavior:'smooth',block:'center'})}",`,
)

fs.writeFileSync('plugin/client.js', s, 'utf8')
console.log('patched', n, 'edits; size', s.length)
