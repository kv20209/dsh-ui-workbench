import fs from 'node:fs'
const L = fs.readFileSync('plugin/client.js', 'utf8').split('\n')
for (let i = 5348; i <= 5358; i++) console.log(i + 1, JSON.stringify(L[i]))
