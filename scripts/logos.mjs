// Writes site/public/logos/<name>.svg for every logo in data/rewrites.tsv, from the simple-icons package.
//   npm pack simple-icons && tar xzf simple-icons-*.tgz && bun scripts/logos.mjs package
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const pack = process.argv[2];
if (!pack) throw new Error('usage: bun scripts/logos.mjs <folder of the simple-icons package>');
const icons = JSON.parse(await readFile(`${pack}/data/simple-icons.json`, 'utf8'));
const { titleToSlug } = await import(new URL(`file://${process.cwd()}/${pack}/sdk.mjs`.replace(`${process.cwd()}//`, '/')));
const hexOf = new Map(icons.map(i => [i.slug ?? titleToSlug(i.title), i.hex]));

// The tile is white, so a pale logo gets the ink colour.
function visible(hex) {
  const [r, g, b] = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05) >= 1.5 ? hex : '1B0B0E';
}

const rows = (await readFile('data/rewrites.tsv', 'utf8')).split('\n').filter(l => l && !l.startsWith('#')).map(l => l.split('\t'));
await mkdir('site/public/logos', { recursive: true });
for (const slug of new Set(rows.map(r => r[1]))) {
  const svg = await readFile(`${pack}/icons/${slug}.svg`, 'utf8');
  const path = svg.match(/<path d="([^"]+)"/)[1];
  await writeFile(`site/public/logos/${slug}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#${visible(hexOf.get(slug) ?? '1B0B0E')}" d="${path}"/></svg>\n`);
}
