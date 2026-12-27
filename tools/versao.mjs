// Manifestos de versão. "fabrica": o que vai dentro do APK. "publicar": envelope assinado para a app descarregar.
// node versao.mjs fabrica <saida> | node versao.mjs publicar <saida> <base> <chave.pem>
import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; const [, , modo, saida, base, chave] = process.argv, raiz = new URL('../app/', import.meta.url).pathname, info = JSON.parse(fs.readFileSync(new URL('../versao-atual.json', import.meta.url)));
const files = {}; (function anda(d) { for (const f of fs.readdirSync(d).sort()) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? anda(p) : files[path.relative(raiz, p).split(path.sep).join('/')] = crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'); } })(raiz);
const m = JSON.stringify({ v: info.v, name: info.name, shell: info.shell, ...(base ? { base } : {}), files });
fs.writeFileSync(saida, modo === 'fabrica' ? m : JSON.stringify({ m, s: crypto.sign('sha256', Buffer.from(m), fs.readFileSync(chave)).toString('hex') })); console.log(modo, info.name, 'v' + info.v, Object.keys(files).length, 'ficheiros');
