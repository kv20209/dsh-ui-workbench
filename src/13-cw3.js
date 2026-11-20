    return out
  }
  out.push(mk('text', 32, 32, Math.min(560, W - 64), 32, { color: '#1f2a3a', fs: 22, fw: 700 }, { text: '页面标题' }, '标题'))
  out.push(mk('text', 32, 68, Math.min(720, W - 64), 22, { color: '#7b8496', fs: 13 }, { text: '这里是一句副标题，说明这个页面的用途。' }, '副标题'))
  for (var m = 0; m < 3; m++) {
    var cw3 = Math.min(300, (W - 96) / 3)
    var cx3 = 32 + m * (cw3 + 16)
    out.push(mk('rect', cx3, 110, cw3, 140, { bg: '#ffffff', radius: 12 }, {}, '卡片 ' + (m + 1)))
    out.push(mk('text', cx3 + 16, 126, cw3 - 32, 22, { color: '#1f2a3a', fs: 15, fw: 600 }, { text: '功能 ' + (m + 1) }, '卡片标题 ' + (m + 1)))
    out.push(mk('text', cx3 + 16, 152, cw3 - 32, 60, { color: '#8b97aa', fs: 12 }, { text: '在这里写一句说明，讲清这个卡片代表什么。' }, '卡片说明 ' + (m + 1)))
  }
  out.push(mk('button', 32, 274, 132, 40, { bg: '#2f5df0', color: '#fff', fs: 14, radius: 8 }, { text: '开始使用' }, '主按钮'))
  return out
}

var AI_DEF = { url: 'http://127.0.0.1:11434/v1', model: 'qwen2.5', key: '' }
function aiCfg() {
  try { return Object.assign({}, AI_DEF, JSON.parse(localStorage.getItem('dsh-ui-studio:ai:v1') || '{}')) } catch (e) { return Object.assign({}, AI_DEF) }
}

function aiSaveCfg() {
  var saved = aiCfg()
  var cfg = {}
  ;['url', 'model', 'key'].forEach(function (k) {
    var n = document.querySelector('[data-ai="' + k + '"]')
    var v = n ? n.value.trim() : ''
    // Key 输入框从不回显已存的值；留空表示沿用旧的，不能拿空值把已存 Key 抹掉。
    cfg[k] = k === 'key' && !v ? (saved.key || '') : v
  })
  cfg.url = String(cfg.url || '').replace(/\/+$/, '')
  localStorage.setItem('dsh-ui-studio:ai:v1', JSON.stringify(cfg))
  AI_DRAFT.url = cfg.url
  AI_DRAFT.model = cfg.model
  AI_DRAFT.key = null
  tip(cfg.url && cfg.model ? '接口设置已保存（只存在本机）' : '已保存，但还缺接口地址或模型名')
}

function aiReadCfg() {
  var saved = aiCfg()
  var out = {}
  ;['url', 'model', 'key'].forEach(function (k) {
    var n = document.querySelector('[data-ai="' + k + '"]')
    var v = n && n.value ? n.value.trim() : ''
    if (k === 'key' && !v) v = saved.key || ''
    out[k] = v
  })
  out.url = String(out.url || '').replace(/\/+$/, '')
  return out
}

function aiFillCfg(kind, val, base) {
  if (kind !== 'url' && kind !== 'model') return
  AI_DRAFT[kind] = val || ''
  if (kind === 'model' && base) AI_DRAFT.url = base
  AI_ACC_OPEN = true
  var n = document.querySelector('[data-ai="' + kind + '"]')
  if (n) n.value = val || ''
  if (kind === 'model' && base) {
    var u = document.querySelector('[data-ai="url"]')
    if (u) u.value = base
  }
  var acc = document.querySelector('details.uis-acc')
  if (acc) acc.open = true
  tip(kind === 'url' ? '接口地址已填入，记得点「保存接口设置」' : '模型名已填入，记得点「保存接口设置」')
}

function aiSetBusy(text) {
  AI_RES.busy = text || ''
  var box = document.querySelector('[data-ai-result]')
  if (box) box.innerHTML = aiResultHtml()
  Array.prototype.forEach.call(document.querySelectorAll('.uis-aitools button'), function (b) { b.disabled = !!AI_RES.busy })
}

function aiSetRes(kind, payload) {
  if (kind) AI_RES[kind] = payload
  aiSetBusy('')
}

function aiProbeRun() {
  if (AI_RES.busy) return
  var cfg = aiReadCfg()
  AI_RES.probe = null
  AI_RES.test = null
  aiSetBusy('正在探测本机 11434 / 1234 / 8080 / 8000 …')
  fetch('/dsh-ui-studio/probe', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ url: cfg.url || '' }),
  })
    .then(function (r) { return r.json() })
    .then(function (res) {
      if (!res || !res.ok) {
        aiSetRes('probe', { error: (res && res.message) || '宿主没有返回探测结果' })
        tip('本机探测失败：' + ((res && res.message) || '未知错误'))
        return
      }
      aiSetRes('probe', res)
      var good = (res.items || []).filter(function (x) { return x.ok })
      tip(good.length ? '探测完成：找到 ' + good.length + ' 个本机服务' : '探测完成：没发现本机免费服务，可改用在线 API')
    })
    .catch(function (e) {
      aiSetRes('probe', { error: String((e && e.message) || e) })
      tip('本机探测失败：' + String((e && e.message) || e))
    })
}

