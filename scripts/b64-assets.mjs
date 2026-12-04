// Convierte los binarios de dist/ (.pack, .bin, .mid) a base64 con extensión .txt, para publicar la web
// como artefacto de Claude (que solo sirve ciertas extensiones). Se usa en `npm run build:artifact`;
// src/web/b64assets.ts los decodifica al vuelo.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.argv[2] || 'dist');
let n = 0;
const walk = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) walk(f);
    else if (/\.(pack|bin|mid)$/.test(e.name)) {
      fs.writeFileSync(f + '.txt', fs.readFileSync(f).toString('base64'));
      fs.unlinkSync(f);
      n++;
    } else if (/\.map$/.test(e.name) || e.name === '_headers') fs.unlinkSync(f);
  }
};
walk(root);
console.log(`${n} binarios convertidos a base64 en ${root}`);
