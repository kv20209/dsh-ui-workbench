// 复现 EAC 下载曼波时可能遇到的网络错误：用 Node 原生 fetch 逐个探资源地址。
const urls = [
  ['engine(codeload)', 'https://codeload.github.com/RVC-Boss/GPT-SoVITS/zip/d7c2210da8c013e81a94bfc7b811a477c99fd506'],
  ['voice(github releases)', 'https://github.com/Tsukimisaka/MamboTTS/releases/download/v1.2.1/MamboTTS-v1.2.1-full.zip'],
  ['hf-roberta', 'https://huggingface.co/lj1995/GPT-SoVITS/resolve/8f8857563c040d542de108a2c18b0425abd6c9c5/chinese-roberta-wwm-ext-large/config.json'],
];

for (const [name, url] of urls) {
  const started = Date.now();
  try {
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(new Error('client timeout 20s')), 20000);
    const r = await fetch(url, { headers: { Range: 'bytes=0-1023' }, signal: ac.signal });
    clearTimeout(timer);
    const buf = await r.arrayBuffer();
    console.log(`${name}: HTTP ${r.status} ${r.statusText} bytes=${buf.byteLength} in ${Date.now() - started}ms`);
  } catch (e) {
    console.log(`${name}: FAILED in ${Date.now() - started}ms → ${e.name}: ${e.message}`);
    if (e.cause) console.log(`   cause: ${e.cause.code || ''} ${e.cause.message || e.cause}`);
  }
}