function aiTestDsh(done) {
  fetch('/dsh-ui-studio/ai-status')
    .then(function (r) { return r.json() })
    .then(function (res) {
      var d = (res && res.dsh) || {}
      var ok = !!(res && res.ok && d.available && d.provider && d.hasParent)
      done({
        ok: ok,
        via: 'dsh',
        target: 'DSH 通道',
        message: ok
          ? 'DSH 通道就绪：提供方 ' + d.provider + '，父会话存在；真正生成时才消耗额度。'
          : 'DSH 通道不可用：' + (d.reason || '子 agent 服务没准备好'),
      })
    })
    .catch(function (e) {
      done({ ok: false, via: 'dsh', target: 'DSH 通道', message: 'DSH 通道检查失败：' + String((e && e.message) || e) })
    })
}

function aiTestUrl(cfg, done) {
  fetch('/dsh-ui-studio/ai-test', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ cfg: cfg }),
  })
    .then(function (r) { return r.json() })
    .then(function (res) { done(res || { ok: false, target: cfg.url, message: '接口没有返回结果' }) })
    .catch(function (e) { done({ ok: false, target: cfg.url, message: '测试失败：' + String((e && e.message) || e) }) })
}

// 先探本机、挑第一个可用服务，再用它的模型名实测一次。
function aiProbeThenTest(cfg, done) {
  aiSetBusy('正在探测本机免费服务…')
  fetch('/dsh-ui-studio/probe', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ url: cfg.url || '' }),
  })
    .then(function (r) { return r.json() })
    .then(function (res) {
      var good = ((res && res.items) || []).filter(function (x) { return x.ok })
      if (!good.length) { done(null); return }
      var pick = good[0]
      var names = pick.models || []
      var model = names.indexOf(cfg.model) >= 0 ? cfg.model : (names[0] || cfg.model || '')
      aiSetBusy('已找到 ' + pick.base + '，正在验证接口…')
      aiTestUrl({ url: pick.base, model: model, key: '' }, function (r) {
        if (r) r.found = pick.base
        done(r)
      })
    })
    .catch(function (e) {
      done({ ok: false, target: '本机免费服务', message: '探测失败：' + String((e && e.message) || e) })
    })
}

function aiTestRun() {
  if (AI_RES.busy) return
  var mode = genMode()
  var cfg = aiReadCfg()
  AI_RES.test = null
  aiSetBusy('正在测试连接…')
  var finish = function (r) {
    aiSetRes('test', r)
    tip(r && r.ok ? '连接正常' : '连接不通：' + ((r && r.message) || '未知原因'))
  }
  if (mode === 'dsh') { aiTestDsh(finish); return }
  if (mode === 'api') {
    if (!cfg.url || !cfg.model) {
      finish({ ok: false, target: cfg.url || '未填地址', message: '先在「接口设置」里填接口地址和模型名，再点保存' })
      return
    }
    aiTestUrl(cfg, finish)
    return
  }
  if (mode === 'local') {
    aiProbeThenTest(cfg, function (r) {
      if (!r) { finish({ ok: false, target: '本机 11434 / 1234 / 8080 / 8000', message: '没探测到本机免费服务' }); return }
      finish(r)
    })
    return
  }
  // auto：按生成时的优先级测——DSH 先，其次本机免费，最后在线 API。
  aiTestDsh(function (r) {
    if (r.ok) { finish(r); return }
    aiProbeThenTest(cfg, function (local) {
      if (local) { finish(local); return }
      if (cfg.url && cfg.model) {
        aiSetBusy('本机没有免费服务，正在测试在线 API…')
        aiTestUrl(cfg, finish)
        return
      }
      finish({ ok: false, target: '自动（DSH → 本机 → 在线）', message: r.message + '；也没探测到本机免费服务；还没有填在线 API' })
    })
  })
}

function normEls(list, W, H) {
  var SHAPES = { rect: 1, square: 1, round: 1, oval: 1, tri: 1, trap: 1, hex: 1, pent: 1, diamond: 1, star: 1, arrow: 1, poly: 1, pill: 1, half: 1, quarter: 1, ring: 1, plus: 1, star4: 1, star6: 1, para: 1, chevron: 1, triDown: 1, drop: 1 }
  var ANIMS_OK = {}
  ;(typeof ANIMS !== 'undefined' ? ANIMS : []).forEach(function (a) { ANIMS_OK[a[0]] = 1 })
  var hexOk = function (v) { return typeof v === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(v) }
  var num = function (v, lo, hi, def) { var n = Number(v); return isFinite(n) ? Math.max(lo, Math.min(hi, Math.round(n))) : def }
  return (list || []).map(function (e, i) {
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