/**
 * UI 工作台（dsh-ui-studio）宿主半边。
 *
 * 目前只负责一件事：把导出包写到本机磁盘（FR-11）。
 *  - GET  /dsh-ui-studio/export/info   返回默认导出目录、平台、允许写入的根目录
 *  - POST /dsh-ui-studio/export        写入导出包（JSON：{dir, files:[{path, base64?, text?}]}）
 *
 * 安全约束：只允许写在当前用户主目录之内（导出目录默认在桌面），
 * 路径里不允许出现 `..`，不允许绝对路径，避免这条本地路由被用来写系统文件。
 */
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'

const HOME = os.homedir()
const MAX_BODY = 32 * 1024 * 1024

function json(res, code, body) {
  const text = JSON.stringify(body)
  res.writeHead(code, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(text),
  })
  res.end(text)
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > MAX_BODY) {
        reject(new Error('导出内容过大（上限 32MB）'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

function defaultDir() {
  const desktop = path.join(HOME, 'Desktop')
  return path.join(desktop, 'dsh-ui-studio-导出')
}

function resolveTarget(input) {
  const raw = String(input || defaultDir()).trim().replace(/^"(.*)"$/, '$1')
  if (!raw) throw new Error('导出目录不能为空')
  if (!path.isAbsolute(raw)) throw new Error('导出目录需要是完整路径')
  const dir = path.resolve(raw)
  if (dir !== HOME && !dir.startsWith(HOME + path.sep)) {
    throw new Error('为了安全，导出目录只能放在当前用户主目录内')
  }
  return dir
}

function resolveFile(dir, rel) {
  const p = String(rel || '').trim()
  if (!p) throw new Error('文件路径为空')
  if (p.includes('..')) throw new Error('文件路径不能包含 ..')
  if (path.isAbsolute(p)) throw new Error('文件路径必须是相对路径')
  const full = path.resolve(dir, p)
  if (full !== dir && !full.startsWith(dir + path.sep)) throw new Error('文件路径越界：' + p)
  return full
}

// —— 本机探测 / 测试连接（CR-18）——
// 浏览器直连本机或在线接口会撞 CORS，所以探测与测试都放在宿主侧做，
// 客户端只把「要测的地址」发过来、拿结构化结果。
async function probeHttp(url, options = {}, timeoutMs = 1600) {
  const res = await fetch(url, Object.assign({ signal: AbortSignal.timeout(timeoutMs) }, options))
  const text = await res.text()
  let data = null
  try {
    data = text ? JSON.parse(text) : null
  } catch (error) {
    data = null
  }
  return { res, data, text }
}

function pickModelIds(data) {
  if (!data || typeof data !== 'object') return []
  const list = Array.isArray(data.data) ? data.data : Array.isArray(data.models) ? data.models : []
  return list
    .map((m) => String((m && (m.id || m.name || m.model)) || '').trim())
    .filter(Boolean)
}

function normalizeProbeBase(raw) {
  const s = String(raw || '').trim().replace(/\/+$/, '')
  if (!s || !/^https?:\/\//i.test(s)) return ''
  return /\/v1$/i.test(s) ? s : s + '/v1'
}

async function probeOne(item) {
  const started = Date.now()
  const out = { name: item.name, base: item.base, ok: false, ms: 0, models: [], count: 0, error: '' }
  try {
    const r = await probeHttp(item.base.replace(/\/+$/, '') + '/models')
    if (r.res.ok && r.data) {
      const models = pickModelIds(r.data)
      out.ok = true
      out.models = models.slice(0, 20)
      out.count = models.length
      out.via = 'models'
    } else {
      out.error = 'HTTP ' + r.res.status
    }
  } catch (error) {
    out.error = String((error && error.message) || error)
  }
  if (!out.ok && item.tags) {
    try {
      const r = await probeHttp(item.tags, {}, 1600)
      const models = pickModelIds(r.data)
      if (r.res.ok && models.length) {
        out.ok = true
        out.models = models.slice(0, 20)
        out.count = models.length
        out.via = 'tags'
        out.error = ''
      }
    } catch (error) {}
  }
  out.ms = Date.now() - started
  return out
}

// —— 生成提示词里的素材目录（CR-19）：让模型只使用编辑器真实存在的形状/动效/特效 id ——
const SHAPE_IDS = 'rect 矩形、square 方形、round 圆形、oval 椭圆、tri 三角、trap 梯形、hex 六边形、pent 五边形、diamond 菱形、star 五角星、arrow 箭头、poly 自定义、pill 胶囊、half 半圆、quarter 扇形、ring 圆环、plus 十字、star4 四角星、star6 六角星、para 平行四边形、chevron 折角、triDown 倒三角、drop 水滴'

const GEN_ANIMS = {
  in: 'fadeIn 淡入、fadeUp 上浮淡入、fadeDown 下潜淡入、fadeLeft 左滑淡入、fadeRight 右滑淡入、zoomIn 放大进入、zoomOutIn 缩小进入、flipX 水平翻转、flipY 垂直翻转、rotateIn 旋转进入、blurIn 模糊聚焦、dropIn 落下进入、rollIn 滚入、lightSpeed 光速进入、jackIn 弹入、riseIn 升起入场、zoomBlurIn 模糊放大入场、skewIn 斜切入场、swingIn 摇摆入场、spiralIn 螺旋入场、dropBounceIn 弹跳落下、flipIn3D 3D 翻页、stretchIn 横向展开、popIn 弹性弹入',
  em: 'pulse 脉冲、bounceIn 弹跳、shake 抖动、swing 摇摆、wobble 摇晃、tada 惊喜、heartbeat 心跳、jello 果冻、rubber 橡皮、flash 闪烁、pop 弹一下、glowPulse 光晕、pulseRing 波纹脉冲、shakeY 纵向抖动、swingSoft 轻摆、jellySoft 软果冻、flipXEm 横向翻转、buzz 蜂鸣颤动、flashFast 快闪、glowSoft 柔光呼吸',
  loop: 'float 漂浮、drift 漂移、spinSlow 慢旋转、breathe 呼吸、marquee 跑马灯、gradientShift 渐变流动、scanline 扫描线、blink 闪烁标、orbit 环绕、spinRev 反向旋转、floatDiag 斜向漂浮、pendulum 钟摆、zoomLoop 呼吸缩放、shimmer 微光扫过、borderRun 边框流光、scanY 竖向扫描、bobSlow 缓慢起伏',
}

const FX_IDS = 'particle 粒子漂浮、net 连线星网、stars 星空闪烁、meteor 流星雨、snow 雪花、rain 雨滴、bubble 泡泡上浮、firefly 萤火虫、aurora 极光带、glow 光斑呼吸、grid 网格流光、gather 粒子聚散、burst 点击爆发、matrix 数字雨、ripple 波纹涟漪、gradflow 渐变流动、confetti 彩带纸屑、sakura 樱花飘落、leaves 落叶、comet 彗星划过、lightning 闪电、pulseWave 脉冲波纹、hexgrid 六边形网格、vortex 漩涡、dna 螺旋光带、fire 火焰、waves 波浪线、twinkle 星芒闪烁'

function genCatalogLines(W, H) {
  return [
    'kind：rect 矩形块 / text 文字 / button 按钮 / shape 形状 / divider 分割线。',
    '形状（kind=shape 时用 props.shape，从这里挑，不要全用 rect）：' + SHAPE_IDS,
    '动效 style.anim 三组：进入 ' + GEN_ANIMS.in + '；强调 ' + GEN_ANIMS.em + '；循环 ' + GEN_ANIMS.loop,
    '动效可选 style.animDur（100-6000 毫秒）与 style.animDelay（0-4000 毫秒）。',
    '背景特效整页最多 1 个，写进 page.fx.name，从这些挑：' + FX_IDS,
    'page.fx 参数：count 8-240、speed 0-200、size 1-12、op 0-100、color 用 #hex；page.bg 用浅色 #hex。',
    '风格要求：至少 2 个非 rect 形状做图标或装饰；给 3-8 个主元素加入场动效；按钮/图标可加强调动效；装饰可用循环动效。',
    '画布宽 ' + W + ' 像素、高 ' + H + ' 像素；所有元素落在画布内、互不重叠；最多 25 个元素。',
  ]
}

export const inject = ['webServer']

export function apply(ctx) {
  const raw = ctx.logger ? ctx.logger('dsh-ui-studio') : null
  const log =
    typeof raw === 'function'
      ? raw
      : (message) => (raw && typeof raw.info === 'function' ? raw.info(message) : console.log(message))

  const route = (p, handler) =>
    ctx.effect(() =>
      ctx.webServer.register({
        kind: 'exact',
        path: p,
        handler: async (req, res) => {
          try {
            await handler(req, res)
          } catch (error) {
            json(res, 500, { ok: false, message: String((error && error.message) || error) })
          }
        },
      }),
    )

  const subagentStatus = () => {
    const subs = ctx.get('subagents')
    const agents = ctx.get('agents')
    let providers = []
    let provider = ''
    try {
      providers = (subs && typeof subs.list === 'function' ? subs.list() : []) || []
      provider = providers.indexOf('local') >= 0 ? 'local' : providers[0] || ''
    } catch (error) {
      providers = []
      provider = ''
    }
    let parent = null
    try {
      const roots = agents && typeof agents.roots === 'function' ? agents.roots() : []
      parent = (roots && roots[0]) || (agents && typeof agents.list === 'function' ? (agents.list() || [])[0] : null)
    } catch (error) {
      parent = null
    }
    const hasService = !!(subs && typeof subs.startActivation === 'function')
    const hasParent = !!parent
    let reason = ''
    if (!hasService) reason = '子 agent 服务不可用'
    else if (!provider) reason = '没有可用的生成提供方'
    else if (!hasParent) reason = '没有可作为父级的会话'
    return { available: hasService && !!provider && hasParent, hasService, hasParent, provider, providers, reason }
  }

  // DSH 通道只做「就绪检查」：不发一次真实生成，避免点一下测试就消耗额度。
  route('/dsh-ui-studio/ai-status', async (req, res) => {
    if (req.method !== 'GET') return json(res, 405, { ok: false, message: '只接受 GET' })
    json(res, 200, { ok: true, dsh: subagentStatus() })
  })

  route('/dsh-ui-studio/probe', async (req, res) => {
    if (req.method !== 'POST') return json(res, 405, { ok: false, message: '只接受 POST' })
    let payload = {}
    try { payload = JSON.parse((await readBody(req)) || '{}') } catch (error) {}
    const extra = normalizeProbeBase(payload && payload.url)
    const targets = [
      { name: 'ollama', base: 'http://127.0.0.1:11434/v1', tags: 'http://127.0.0.1:11434/api/tags' },
      { name: 'LM Studio', base: 'http://127.0.0.1:1234/v1' },
      { name: 'llama.cpp / 本地 8080', base: 'http://127.0.0.1:8080/v1' },
      { name: '本地 8000', base: 'http://127.0.0.1:8000/v1' },
    ]
    if (extra && !targets.some((t) => t.base === extra)) targets.push({ name: '已填接口', base: extra })
    const items = await Promise.all(targets.map(probeOne))
    log('probe：' + items.filter((x) => x.ok).length + '/' + items.length + ' 个服务可用')
    json(res, 200, { ok: true, items, dsh: subagentStatus() })
  })

  route('/dsh-ui-studio/ai-test', async (req, res) => {
    if (req.method !== 'POST') return json(res, 405, { ok: false, message: '只接受 POST' })
    let payload = {}
    try { payload = JSON.parse((await readBody(req)) || '{}') } catch (error) {
      return json(res, 400, { ok: false, message: '请求体不是合法 JSON' })
    }
    const cfg = (payload && payload.cfg) || {}
    const base = String(cfg.url || '').trim().replace(/\/+$/, '')
    const key = String(cfg.key || '').trim()
    const model = String(cfg.model || '').trim()
    if (!/^https?:\/\//i.test(base)) {
      return json(res, 200, { ok: false, target: base, message: '接口地址必须是 http(s) 开头' })
    }
    const auth = key ? { authorization: 'Bearer ' + key } : {}
    const started = Date.now()
    let models = []
    let listError = ''
    try {
      const r = await probeHttp(base + '/models', { headers: auth }, 8000)
      if (r.res.ok) models = pickModelIds(r.data)
      else listError = '模型列表返回 HTTP ' + r.res.status + (key && (r.res.status === 401 || r.res.status === 403) ? '（Key 可能不对）' : '')
    } catch (error) {
      listError = '模型列表请求失败：' + String((error && error.message) || error)
    }
    const hasModel = !!model && models.some((m) => m === model || m.toLowerCase() === model.toLowerCase() || m.indexOf(model + ':') === 0)
    if (models.length) {
      return json(res, 200, {
        ok: true,
        via: 'models',
        ms: Date.now() - started,
        target: base,
        model,
        models: models.slice(0, 30),
        hasModel,
        message: hasModel
          ? '接口连通，模型 ' + model + ' 存在。'
          : model
            ? '接口连通，但模型列表里没看到 ' + model + '（仍可试生成）。'
            : '接口连通，但还没填模型名。',
      })
    }
    if (!model) {
      return json(res, 200, {
        ok: false,
        ms: Date.now() - started,
        target: base,
        message: (listError || '接口连上了，但没有取到模型列表') + '；请填模型名后再测，或直接点「生成新画布」试一次',
      })
    }
    try {
      const r = await probeHttp(
        base + '/chat/completions',
        {
          method: 'POST',
          headers: Object.assign({ 'content-type': 'application/json' }, auth),
          body: JSON.stringify({
            model,
            messages: [{ role: 'user', content: 'ping' }],
            max_tokens: 1,
            temperature: 0,
            stream: false,
          }),
        },
        25000,
      )
      if (!r.res.ok) {
        const detail = (r.data && r.data.error && (r.data.error.message || r.data.error)) || r.text || ''
        return json(res, 200, {
          ok: false,
          ms: Date.now() - started,
          target: base,
          model,
          message: '对话接口返回 HTTP ' + r.res.status + '：' + String(detail).slice(0, 180),
        })
      }
      return json(res, 200, {
        ok: true,
        via: 'chat',
        ms: Date.now() - started,
        target: base,
        model,
        hasModel: true,
        models: [],
        message: '接口连通（模型列表不可用，用一次最小对话验证通过）。',
      })
    } catch (error) {
      return json(res, 200, {
        ok: false,
        ms: Date.now() - started,
        target: base,
        model,
        message: (listError ? listError + '；' : '') + '对话接口请求失败：' + String((error && error.message) || error),
      })
    }
  })

  route('/dsh-ui-studio/export/info', async (req, res) => {
    if (req.method !== 'GET') return json(res, 405, { ok: false, message: '只接受 GET' })
    json(res, 200, { ok: true, dir: defaultDir(), home: HOME, platform: process.platform })
  })

  route('/dsh-ui-studio/open-folder', async (req, res) => {
    if (req.method !== 'POST') return json(res, 405, { ok: false, message: '只接受 POST' })
    let payload
    try {
      payload = JSON.parse((await readBody(req)) || '{}')
    } catch (error) {
      return json(res, 400, { ok: false, message: '请求体不是合法 JSON' })
    }
    const dir = resolveTarget(payload.dir)
    const { spawn } = await import('node:child_process')
    const cmd =
      process.platform === 'win32'
        ? ['cmd', ['/c', 'start', '', dir]]
        : process.platform === 'darwin'
          ? ['open', [dir]]
          : ['xdg-open', [dir]]
    spawn(cmd[0], cmd[1], { detached: true, stdio: 'ignore' }).unref()
    json(res, 200, { ok: true, dir })
  })

  route('/dsh-ui-studio/pick-folder', async (req, res) => {
    if (req.method !== 'POST') return json(res, 405, { ok: false, message: '只接受 POST' })
    let payload = {}
    try { payload = JSON.parse((await readBody(req)) || '{}') } catch (error) {}
    let dialog = null
    try {
      const mod = await import('node:module')
      const req = mod.createRequire(import.meta.url)
      const el = req('electron')
      dialog = el && (el.dialog || (el.default && el.default.dialog))
      if (!dialog && el && typeof el === 'object' && typeof el.showOpenDialog === 'function') dialog = el
    } catch (error) { dialog = null }
    if (!dialog || typeof dialog.showOpenDialog !== 'function') {
      if (payload && payload.dry) return json(res, 200, { ok: false, code: 'fallback-powershell' })
      const ps = [
        'Add-Type -AssemblyName System.Windows.Forms',
        '$d = New-Object System.Windows.Forms.FolderBrowserDialog',
        '$d.Description = "选择导出目录"',
        '$d.SelectedPath = "' + String(HOME).replace(/\\/g, '\\\\') + '"',
        'if ($d.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) { $d.SelectedPath } else { "" }',
      ].join('; ')
      const { execFile } = await import('node:child_process')
      const out = await new Promise((resolve) => {
        execFile('powershell', ['-NoProfile', '-STA', '-Command', ps], { windowsHide: true, timeout: 120000 }, (error, stdout) => resolve(error ? '' : String(stdout || '').trim()))
      })
      if (!out) return json(res, 200, { ok: false, code: 'cancelled' })
      const dir = path.resolve(out)
      if (dir !== HOME && !dir.startsWith(HOME + path.sep)) {
        return json(res, 400, { ok: false, message: '为了安全，导出目录只能放在当前用户主目录内' })
      }
      return json(res, 200, { ok: true, dir, via: 'powershell' })
    }
    if (payload && payload.dry) return json(res, 200, { ok: true, via: 'electron' })
    let start = HOME
    try { start = resolveTarget(payload.dir || defaultDir()) } catch (error) { start = HOME }
    let picked
    try {
      picked = await dialog.showOpenDialog({ title: '选择导出目录', defaultPath: start, properties: ['openDirectory', 'createDirectory'] })
    } catch (error) {
      return json(res, 500, { ok: false, message: String((error && error.message) || error) })
    }
    if (!picked || picked.canceled || !picked.filePaths || !picked.filePaths[0]) {
      return json(res, 200, { ok: false, code: 'cancelled' })
    }
    const dir = path.resolve(picked.filePaths[0])
    if (dir !== HOME && !dir.startsWith(HOME + path.sep)) {
      return json(res, 400, { ok: false, message: '为了安全，导出目录只能放在当前用户主目录内' })
    }
    return json(res, 200, { ok: true, dir })
  })

  route('/dsh-ui-studio/ai-dsh', async (req, res) => {
    if (req.method !== 'POST') return json(res, 405, { ok: false, message: '只接受 POST' })
    const text = await readBody(req)
    let payload
    try { payload = JSON.parse(text) } catch (error) { return json(res, 400, { ok: false, message: '请求体不是合法 JSON' }) }
    const prompt = String(payload.prompt || '').trim()
    if (!prompt) return json(res, 400, { ok: false, message: '提示词是空的' })
    const W = Number(payload.w) || 900
    const H = Number(payload.h) || 640
    const subs = ctx.get('subagents')
    if (!subs || typeof subs.startActivation !== 'function') {
      return json(res, 200, { ok: false, code: 'no-subagents', message: '这台机器上的 DSH 没有子 agent 服务' })
    }
    const agents = ctx.get('agents')
    let parent = null
    try {
      const roots = agents && typeof agents.roots === 'function' ? agents.roots() : []
      parent = (roots && roots[0]) || (agents && typeof agents.list === 'function' ? (agents.list() || [])[0] : null)
    } catch (error) { parent = null }
    if (!parent) return json(res, 200, { ok: false, code: 'no-parent', message: '当前没有可用的会话可作为父 agent' })
    let provider = ''
    try {
      const names = (typeof subs.list === 'function' ? subs.list() : []) || []
      provider = names.indexOf('local') >= 0 ? 'local' : names[0] || ''
    } catch (error) { provider = '' }
    if (!provider) return json(res, 200, { ok: false, code: 'no-provider', message: '没有可用的子 agent 提供方' })
    const sys = [
      '你是 UI 布局生成器。只输出 JSON 对象，不要解释。',
      '格式：{"els":[{"kind":"rect|text|button|shape|divider","x":0,"y":0,"w":100,"h":40,"name":"名称","props":{"text":"文字","shape":"ring"},"style":{"bg":"#ffffff","color":"#243044","fs":13,"radius":8,"anim":"fadeUp","animDur":520,"animDelay":80}}],"page":{"bg":"#f7f9fc","fx":{"name":"sakura","count":60,"speed":60,"size":3,"color":"#ffb7c5","op":55}}}',
    ].concat(genCatalogLines(W, H)).join(String.fromCharCode(10))
    const schema = {
      type: 'object',
      properties: {
        els: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              kind: { type: 'string', enum: ['rect', 'text', 'button', 'shape', 'divider'] },
              x: { type: 'number' }, y: { type: 'number' }, w: { type: 'number' }, h: { type: 'number' },
              name: { type: 'string' }, text: { type: 'string' },
              props: {
                type: 'object',
                properties: { text: { type: 'string' }, shape: { type: 'string' } },
                additionalProperties: true,
              },
              style: {
                type: 'object',
                properties: {
                  bg: { type: 'string' }, color: { type: 'string' }, fs: { type: 'number' }, fw: { type: 'number' },
                  radius: { type: 'number' }, anim: { type: 'string' }, animDur: { type: 'number' }, animDelay: { type: 'number' },
                },
                additionalProperties: true,
              },
            },
            required: ['kind', 'x', 'y', 'w', 'h'],
            additionalProperties: true,
          },
        },
        page: {
          type: 'object',
          properties: {
            bg: { type: 'string' },
            fx: {
              type: 'object',
              properties: {
                name: { type: 'string' }, count: { type: 'number' }, speed: { type: 'number' },
                size: { type: 'number' }, color: { type: 'string' }, op: { type: 'number' },
              },
              required: ['name'],
              additionalProperties: true,
            },
          },
          additionalProperties: true,
        },
      },
      required: ['els'],
      additionalProperties: false,
    }
    const ac = new AbortController()
    let activation
    try {
      activation = await subs.startActivation({
        provider,
        label: 'ui-gen',
        request: { prompt: [{ type: 'text', text: sys + String.fromCharCode(10) + '用户要求：' + prompt }], parent, outputSchema: schema },
        signal: ac.signal,
        delivery: 'caller',
      })
    } catch (error) {
      return json(res, 200, { ok: false, code: 'dsh-start', message: String((error && error.message) || error) })
    }
    let result
    try {
      result = await activation.result
    } catch (error) {
      try { await activation.dispose() } catch (e) {}
      return json(res, 200, { ok: false, code: 'dsh-await', message: String((error && error.message) || error) })
    }
    try { await activation.dispose() } catch (e) {}
    const stop = (result && result.stopReason) || 'unknown'
    if (stop !== 'completed') {
      return json(res, 200, {
        ok: false,
        code: 'dsh-' + stop,
        status: (result && result.failure && result.failure.status) || undefined,
        message: (result && (result.diagnostic || result.failure && result.failure.message)) || ('DSH 生成未完成：' + stop),
      })
    }
    const els = result && result.structured && result.structured.els
    if (!Array.isArray(els)) {
      return json(res, 200, { ok: false, code: 'dsh-shape', message: 'DSH 没有按约定格式返回元素', raw: String((result && result.output && JSON.stringify(result.output)) || '').slice(0, 400) })
    }
    const page = (result && result.structured && result.structured.page) || null
    log('ai-dsh ok provider=' + provider + ' els=' + els.length + (page && page.fx && page.fx.name ? ' fx=' + page.fx.name : ''))
    json(res, 200, { ok: true, els, page, provider, stopReason: stop })
  })

  route('/dsh-ui-studio/ai', async (req, res) => {
    if (req.method !== 'POST') return json(res, 405, { ok: false, message: '只接受 POST' })
    const text = await readBody(req)
    let payload
    try {
      payload = JSON.parse(text)
    } catch (error) {
      return json(res, 400, { ok: false, message: '请求体不是合法 JSON' })
    }
    const cfg = payload.cfg || {}
    const baseUrl = String(cfg.url || '').trim().replace(/\/+$/, '')
    const apiKey = String(cfg.key || '').trim()
    const model = String(cfg.model || '').trim()
    const prompt = String(payload.prompt || '').trim()
    if (!prompt) return json(res, 400, { ok: false, message: '提示词是空的' })
    if (!baseUrl || !model) {
      return json(res, 400, {
        ok: false,
        message: '还没配置 AI：请先在面板里填「接口地址」和「模型名」，以及 API Key（本地模型可留空）',
      })
    }
    const W = Number(payload.w) || 900
    const H = Number(payload.h) || 640
    const sys = [
      '你是 UI 布局生成器。只输出一个 JSON 对象，不要解释、不要代码围栏。',
      '格式：{"els":[{"kind":"rect|text|button|shape|divider","x":0,"y":0,"w":100,"h":40,"name":"名称","style":{...},"props":{...}}],"page":{"bg":"#f7f9fc","fx":{"name":"sakura","count":60,"speed":60,"size":3,"color":"#ffb7c5","op":55}}}',
      '坐标单位是画布像素，所有元素必须落在画布内且互不重叠。',
      'text 元素用 props.text 放文字；style 可用 bg/color/fs/fw/radius/align/padding/anim/animDur/animDelay。',
    ].concat(genCatalogLines(W, H)).join(String.fromCharCode(10))
    let reply
    try {
      const r = await fetch(baseUrl + '/chat/completions', {
        method: 'POST',
        headers: Object.assign({ 'content-type': 'application/json' }, apiKey ? { authorization: 'Bearer ' + apiKey } : {}),
        body: JSON.stringify({
          model,
          temperature: 0.2,
          messages: [
            { role: 'system', content: sys },
            { role: 'user', content: prompt },
          ],
        }),
      })
      const bodyText = await r.text()
      if (!r.ok) return json(res, 502, { ok: false, message: 'AI 接口返回 ' + r.status + '：' + bodyText.slice(0, 300) })
      reply = JSON.parse(bodyText)
    } catch (error) {
      return json(res, 502, { ok: false, message: '调用 AI 失败：' + String((error && error.message) || error) })
    }
    let content = ''
    try {
      content = (reply.choices && reply.choices[0] && reply.choices[0].message && reply.choices[0].message.content) || ''
    } catch (error) {
      content = ''
    }
    content = String(content).trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim()
    let parsed
    try {
      parsed = JSON.parse(content)
    } catch (error) {
      return json(res, 502, { ok: false, message: 'AI 返回的不是 JSON：' + content.slice(0, 200) })
    }
    const els = Array.isArray(parsed && parsed.els) ? parsed.els : Array.isArray(parsed) ? parsed : []
    if (!els.length) return json(res, 502, { ok: false, message: 'AI 没给出任何元素，换个说法再试' })
    json(res, 200, { ok: true, els: els.slice(0, 30), page: (parsed && parsed.page) || null })
  })

  route('/dsh-ui-studio/export', async (req, res) => {
    if (req.method !== 'POST') return json(res, 405, { ok: false, message: '只接受 POST' })
    const text = await readBody(req)
    let payload
    try {
      payload = JSON.parse(text)
    } catch (error) {
      return json(res, 400, { ok: false, message: '请求体不是合法 JSON' })
    }
    const dir = resolveTarget(payload.dir)
    const files = Array.isArray(payload.files) ? payload.files : []
    if (!files.length) return json(res, 400, { ok: false, message: '没有要写出的文件' })
    if (files.length > 200) return json(res, 400, { ok: false, message: '文件数量过多' })

    const written = []
    for (const item of files) {
      const full = resolveFile(dir, item && item.path)
      await mkdir(path.dirname(full), { recursive: true })
      const data =
        item.base64 != null ? Buffer.from(String(item.base64), 'base64') : Buffer.from(String(item.text || ''), 'utf8')
      await writeFile(full, data)
      written.push({ path: path.relative(dir, full), bytes: data.length })
    }
    log(`导出完成：${dir}（${written.length} 个文件）`)
    json(res, 200, { ok: true, dir, files: written })
  })

  log('dsh-ui-studio host half loaded（导出路由已注册）')
}
