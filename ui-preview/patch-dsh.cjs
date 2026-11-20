const fs=require('fs')
const base='C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/'

// ---- host: add /ai-dsh route before the /ai route ----
let h=fs.readFileSync(base+'index.js','utf8').replace(/\r\n/g,'\n')
const anchor="  route('/dsh-ui-studio/ai', async (req, res) => {"
if(!h.includes(anchor)) throw new Error('anchor missing')
const dsh=`  route('/dsh-ui-studio/ai-dsh', async (req, res) => {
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
      '格式：{"els":[{"kind":"rect|text|button|shape|divider","x":0,"y":0,"w":100,"h":40,"name":"名称","props":{"text":"文字"},"style":{"bg":"#ffffff","color":"#243044","fs":13,"radius":8}}]}',
      '画布宽 ' + W + ' 像素、高 ' + H + ' 像素；所有元素落在画布内、互不重叠；最多 25 个元素。',
    ].join('\n')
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
            },
            required: ['kind', 'x', 'y', 'w', 'h'],
            additionalProperties: true,
          },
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
        request: { prompt: [{ type: 'text', text: sys + '\n\n用户要求：' + prompt }], parent, outputSchema: schema },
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
    log('ai-dsh ok provider=' + provider + ' els=' + els.length)
    json(res, 200, { ok: true, els, provider, stopReason: stop })
  })

`
h=h.replace(anchor, dsh+anchor)
fs.writeFileSync(base+'index.js',h,'utf8')
console.log('host route added')
