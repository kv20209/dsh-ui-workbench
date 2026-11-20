const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const anchor = `        '<div class="uis-note">OpenAI 兼容接口。本地 ollama 填 http://127.0.0.1:11434/v1，模型如 qwen2.5，Key 可留空。</div>',\n`
if (!c.includes(anchor)) throw new Error('ai note missing')
if (!c.includes('data-ai-help')) {
  const lines = [
    `        '<div class="uis-note" data-ai-help="1"><b>怎么填</b><br>' +`,
    `        '本地（免费）：先运行 ollama serve，地址填 http://127.0.0.1:11434/v1，模型填 qwen2.5，Key 留空。<br>' +`,
    `        '在线：地址填服务商的 https://…/v1，模型填对应名字，Key 填你的。<br>' +`,
    `        '两份配置都只存在本机浏览器，不会上传；没填时点「生成新画布」会提示缺哪一项。</div>',`
  ].join('\n') + '\n'
  c = c.replace(anchor, anchor + lines)
}
fs.writeFileSync(p, c, 'utf8')
console.log('ai guidance added')
