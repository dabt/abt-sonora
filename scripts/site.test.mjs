import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadListening, pages, renderLabel, slugify } from './label.mjs';
import { ANALYTICS_TAG, applySeo, seoSettings } from './seo.mjs';
const root = new URL('../', import.meta.url);

test('metadados funcionam com e sem domínio e preservam noindex até lançamento', async () => {
  const html = await readFile(new URL('index.html', root), 'utf8');
  const page = { path: '/', name: 'Abt Sonora' };
  const origin = 'https://sonora.example.com';
  const local = applySeo(html);
  assert.doesNotMatch(local, /<!--seo-->|rel="canonical"|application\/ld\+json/);
  assert.match(local, /content="noindex, nofollow"/);
  const production = applySeo(html, { origin, index: true, page });
  assert.match(production, /content="index, follow, max-image-preview:large"/);
  assert.match(production, /href="https:\/\/sonora.example.com\/"/);
  assert.match(production, /<title>Abt Sonora \|/);
  assert.match(production, /og:site_name" content="Abt Sonora"/);
  assert.match(production, /og:locale" content="pt_BR"/);
  const schema = JSON.parse(production.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
  assert.ok(schema['@graph'].some(item => item['@type'] === 'WebSite' && item.name === 'Abt Sonora' && item.url === `${origin}/`));
  assert.ok(schema['@graph'].some(item => item['@type'] === 'Organization' && item.name === 'Abt Sonora' && item.logo.height === 180));
  const errorPage = await readFile(new URL('404.html', root), 'utf8');
  assert.doesNotMatch(applySeo(errorPage, { origin, index: true }), /rel="canonical"|application\/ld\+json/);
  assert.match(applySeo(errorPage, { origin, index: true }), /content="noindex, nofollow"/);
});

test('sem áudio autorizado, a home mantém a seção Ouvir sem controles ou arquivos de demonstração', async () => {
  const source = await readFile(new URL('index.html', root), 'utf8');
  const html = await renderLabel(source, []);
  assert.match(html, /id="listen"/);
  assert.match(html, /id="vitrola"/);
  assert.doesNotMatch(html, /data-record-player|player\.js|<audio|escutas\//);
  assert.doesNotMatch(html, /<!--(?:label-player|label-mini|listen:)/);
  assert.doesNotMatch(html, /Quero ser avisado|listen-address|subject=/);
  assert.match(html, /<div class="premieres-notify">\s*<p>Todos chegam ao Spotify, à Apple Music e às outras plataformas de streaming nas datas acima\.<\/p>\s*<\/div>/);
  // Adesivo em cada capa, decorativo, com o formato e a data do disco completo.
  assert.match(html, /<span class="sleeve-sticker" aria-hidden="true"><span>Álbum<\/span><b>5 fev<\/b><span>2027<\/span><\/span>/);
  assert.match(html, /<span class="sleeve-sticker" aria-hidden="true"><span>EP<\/span><b>5 fev<\/b><span>2027<\/span><\/span>/);
  assert.doesNotMatch(html, /<span>Estreia<\/span>/);
  // Calendário: duas paradas em ordem, com o que sai em cada data.
  const stops = [...html.matchAll(/<li class="premiere">[\s\S]*?<\/ul>/g)].map(([stop]) => stop);
  assert.equal(stops.length, 2);
  assert.match(stops[0], /<time datetime="2027-01-08"><span class="visually-hidden">8 de janeiro de 2027<\/span>/);
  assert.deepEqual([...stops[0].matchAll(/<small>([^<]+)<\/small><\/span><\/li>/g)].map(([, credit]) => credit), ['Single de People in Pictures', 'Single de East of Monday']);
  assert.match(stops[1], /<time datetime="2027-02-05"><span class="visually-hidden">5 de fevereiro de 2027<\/span>/);
  assert.match(stops[1], /<a href="\/lancamentos\/#pacific-days">Pacific Days<\/a>[\s\S]*<a href="\/lancamentos\/#east-of-monday">Before Monday Comes<\/a>/);
  assert.match(html, /nothing-left-to-lose-single-192\.webp/);
  assert.doesNotMatch(html, /release-soon|em breve/i);
  assert.doesNotMatch(html, /label-listen-link|href="\/#listen"/);
  assert.match(html, /<h2 id="listen-title">Próximos lançamentos<\/h2>/);
  assert.match(html, /Álbum · 10 faixas/);
  assert.match(html, /EP · 5 faixas/);
  assert.doesNotMatch(html, /<!--count:/);
});

test('páginas de disco listam as datas do single e do disco completo', async () => {
  const source = await readFile(new URL('lancamentos/index.html', root), 'utf8');
  const html = await renderLabel(source, []);
  assert.equal((html.match(/<dl class="release-dates">/g) || []).length, 2);
  assert.match(html, /<dt>Single Pacific Days<\/dt><dd><time datetime="2027-01-08">8 de janeiro de 2027<\/time><\/dd>/);
  assert.match(html, /<dt>EP completo<\/dt><dd><time datetime="2027-02-05">5 de fevereiro de 2027<\/time><\/dd>/);
  assert.doesNotMatch(html, /<!--(?:sticker|dates|listen):/);
});

test('nomes dos arquivos de áudio ignoram acentos, apóstrofos e pontuação', () => {
  assert.equal(slugify('West Coast State of Mind'), 'west-coast-state-of-mind');
  assert.equal(slugify("Don't Look Back"), 'dont-look-back');
  assert.equal(slugify('Coração, Outra Vez!'), 'coracao-outra-vez');
});

test('áudio disponível chega à vitrola na ordem dos lançamentos e habilita os links de escuta', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'sonora-listening-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const base = pathToFileURL(directory + '/');
  const recordings = {
    'people-in-pictures': ['somewhere-in-the-sun.mp3', 'somewhere-in-the-sun.m4a', 'salt-in-the-air.mp3', 'salt-in-the-air.m4a'],
    'east-of-monday': ['under-my-skin.mp3', 'under-my-skin.m4a', 'nothing-left-to-lose.mp3', 'nothing-left-to-lose.m4a', 'good-for-nothing.mp3'],
  };
  for (const [artist, files] of Object.entries(recordings)) {
    const audio = new URL(`assets/artists/${artist}/audio/`, base);
    await mkdir(audio, { recursive: true });
    for (const file of files) await writeFile(new URL(file, audio), '');
  }
  const tracks = await loadListening(base);
  assert.deepEqual(tracks.map(track => track.title), ['Salt in the Air', 'Somewhere in the Sun', 'Nothing Left to Lose', 'Under My Skin']);
  assert.equal(tracks[0].cover, '/assets/artists/people-in-pictures/pacific-days.webp');

  const source = await readFile(new URL('index.html', root), 'utf8');
  const html = await renderLabel(source, tracks);
  assert.match(html, /data-record-player/);
  assert.match(html, /data-record-mini/);
  assert.match(html, /<audio controls preload="none"/);
  assert.match(html, /salt-in-the-air\.m4a" type="audio\/mp4"/);
  assert.equal((html.match(/data-record-track=/g) || []).length, 4);
  assert.equal((html.match(/Ouvir na Abt Sonora/g) || []).length, 2);
  assert.doesNotMatch(html, /\{\{|escutas\/|listen-empty/);
  assert.match(html, /class="label-listen-link"/);
  assert.match(html, /<h2 id="listen-title">Ouvir<\/h2>/);
});

test('configuração preserva prévias protegidas e usa a origem canônica de produção', () => {
  const host = 'sonora.example.com';
  assert.equal(seoSettings({}).index, false);
  assert.deepEqual(seoSettings({ VERCEL_ENV: 'production', VERCEL_PROJECT_PRODUCTION_URL: host }), { origin: `https://${host}`, index: true });
  assert.equal(seoSettings({ VERCEL_ENV: 'preview', INDEXAR: '1' }).index, false);
  assert.equal(seoSettings({ VERCEL_ENV: 'production', INDEXAR: '0' }).index, false);
  assert.deepEqual(seoSettings({ INDEXAR: '1', SITE_URL: `https://${host}/` }), { origin: `https://${host}`, index: true });
  for (const SITE_URL of ['javascript:alert(1)', `https://${host}/sobre/`, `https://${host}/?foo=1`, `https://user@${host}`]) {
    assert.throws(() => seoSettings({ SITE_URL }));
  }
  assert.throws(() => seoSettings({ INDEXAR: '1', SITE_URL: '' }));
});

test('compartilhamento escapa título e imagem e monta a trilha de navegação', () => {
  const title = 'Som &quot;cru&quot; &lt;/script&gt; | Abt Sonora';
  const html = `<html><head><title>${title}</title>\n<meta name="description" content="Teste">\n  <!--analytics-->\n  <!--seo-->\n  <!--/seo--></head></html>`;
  const path = '/artistas/teste/';
  const origin = 'https://sonora.example.com';
  const breadcrumbs = [{ name: 'Início', path: '/' }, { name: 'Som "cru" </script>', path }];
  const image = { path: '/assets/artists/teste/editorial.webp', alt: 'Cobre & sombra' };
  const out = applySeo(html, { origin, index: true, page: { path, name: 'Som "cru" </script>', image, breadcrumbs } });
  assert.ok(out.includes(`og:title" content="${title}"`));
  assert.ok(out.includes(`<meta property="og:image" content="${origin}${image.path}">`));
  assert.match(out, /og:image:alt" content="Cobre &amp; sombra"/);
  assert.doesNotMatch(out, /og:image:width|og:image:height/);
  const json = out.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1];
  assert.doesNotMatch(json, /<\/script>/);
  const trail = JSON.parse(json)['@graph'].find(item => item['@type'] === 'BreadcrumbList');
  assert.deepEqual(trail.itemListElement.map(({ name, item }) => [name, item]), breadcrumbs.map(entry => [entry.name, origin + entry.path]));
});

test('analytics entra em todas as páginas só na publicação indexável', async () => {
  const origin = 'https://sonora.example.com';
  for (const page of pages) {
    const html = await readFile(new URL(page.file, root), 'utf8');
    assert.equal((html.match(/^[ \t]*<!--analytics-->$/gm) || []).length, 1, `${page.file} precisa de um marcador <!--analytics-->`);
    assert.doesNotMatch(html, /core-in\.abt\.dev\.br/, `${page.file} não deve trazer a tag fixa`);
    const seoPage = page.path ? { path: page.path, name: page.name } : undefined;
    const production = applySeo(html, { origin, index: true, page: seoPage });
    assert.equal(production.split(ANALYTICS_TAG).length - 1, 1, `${page.file} em produção`);
    for (const preview of [applySeo(html), applySeo(html, { origin, index: false, page: seoPage })]) {
      assert.doesNotMatch(preview, /core-in\.abt\.dev\.br|<!--analytics-->/, `${page.file} fora de produção`);
    }
  }
  assert.throws(() => applySeo('<html><head></head></html>'), /<!--analytics-->/);
});
