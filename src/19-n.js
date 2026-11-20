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