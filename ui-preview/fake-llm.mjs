// 验收用假 OpenAI 兼容服务（127.0.0.1:8000）。
// 用法：node fake-llm.mjs [models|chatonly]
//   models  ：GET /v1/models 返回两个模型（默认）
//   chatonly：GET /v1/models 返回 404，只保留 POST /v1/chat/completions
import http from 'node:http'

const MODE = process.argv[2] || 'models'
const server = http.createServer((req, res) => {
  const url = req.url || ''
  const send = (code, obj) => {
    res.writeHead(code, { 'content-type': 'application/json', 'access-control-allow-origin': '*' })
    res.end(JSON.stringify(obj))
  }
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return }
  if (url.startsWith('/v1/models')) {
    if (MODE === 'chatonly') { send(404, { error: { message: 'no models endpoint' } }); return }
    send(200, { object: 'list', data: [{ id: 'fake-small', object: 'model' }, { id: 'fake-large', object: 'model' }] })
    return
  }
  if (url.startsWith('/v1/chat/completions')) {
    req.resume()
    req.on('end', () => send(200, { id: 'x', object: 'chat.completion', choices: [{ index: 0, message: { role: 'assistant', content: 'pong' }, finish_reason: 'stop' }], usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 } }))
    return
  }
  send(404, { error: { message: 'not found ' + url } })
})
server.listen(8000, '127.0.0.1', () => console.log('fake llm on 8000 mode=' + MODE))
