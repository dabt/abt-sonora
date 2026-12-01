import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { validateCatalogue, renderCatalogue, renderProject } from './catalogue.mjs';
import { loadListening, renderLabel } from './label.mjs';
import { applySeo, seoSettings } from './seo.mjs';
const root = new URL('../', import.meta.url);
const fixture = { slug: 'estudo-de-teste', titulo: 'Estudo <de teste>', descricao: 'Som & imagem', categoria: 'musica', estado: 'publicado', capa: '/assets/img/frequencia.webp', capaAlt: 'Formas de cobre', contexto: ['Um teste, sem publicação.'], creditos: [{ funcao: 'Direção', nome: 'Pessoa de teste' }], links: [{ titulo: 'Canal', url: 'https://example.com/' }] };
// The legacy catalogue renderer remains available for the archived project sources.
const legacyListing = `<!--count:start--><!--count:end-->
  <!--catalogue:start--><p>Ainda não há obras publicadas.</p>
  <a href="/#laboratorio">Experimentar os arranjos</a><!--catalogue:end-->`;

test('catálogo vazio mantém apresentação honesta e não cria filtros ou links de obras', () => {
  const output = renderCatalogue(legacyListing, validateCatalogue([]));
  assert.match(output, /Ainda não há obras publicadas/);
  assert.match(output, /href="\/#laboratorio">Experimentar os arranjos/);
  assert.doesNotMatch(output, /data-filter=|href="\/projetos\//);
});

test('publica somente obras aprovadas, com filtros reais e página acessível sem JavaScript', () => {
  const draft = { ...fixture, slug: 'rascunho-secreto', estado: 'rascunho', titulo: 'Título privado' };
  const other = { ...fixture, slug: 'outro-teste', categoria: 'audiovisual' };
  const projects = validateCatalogue([fixture, other, draft]);
  const output = renderCatalogue(legacyListing, projects);
  assert.match(output, /href="\/projetos\/estudo-de-teste\/"/);
  assert.match(output, /data-filter="musica"/);
  assert.match(output, /2 trabalhos publicados/);
  assert.doesNotMatch(output, /Experimentar os arranjos/);
  assert.doesNotMatch(output, /Título privado|rascunho-secreto/);
  assert.match(output, /Estudo &lt;de teste&gt;/);
});

test('dados inseguros ou inconsistentes impedem publicação', () => {
  for (const change of [ { slug: '../escape' }, { categoria: 'toString' }, { capa: 'https://example.com/remote.jpg' }, { audio: '/assets/audio/../arquivo.mp3' }, { links: [{ titulo: 'X', url: 'javascript:alert(1)' }] }, { estado: 'qualquer' }, { ano: '2026' } ]) {
    assert.throws(() => validateCatalogue([{ ...fixture, ...change }]));
  }
  assert.throws(() => validateCatalogue([fixture, fixture]));
});

test('modelo da obra escapa conteúdo e não cria mídias ou créditos vazios', async () => {
  const template = await readFile(new URL('scripts/project-template.html', root), 'utf8');
  const output = renderProject(template, fixture);
  assert.match(output, /<h1>Estudo &lt;de teste&gt;<\/h1>/);
  assert.match(output, /Direção/);
  assert.doesNotMatch(output, /<audio|<video|\{\{TITLE\}\}/);
  const withMedia = renderProject(template, { ...fixture, audio: '/assets/audio/teste.mp3', video: '/assets/video/teste.mp4' });
  assert.match(withMedia, /<audio controls preload="none"/);
  assert.match(withMedia, /<video controls playsinline preload="none"/);
  assert.doesNotMatch(withMedia, /autoplay/);
});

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
  assert.match(html, /Quero ser avisado/);
  assert.equal((html.match(/Em breve no Spotify e na Apple Music/g) || []).length, 2);
  assert.match(html, /chegam em breve ao Spotify e à Apple Music/);
  assert.doesNotMatch(html, /label-listen-link/);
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

test('ficha usa capa própria, trilha de navegação e escapa dados de compartilhamento', async () => {
  const template = await readFile(new URL('scripts/project-template.html', root), 'utf8');
  const project = { ...fixture, titulo: 'Som "cru" </script>', capaAlt: 'Cobre & sombra' };
  const path = `/projetos/${project.slug}/`;
  const origin = 'https://sonora.example.com';
  const breadcrumbs = [{ name: 'Início', path: '/' }, { name: 'Projetos', path: '/trabalhos/' }, { name: project.titulo, path }];
  const html = applySeo(renderProject(template, project), {
    origin, index: true, page: { path, name: project.titulo, image: { path: project.capa, alt: project.capaAlt }, breadcrumbs },
  });
  assert.match(html, /og:title" content="Som &quot;cru&quot; &lt;\/script&gt; \| Abt Sonora"/);
  assert.ok(html.includes(`<meta property="og:image" content="${origin}${project.capa}">`));
  assert.match(html, /og:image:alt" content="Cobre &amp; sombra"/);
  assert.doesNotMatch(html, /og:image:width|og:image:height/);
  const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
  const trail = schema['@graph'].find(item => item['@type'] === 'BreadcrumbList');
  assert.deepEqual(trail.itemListElement.map(({ name, item }) => [name, item]), breadcrumbs.map(entry => [entry.name, origin + entry.path]));
});
