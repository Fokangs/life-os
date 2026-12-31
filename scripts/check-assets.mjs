// Fails if a local asset referenced by the source or built CSS/HTML is missing from dist.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
const web = 'apps/web', dist = `${web}/dist`;
const files = [`${web}/src/style.css`, `${web}/index.html`, `${dist}/index.html`,
  ...readdirSync(`${dist}/assets`).filter(f => f.endsWith('.css')).map(f => `${dist}/assets/${f}`)];
const refs = new Set(['/assets/aurora.svg', '/assets/noise.svg', '/assets/life-os-mark.svg']);
const bad = [];
for (const f of files) {
  const text = readFileSync(f, 'utf8');
  for (const [, url] of text.matchAll(/(?:url\(\s*['"]?|(?:src|href)=")([^'")\s]+)/g)) {
    if (/^(https?:)?\/\//.test(url)) bad.push(`remote URL in ${f}: ${url}`);
    else if (url.startsWith('/assets/')) refs.add(url);
  }
}
for (const r of refs) if (!existsSync(dist + r)) bad.push(`missing: ${r}`);
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log(`OK: ${refs.size} assets present`);
