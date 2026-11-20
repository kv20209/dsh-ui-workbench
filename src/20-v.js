    var v = Object.assign({}, e)
    v.id = 'el-' + Date.now().toString(36) + '-' + i
    v.kind = ['rect', 'text', 'button', 'shape', 'divider'].indexOf(v.kind) >= 0 ? v.kind : 'rect'
    v.name = v.name || v.kind + ' ' + (i + 1)
    v.x = Math.max(0, Math.min(W - 20, Math.round(Number(v.x) || 0)))
    v.y = Math.max(0, Math.min(H - 20, Math.round(Number(v.y) || 0)))
    v.w = Math.max(16, Math.min(W - v.x, Math.round(Number(v.w) || 120)))
    v.h = Math.max(16, Math.min(H - v.y, Math.round(Number(v.h) || 40)))
    v.style = v.style && typeof v.style === 'object' ? v.style : {}
    v.props = v.props && typeof v.props === 'object' ? v.props : {}
    if (v.kind === 'shape') {
      v.props.shape = SHAPES[v.props.shape] ? v.props.shape : 'rect'
      if (v.props.shape === 'poly' && Array.isArray(v.props.pts)) {
        var cleanPts = []
        v.props.pts.slice(0, 16).forEach(function (pt) {
          if (!Array.isArray(pt) || pt.length < 2) return
          var px = Number(pt[0])
          var py = Number(pt[1])
          if (!isFinite(px) || !isFinite(py)) return
          cleanPts.push([Math.round(Math.max(0, Math.min(100, px)) * 10) / 10, Math.round(Math.max(0, Math.min(100, py)) * 10) / 10])
        })
        if (cleanPts.length >= 3) v.props.pts = cleanPts
        else delete v.props.pts
      }
      if (v.props.sides != null) v.props.sides = num(v.props.sides, 3, 8, 6)
    }
    if (v.style.anim && !ANIMS_OK[v.style.anim]) delete v.style.anim
    if (v.style.animDur != null) v.style.animDur = num(v.style.animDur, 100, 6000, 600)
    if (v.style.animDelay != null) v.style.animDelay = num(v.style.animDelay, 0, 4000, 0)
    if (v.style.radius != null) v.style.radius = num(v.style.radius, 0, 999, 0)
    if (v.style.bg != null && !hexOk(v.style.bg)) delete v.style.bg
    if (v.style.color != null && !hexOk(v.style.color)) delete v.style.color
    return v
  })
}

function normPageFx(fx) {
  if (!fx || !fx.name) return null
  var names = { particle: 1, net: 1, stars: 1, meteor: 1, snow: 1, rain: 1, bubble: 1, firefly: 1, aurora: 1, glow: 1, grid: 1, gather: 1, burst: 1, matrix: 1, ripple: 1, gradflow: 1, confetti: 1, sakura: 1, leaves: 1, comet: 1, lightning: 1, pulseWave: 1, hexgrid: 1, vortex: 1, dna: 1, fire: 1, waves: 1, twinkle: 1 }
  if (!names[fx.name]) return null
  var num = function (v, lo, hi, def) { var n = Number(v); return isFinite(n) ? Math.max(lo, Math.min(hi, Math.round(n))) : def }
  return {
    name: fx.name,
    count: num(fx.count, 8, 240, 72),
    speed: num(fx.speed, 0, 200, 60),
    size: num(fx.size, 1, 12, 3),
    color: /^#[0-9a-fA-F]{3,8}$/.test(fx.color || '') ? fx.color : '#7aa2ff',
    op: num(fx.op, 0, 100, 60),
    follow: fx.follow !== false,
    burst: false,
  }
}

function normBg(bg) {
  return typeof bg === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(bg) ? bg : null
}

function dshGen(text, d, onFail) {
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
      var nShape = els.filter(function (e) { return e.kind === 'shape' && e.props && e.props.shape && e.props.shape !== 'rect' }).length
      var nAnim = els.filter(function (e) { return e.style && e.style.anim }).length
      var pg = res.page || {}
      var fx = pg.fx || null
      var bits = []
      if (nShape) bits.push(nShape + ' 个形状')
      if (nAnim) bits.push(nAnim + ' 个动效')
      if (fx && fx.name) bits.push('背景特效 ' + String(fx.name))
      genIntoNewPage(els, (d && d.w) || 900, (d && d.h) || 640, 'DSH 生成 ' + els.length + ' 个元素' + (bits.length ? '（' + bits.join(' / ') + '）' : '') + '，可继续拖改', fx, pg.bg)
    })
    .catch(function (e) { onFail((e && e.message) || 'DSH 请求失败') })
}

function runGen() {
  var ta = document.querySelector('[data-gen-prompt]')
  var text = ((ta && ta.value) || '').trim()
  if (!text) { tip('先在输入框里写一句你要的界面，再点「生成」'); return }
  var d = docRef.current
  var gmode = genMode()
  var forceLocal = window.__genForceLocal === true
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
  }
  var cfg = aiCfg()
  var needProbe = (gmode === 'auto' || gmode === 'local')
  ;(needProbe ? probeLocal() : Promise.resolve('')).then(function (localBase) {
  if ((gmode === 'auto' || gmode === 'local') && localBase) {
    cfg = Object.assign({}, cfg, { url: localBase, model: cfg.model || 'qwen2.5', key: '' })
    tip('已自动改用本机免费服务（' + localBase + '）')
  } else if (gmode === 'local' && !localBase) {
    tip('没探测到本机免费服务（ollama 11434 / LM Studio 1234 / 8080 / 8000）'); return
  } else if (gmode === 'auto') {
    if (!cfg.url || !cfg.model) { tip('本机没有免费服务、DSH 也不可用：请在「接口设置」填在线 API'); return }
    tip('本机没有免费服务，改用「接口设置」里的在线 API')
  }
  if (!cfg.url || !cfg.model) { tip('先在「接口设置」里填接口地址和模型名，再点保存'); return }
  fetch('/dsh-ui-studio/ai', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ prompt: text, cfg: cfg, w: d.w || 900, h: d.h || 640 }),
  })
    .then(function (r) { return r.json() })
    .then(function (res) {
      if (!res || !res.ok) { tip('生成失败：' + ((res && res.message) || '未知错误')); return }
      var els = normEls(res.els, d.w || 900, d.h || 640)
      var nShape = els.filter(function (e) { return e.kind === 'shape' && e.props && e.props.shape && e.props.shape !== 'rect' }).length
      var nAnim = els.filter(function (e) { return e.style && e.style.anim }).length
      var pg = res.page || {}
      var bits = []
      if (nShape) bits.push(nShape + ' 个形状')
      if (nAnim) bits.push(nAnim + ' 个动效')
      if (pg.fx && pg.fx.name) bits.push('背景特效 ' + String(pg.fx.name))
      genIntoNewPage(els, d.w || 900, d.h || 640, 'AI 生成 ' + els.length + ' 个元素' + (bits.length ? '（' + bits.join(' / ') + '）' : '') + '，可继续拖改', pg.fx, pg.bg)
    })
    .catch(function (err) { tip('生成失败：' + String((err && err.message) || err)) })
  })
}

function layGroupNew() {
  var ids = (multi && multi.length ? multi.slice() : [])
  if (!ids.length) ids = Array.prototype.map.call(document.querySelectorAll('.uis-lrow.msel[data-lay-el]'), function (n) {