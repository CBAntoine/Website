// node build.mjs: writes the whole site to dist/
import { mkdirSync, rmSync, writeFileSync, cpSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pages } from './src/pages.js';
import { SITE } from './src/config.js';
import { stairs } from './src/lib/stairs.js';
import { stairPack } from './src/lib/packs.js';

const out = 'dist';
const write = (path, data) => { const f = join(out, path); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, data); };

rmSync(out, { recursive: true, force: true });
cpSync('static', out, { recursive: true });
cpSync('src/lib', `${out}/lib`, { recursive: true });
cpSync('src/app', `${out}/app`, { recursive: true });
cpSync('src/style.css', `${out}/style.css`);
for (const p of pages) write(p.path.endsWith('/') ? p.path + 'index.html' : p.path, p.html);

const listed = pages.filter(p => p.index).map(p => SITE + p.path);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${listed.map(u => `<url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
write('sample-stringer-21-inch-rise.pdf', stairPack(stairs({ rise: 21 })));
console.log(`${pages.length} pages, ${listed.length} in the sitemap`);
