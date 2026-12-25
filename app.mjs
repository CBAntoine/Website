// Gathers the phone app into one folder that runs on its own.
//   build.mjs puts it at dist/app/ for the web. `node app.mjs` puts it in native/www for the store apps.
import { mkdirSync, rmSync, readdirSync, readFileSync, writeFileSync, cpSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const COPY = [
  ['src/mobile/index.html', 'index.html'], ['src/mobile', 'mobile'], ['src/lib', 'lib'], ['src/config.js', 'config.js'], ['static/vendor', 'vendor'],
  ...['tape', 'pass', 'source'].map(f => [`src/app/${f}.js`, `app/${f}.js`]), ...['archivo.woff2', 'icon.svg', 'icon-192.png'].map(f => [`static/${f}`, f]),
];

export function app(out, { web = true } = {}) {
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  for (const [from, to] of COPY) cpSync(from, join(out, to), { recursive: true });
  for (const f of ['mobile/index.html', 'mobile/sw.js', 'lib/html.js']) rmSync(join(out, f));
  if (!web) return;
  const files = readdirSync(out, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => join(f.parentPath, f.name)).sort();
  const version = 'app-' + files.reduce((h, f) => h.update(f).update(readFileSync(f)), createHash('sha256')).digest('hex').slice(0, 10);
  const list = ['./', ...files.map(f => f.slice(out.length + 1)).filter(f => f !== 'index.html')];
  writeFileSync(join(out, 'sw.js'), readFileSync('src/mobile/sw.js', 'utf8').replace("VERSION = 'dev', FILES = []", `VERSION = '${version}', FILES = ${JSON.stringify(list)}`));
  return { version, files: list.length };
}

if (process.argv[1]?.endsWith('app.mjs')) app('native/www', { web: false });
