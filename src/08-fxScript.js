    function fxScript() {
      var src = [rgba, fxBurst, draw]
        .map(function (f) { return f.toString() })
        .join('\n')
      var boot = [
        '(function(){',
        '  var list = document.querySelectorAll("canvas.uis-fx-canvas");',
        '  for (var i = 0; i < list.length; i++) (function (cv) {',
        '    var fx = {};',
        '    try { fx = JSON.parse(cv.getAttribute("data-fx") || "{}") } catch (err) {}',
        '    if (!fx || !fx.name) return;',
        '    var W = cv.width, H = cv.height, g = cv.getContext("2d");',
        '    var st = { ps: [], burst: [], mouse: { x: -9999, y: -9999 } };',
        '    var n = Math.max(1, Math.min(120, Math.round(fx.count || 40)));',
        '    for (var k = 0; k < n; k++) st.ps.push({ x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0, r: 0.5 + Math.random() * 1.3, v: Math.random(), ph: Math.random() * 6.28, life: 1, ch: "01{}[]<>+=*/#"[Math.floor(Math.random() * 13)] });',
        '    var host = cv.closest ? (cv.closest(".uis-el") || cv.parentNode) : cv.parentNode;',
        '    var ops = Math.max(0.15, Math.min(1, (fx.op == null ? 60 : fx.op) / 100));',
        '    var fsize = Math.max(1, fx.size || 3);',
        '    var fspeed = Math.max(0, fx.speed == null ? 60 : fx.speed) / 60;',
        '    if (host && fx.follow !== false) host.addEventListener("pointermove", function (e) {',
        '      var r = cv.getBoundingClientRect();',
        '      if (!r.width || !r.height) return;',
        '      st.mouse.x = (e.clientX - r.left) / (r.width / W);',
        '      st.mouse.y = (e.clientY - r.top) / (r.height / H);',
        '    });',
        '    if (host && fx.burst) host.addEventListener("pointerdown", function (e) {',
        '      var r = cv.getBoundingClientRect();',
        '      if (!r.width || !r.height) return;',
        '      fxBurst(st, fx, (e.clientX - r.left) / (r.width / W), (e.clientY - r.top) / (r.height / H));',
        '    });',
        '    var last = 0;',
        '    function frame(ts) {',
        '      if (ts - last < 33) { requestAnimationFrame(frame); return; }',
        '      var dt = Math.min(50, ts - last) / 1000 || 0.016;',
        '      last = ts;',
        '      g.clearRect(0, 0, W, H);',
        '      draw(g, st, fx, W, H, ts / 1000, dt, { size: fsize, ops: ops, speed: fspeed, col: fx.color || "#7aa2ff", mouse: st.mouse });',
        '      requestAnimationFrame(frame);',
        '    }',
        '    requestAnimationFrame(frame);',
        '  })(list[i]);',
        '})();',
      ].join('\n')
      return src + '\n' + boot
    }

    var EXPORT_JS = [
      '(function(){',
      '  var autoTimer=0;',
      '  var hit={};',
      '  var seen={};',
      '  function replayAnim(root){',
      '    if(!root||!root.querySelectorAll)return;',
      '    var els=root.querySelectorAll(".uis-el");',
      '    for(var i=0;i<els.length;i++){',
      '      var el=els[i];',
      '      var nm=el.style.animationName;',
      '      if(!nm||nm==="none")continue;',
      '      try{var as=el.getAnimations();for(var j=0;j<as.length;j++){as[j].cancel();as[j].play()}}catch(_){ }',
      '    }',
      '  }',
      '  function show(id){',
      "    var list=document.querySelectorAll('.uis-page');",
      "    for(var i=0;i<list.length;i++){list[i].style.display=list[i].getAttribute('data-page')===id?'flex':'none'}",
      '    clearTimeout(autoTimer);',
      "    var sec=document.querySelector('[data-page=\"'+id+'\"]');",
      '    if(!sec)return;',
      '    if(seen[id]){replayAnim(sec)}else{seen[id]=1}',
      "    var s=parseInt(sec.getAttribute('data-auto-sec')||'0',10)||0;",
      "    var to=sec.getAttribute('data-auto-to')||'';",
      '    if(s>0&&to){autoTimer=setTimeout(function(){show(to)},s*1000)}',
      '  }',
      '  function openModal(id){',
      '    var sec=document.querySelector(\'[data-modal="\'+id+\'"]\')||document.querySelector(\'[data-page="\'+id+\'"]\');',
      '    if(!sec)return false;',
      '    closePop();',
      '    var w=parseInt(sec.getAttribute("data-pw")||"360",10)||360;',
      '    var h=parseInt(sec.getAttribute("data-ph")||"220",10)||220;',
      '    var wrap=document.createElement("div");wrap.className="uis-popwrap sheet";',
      '    var bk=document.createElement("div");bk.className="uis-popback";bk.onclick=closePop;wrap.appendChild(bk);',
      '    var box=document.createElement("div");box.className="uis-pop";',
      '    box.style.width=w+"px";box.style.minHeight=h+"px";box.style.background=sec.getAttribute("data-pbg")||"#fff";',
      '    var cv=sec.querySelector(".uis-canvas");',
      '    if(cv){replayAnim(cv)}',
      '    if(cv){var cl=cv.cloneNode(true);cl.style.margin="0";cl.style.position="relative";box.appendChild(cl);}',
      '    var xb=document.createElement("div");xb.className="uis-popx";xb.textContent="\\u00d7";xb.onclick=function(){closePop()};box.appendChild(xb);',
      '    wrap.appendChild(box);document.body.appendChild(wrap);pop=wrap;popBtn=null;return true;',
      '  }',
      '  var pop=null,popBtn=null;',
      '  function closePop(){if(!pop)return;if(pop.parentNode)pop.parentNode.removeChild(pop);pop=null;popBtn=null;}',
      '  function openPop(btn){',
      '    var pid=btn.getAttribute("data-expand-page");',
      "    var sec=document.querySelector('[data-page=\"'+pid+'\"]');",
      '    if(!sec)return false;',
      '    if(popBtn===btn){closePop();return true;}',
      '    closePop();',
      '    var mode=btn.getAttribute("data-expand-mode")||"dropdown";',
      '    var mask=btn.getAttribute("data-expand-mask")!=="0";',
      '    var w=parseInt(sec.getAttribute("data-pw")||"240",10)||240;',
      '    var h=parseInt(sec.getAttribute("data-ph")||"280",10)||280;',
      '    var bg=sec.getAttribute("data-pbg")||"#fff";',
      '    var wrap=document.createElement("div");wrap.className="uis-popwrap "+mode;',
      '    if(mask){var bk=document.createElement("div");bk.className="uis-popback";bk.onclick=closePop;wrap.appendChild(bk);}',
      '    var box=document.createElement("div");box.className="uis-pop";',
      '    box.style.width=w+"px";box.style.height=(mode==="drawer"?"100%":h+"px");box.style.background=bg;',
      '    var cv=sec.querySelector(".uis-canvas");',
      '    if(cv){var cl=cv.cloneNode(true);cl.style.margin="0";cl.style.animation="none";box.appendChild(cl);}',
      '    var xb=document.createElement("div");xb.className="uis-popx";xb.textContent="\\u00d7";xb.onclick=function(){closePop()};box.appendChild(xb);',
      '    var r=btn.getBoundingClientRect();',
      '    if(mode==="drawer"){box.style.right="0px";box.style.top="0px";}',
      '    else if(mode==="sheet"){box.style.left="50%";box.style.top="50%";box.style.transform="translate(-50%,-50%)";}',
      '    else{var l=Math.min(r.left,Math.max(8,window.innerWidth-w-8));var t=r.bottom+6;if(t+h>window.innerHeight-8)t=Math.max(8,r.top-h-6);box.style.left=l+"px";box.style.top=t+"px";}',
      '    var ain=btn.getAttribute("data-expand-in");',
      '    if(ain){box.style.animationName="uis-"+ain;box.style.animationDuration="420ms";box.style.animationFillMode="both";}',
      '    wrap.appendChild(box);document.body.appendChild(wrap);pop=wrap;popBtn=btn;return true;',
      '  }',
      '  document.addEventListener("keydown",function(e){if(e.key==="Escape")closePop()});',
      "  document.addEventListener('click',function(e){",
      '    var am=e.target;while(am&&am!==document.body&&!am.getAttribute("data-anim")){am=am.parentElement}',
      '    if(am&&am!==document.body&&am.getAttribute){am.style.animation="none";void am.offsetWidth;am.style.animation="";am.style.animationName=am.getAttribute("data-anim");am.style.animationDuration=(am.getAttribute("data-anim-dur")||600)+"ms";am.style.animationFillMode="both";am.style.animationTimingFunction="ease";am.style.animationIterationCount="1";}',
      '    var m=e.target;while(m&&m!==document.body&&!m.getAttribute("data-expand-page")){m=m.parentElement}',
      '    if(m&&m!==document.body&&m.getAttribute){e.preventDefault();if(openPop(m)){return;}}',
      "    var n=e.target;while(n&&n!==document.body&&!n.getAttribute('data-link-mode')){n=n.parentElement}",
      '    if(!n||n===document.body||!n.getAttribute)return;',
      "    var mode=n.getAttribute('data-link-mode');var t=n.getAttribute('data-link-target')||'';",
      '    if(!mode||mode===\'none\')return;',
      '    e.preventDefault();',
      "    if(n.getAttribute('data-link-on')==='clicks'){",
      "      var need=parseInt(n.getAttribute('data-link-n')||'3',10)||3;",
      "      var k=n.getAttribute('data-el')||'x';hit[k]=(hit[k]||0)+1;",
      '      if(hit[k]<need)return;',
      '    }',
      "    if(mode==='page'&&t)show(t);",
      "    else if(mode==='url'&&t)window.open(t,n.getAttribute('data-link-blank')==='1'?'_blank':'_self');",
      "    else if(mode==='modal'&&t)openModal(t);",
      "    else if(mode==='scroll'&&t){var el=document.querySelector('[data-el=\"'+t+'\"]');if(el)el.scrollIntoView({behavior:'smooth',block:'center'})}",
      '  });',
      "  (function(){var ps=document.querySelectorAll('.uis-page');for(var i=0;i<ps.length;i++){if(ps[i].style.display==='flex'){show(ps[i].getAttribute('data-page'));break}}})();",
      '})();',
    ].join('\n')

    function pagesHtml(synced, shots) {
      return shots
        .map(function (s, i) {
          var isModal = !!s.page.modal
          var firstPage = (synced.pages || []).filter(function (p) { return !p.modal })[0]
          var activeId = (firstPage && firstPage.id) || (synced.pages && synced.pages[0] && synced.pages[0].id) || synced.pageId
          var display = isModal ? 'none' : s.page.id === activeId ? 'flex' : 'none'
          var tag = ' data-page="' + s.page.id + '"' + (isModal ? ' data-modal="' + s.page.id + '"' : '')
          return (
            '<section class="uis-page"' + tag + ' data-pw="' + (s.page.w || 0) + '" data-ph="' + (s.page.h || 0) + '" data-pbg="' + (s.page.bg || '#ffffff') + '" data-auto-sec="' + (((s.page.auto || {}).sec) || 0) + '" data-auto-to="' + (((s.page.auto || {}).to) || '') + '" style="display:' + display + '">' +
            s.markup +
            '</section>'
          )
        })
        .join('\n')
    }

    function linksOf(synced) {
      var rows = []
      ;(synced.pages || []).forEach(function (p) {
        ;(p.els || []).forEach(function (e) {
          var lk = e.style && e.style.link
          if (!lk || !lk.mode || lk.mode === 'none') return
          var to =
            lk.mode === 'page'
              ? (function () {
                  var t = null
                  ;(synced.pages || []).forEach(function (x) { if (x.id === lk.page) t = x.name })
                  return '画布：' + (t || lk.page)
                })()
              : lk.mode === 'url'
              ? lk.url || ''
              : lk.mode === 'modal'
              ? (function () {
                  var t = null
                  ;(synced.pages || []).forEach(function (x) { if (x.id === lk.modal) t = x.name })
                  return '弹窗：' + (t || lk.modal || '')
                })()
              : '滚动到元素：' + (lk.el || '')
          rows.push({ page: p.name || '画布', element: e.name, mode: lk.mode, to: to })
        })
      })
      return rows
    }

    async function buildPackage(doc, shots, opts) {
      var opt = Object.assign({ preview: true, spec: true, readme: true }, opts || {})
      var synced = syncPages(doc)
      var hasBg = !!(synced.bgImg && synced.bgImg.src)
      var hasFx = (synced.pages || []).some(function (p) {
        return (p.fx && p.fx.name) || (p.els || []).some(function (e) {
          if (e.fx && e.fx.name) return true
          var ks = (e.props && e.props.kids) || []
          return ks.some(function (k) { return k.fx && k.fx.name })
        })
      })
      var html =
        '<!doctype html>\n<html lang="zh-CN">\n<head>\n<meta charset="utf-8">\n' +
        '<meta name="viewport" content="width=device-width,initial-scale=1">\n' +
        '<title>界面包</title>\n<style>\n' + exportCss() + '\n' +
        'html,body{margin:0;height:100%;background:#eef2f8}\n' +
        '.uis-canvas{margin:0 auto}\n' +
        '.page-wrap{min-height:100%;display:flex;align-items:center;justify-content:center;padding:24px}\n' +
        '.uis-page{flex-direction:column;align-items:center;gap:10px}\n' +
        '.uis-fx-canvas{position:absolute;left:0;top:0;width:100%;height:100%;z-index:1;pointer-events:none}\n' +
        '.uis-bgimg{z-index:0}\n' +
        '.uis-el{z-index:2}\n' +
'.uis-el{transition:background .15s ease,box-shadow .15s ease,transform .12s ease}\n' +
'.e-btn{transition:filter .12s ease,transform .12s ease}\n' +
'.e-btn:hover{filter:brightness(1.07)}\n' +
'.e-btn:active{transform:translateY(1px)}\n' +
'.uis-el[data-link-mode]{cursor:pointer}\n' +
'.uis-el[data-link-mode]:hover{box-shadow:0 6px 18px rgba(47,95,208,.18)}\n' +
'.uis-el:focus-visible,[data-link-mode]:focus-visible{outline:2px solid #7aa2ff;outline-offset:2px}\n' +
'.uis-page{animation:uis-pgin .22s ease both}\n' +
'@keyframes uis-pgin{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}\n' +
'html{scroll-behavior:smooth}\n' +
        '.pg-title{font:12px/1.4 system-ui,-apple-system,"Microsoft YaHei",sans-serif;color:#8d97a8}\n' +
        '.uis-popwrap{position:fixed;inset:0;z-index:90;display:flex;align-items:center;justify-content:center;padding:24px}\n' +
        '.uis-popback{position:absolute;inset:0;background:rgba(8,12,20,.45)}\n' +
        '.uis-pop{position:relative;overflow:hidden;background:#fff;border-radius:10px;box-shadow:0 18px 60px rgba(0,0,0,.4);max-width:96vw;max-height:92vh}\n' +
        '.uis-pop .uis-canvas{margin:0}\n' +
        '.uis-popx{position:absolute;right:6px;top:4px;width:22px;height:22px;line-height:20px;text-align:center;border-radius:50%;background:rgba(0,0,0,.22);color:#fff;cursor:pointer;z-index:5}\n' +
        '</style>\n</head>\n<body>\n<div class="page-wrap">\n' + pagesHtml(synced, shots) + '\n</div>\n' +
        '<script>\n' +
        (hasFx ? fxScript() + '\n' : '') +
        EXPORT_JS + '\n<\/script>\n</body>\n</html>\n'
      var files = [{ path: 'index.html', text: html }]
      if (hasBg) {
        var m = /^data:([^;]+);base64,(.*)$/.exec(synced.bgImg.src)
        if (m) files.push({ path: 'assets/bg.png', base64: m[2] })
      }
      if (opt.preview) {
        var png = await snapPng(doc)
        files.push({ path: 'preview.png', base64: png.replace(/^data:image\/png;base64,/, '') })
      }
      if (opt.spec) {
        files.push({ path: '规范.json', text: JSON.stringify(Object.assign({}, specOf(doc), { links: linksOf(synced), pages: synced.pages.map(function (p) { return { id: p.id, name: p.name, w: p.w, h: p.h, modal: !!p.modal, elements: (p.els || []).length } }) }), null, 2) })
      }
      if (opt.readme) files.push({ path: '说明.md', text: readmeMd(synced) })
      return files
    }

    function FxCanvas(props) {
      var fx = props.fx
      var W = props.w
      var H = props.h
      var scale = props.scale
      var canvasRef = React.useRef(null)
      var stRef = React.useRef({ ps: [], mouse: { x: -9999, y: -9999 }, burst: [] })

      React.useEffect(function () {
        if (!fx || !fx.name) return undefined
        var cv = canvasRef.current
        if (!cv) return undefined
        var dpr = Math.min(2, window.devicePixelRatio || 1)
        cv.width = Math.round(W * dpr)
        cv.height = Math.round(H * dpr)
        var g = cv.getContext('2d')
        if (!g) return undefined
        g.setTransform(dpr, 0, 0, dpr, 0, 0)
        var st = stRef.current
        var count = Math.max(4, Math.min(120, Math.round(fx.count || 72)))
        st.ps = []
        for (var i = 0; i < count; i++) st.ps.push(fxSpawn(fx, W, H, true))
        st.burst = []
        var T = 0
        var ops = Math.max(0.15, Math.min(1, (fx.op == null ? 60 : fx.op) / 100))
        var col = fx.color || '#7aa2ff'
        var size = Math.max(1, fx.size || 3)
        var speed = Math.max(0, fx.speed || 60) / 60

        function onMove(e) {
          var rect = cv.getBoundingClientRect()
          st.mouse.x = (e.clientX - rect.left) / scale
          st.mouse.y = (e.clientY - rect.top) / scale
        }
        function onDown(e) {
          var rect = cv.getBoundingClientRect()
          var x = (e.clientX - rect.left) / scale
          var y = (e.clientY - rect.top) / scale
          if (x < 0 || y < 0 || x > W || y > H) return
          if (fx.name === 'burst') fxBurst(st, fx, x, y)
          if (fx.name === 'ripple') st.ripples = (st.ripples || []).concat([{ x: x, y: y, r: 0, a: 1 }])
        }
        window.addEventListener('pointermove', onMove)
        window.addEventListener('pointerdown', onDown, true)

        var last = 0
        var raf = 0
        function frame(ts) {
          raf = requestAnimationFrame(frame)
          if (ts - last < 1000 / 30) return // 帧率上限 30，低配也稳
          var dt = Math.min(0.05, (ts - (last || ts)) / 1000)
          last = ts
          T += dt
          g.clearRect(0, 0, W, H)
          draw(g, st, fx, W, H, T, dt, { col: col, ops: ops, size: size, speed: speed })
        }
        raf = requestAnimationFrame(frame)
        return function () {
          cancelAnimationFrame(raf)
          window.removeEventListener('pointermove', onMove)
          window.removeEventListener('pointerdown', onDown, true)
        }
      }, [fx && fx.name, fx && fx.count, fx && fx.speed, fx && fx.size, fx && fx.color, fx && fx.op, W, H, scale])

      return h('div', { className: props.cls || 'uis-fx' }, h('canvas', { ref: canvasRef, className: 'uis-fx-canvas', 'data-fx': props.fx ? JSON.stringify(props.fx) : undefined }))
    }
