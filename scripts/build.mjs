import { cp, mkdir, rm, readFile, writeFile } from 'node:fs/promises';
import { escapeHtml } from './catalogue.mjs';
import { fileExists, loadListening, pages, renderLabel } from './label.mjs';
import { applySeo, seoSettings } from './seo.mjs';

const root = new URL('../', import.meta.url);
const dist = new URL('dist/', root);
const seo = seoSettings(process.env);
const tracks = await loadListening();
const output = new Map();

for (const page of pages) {
  const source = await readFile(new URL(page.file, root), 'utf8');
  const html = await renderLabel(source, tracks);
  const artistImage = html.match(/<img class="artist-editorial" src="([^"]+)"[^>]*? alt="([^"]+)" width="(\d+)" height="(\d+)"/);
  const image = artistImage && page.path?.startsWith('/artistas/')
    ? { path: artistImage[1], alt: artistImage[2], width: Number(artistImage[3]), height: Number(artistImage[4]) }
    : undefined;
  output.set(page.file, applySeo(html, { ...seo, page: page.path ? { ...page, image } : undefined }));
}

const resources = new Set([
  '/sonora.css', '/label.css', '/site.js', '/logo.js', '/deck.js',
  '/assets/fonts/anybody-latin-wdth-wght.woff2', '/assets/fonts/OFL-anybody.txt',
  '/assets/fonts/archivo-latin-wght-normal.woff2', '/assets/fonts/OFL-archivo.txt',
  '/assets/fonts/instrument-sans-latin.woff2', '/assets/fonts/OFL-instrument-sans.txt',
  '/assets/img/paper-grain.svg',
  '/assets/identidade/favicon.png', '/assets/identidade/apple-touch-icon.png',
  '/assets/identidade/assinatura-horizontal.webp',
  '/assets/identidade/assinatura-principal.webp',
  '/assets/identidade/vinil-poster.webp', '/assets/identidade/vinil-poster-mobile.webp',
  '/assets/identidade/capas-de-vinil.webp',
  '/assets/identidade/mesa.webp', '/assets/identidade/mesa-800.webp',
]);

for (const html of output.values()) {
  for (const [, path] of html.matchAll(/\b(?:src|href)="(\/assets\/artists\/[^"]+)"/g)) resources.add(path);
  for (const [, list] of html.matchAll(/\bsrcset="([^"]+)"/g)) {
    for (const candidate of list.split(',')) resources.add(candidate.trim().split(/\s+/)[0]);
  }
}
if (tracks.length) {
  resources.add('/player.css');
  resources.add('/player.js');
  for (const { mp3, aac } of tracks) {
    resources.add(mp3);
    resources.add(aac);
  }
}

for (const path of resources) {
  if (!await fileExists(path)) throw new Error(`Arquivo público não encontrado: ${path}`);
}

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
for (const path of resources) {
  const target = new URL(path.slice(1), dist);
  await mkdir(new URL('./', target), { recursive: true });
  await cp(new URL(path.slice(1), root), target);
}
for (const [path, html] of output) {
  const target = new URL(path, dist);
  await mkdir(new URL('./', target), { recursive: true });
  await writeFile(target, html);
}

const robots = 'User-agent: *\nAllow: /\n' + (seo.index ? `\nSitemap: ${seo.origin}/sitemap.xml\n` : '');
await writeFile(new URL('robots.txt', dist), robots);
if (seo.index) {
  const urls = pages.filter(page => page.path).map(({ path }) => `  <url><loc>${escapeHtml(seo.origin + path)}</loc></url>`);
  await writeFile(new URL('sitemap.xml', dist), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
}
console.log(`Abt Sonora: ${output.size} páginas em dist/. ${tracks.length} faixas no player. Indexação ${seo.index ? 'liberada' : 'bloqueada'}.`);
