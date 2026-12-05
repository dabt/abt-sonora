import { readFile, stat } from 'node:fs/promises';
import { escapeHtml } from './html.mjs';

const root = new URL('../', import.meta.url);
export const CONTACT = 'contato@abt.dev.br';
// Sem serviço de newsletter, o aviso de lançamento é um e-mail com assunto pronto.
export const NOTIFY_HREF = `mailto:${CONTACT}?subject=Quero%20ser%20avisado%20dos%20lan%C3%A7amentos`;
export const pages = [
  { file: 'index.html', path: '/', name: 'Abt Sonora' },
  { file: 'lancamentos/index.html', path: '/lancamentos/', name: 'Lançamentos', type: 'CollectionPage' },
  { file: 'selo/index.html', path: '/selo/', name: 'O selo', type: 'AboutPage' },
  { file: 'artistas/people-in-pictures/index.html', path: '/artistas/people-in-pictures/', name: 'People in Pictures' },
  { file: 'artistas/east-of-monday/index.html', path: '/artistas/east-of-monday/', name: 'East of Monday' },
  { file: '404.html' },
];

const releases = [
  {
    artist: 'People in Pictures',
    artistSlug: 'people-in-pictures',
    title: 'Pacific Days',
    releaseSlug: 'pacific-days',
    // Âncora do disco em /lancamentos/ e ambiente de cor (classes .people e .east em label.css).
    anchor: 'pacific-days',
    world: 'people',
    kind: 'Álbum',
    releaseDate: '2027-02-05',
    single: { title: 'Pacific Days', date: '2027-01-08' },
    tracklistLabel: 'Faixas do álbum Pacific Days',
    description: 'Do álbum de estreia Pacific Days, de People in Pictures.',
    titles: [
      'Pacific Days',
      'Salt in the Air',
      'Malibu Morning',
      'Highway One',
      'Endless Summer',
      'West Coast State of Mind',
      'Golden Coast',
      'When the Sun Goes Down',
      'Somewhere in the Sun',
      'Let It Set Me Free',
    ],
  },
  {
    artist: 'East of Monday',
    artistSlug: 'east-of-monday',
    title: 'Before Monday Comes',
    releaseSlug: 'before-monday-comes',
    anchor: 'east-of-monday',
    world: 'east',
    kind: 'EP',
    releaseDate: '2027-02-05',
    single: { title: 'Nothing Left to Lose', date: '2027-01-08' },
    tracklistLabel: 'Faixas do EP Before Monday Comes',
    description: 'Do EP de estreia Before Monday Comes, de East of Monday.',
    titles: [
      'Nothing Left to Lose',
      'Under My Skin',
      'Somewhere We Belong',
      'Still Got the Night',
      'Good for Nothing',
    ],
  },
];

// "2027-02-05" vira "5 de fevereiro de 2027" ou, no adesivo, "5 fev". UTC evita que o fuso volte um dia.
const asDate = iso => new Date(`${iso}T00:00:00Z`);
const longDate = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const monthName = new Intl.DateTimeFormat('pt-BR', { month: 'long', timeZone: 'UTC' });
const shortMonth = new Intl.DateTimeFormat('pt-BR', { month: 'short', timeZone: 'UTC' });
const timeTag = iso => `<time datetime="${iso}">${longDate.format(asDate(iso))}</time>`;
const recordName = kind => (kind === 'EP' ? 'EP' : 'Álbum');

// Adesivo colado no plástico da capa, como nas lojas de disco. É decorativo: a data também está em texto na página.
function sleeveSticker({ releaseDate }) {
  const date = asDate(releaseDate);
  const month = shortMonth.format(date).replace('.', '');
  return `<span class="sleeve-sticker" aria-hidden="true"><span>Estreia</span><b>${date.getUTCDate()} ${month}</b><span>${date.getUTCFullYear()}</span></span>`;
}

// Nas páginas do disco, as duas datas em ordem: primeiro o single, depois o disco completo.
function releaseDates({ kind, releaseDate, single }, indent) {
  const rows = [
    [`Single ${escapeHtml(single.title)}`, single.date],
    [`${recordName(kind)} completo`, releaseDate],
  ].map(([label, iso]) => `${indent}  <div><dt>${label}</dt><dd>${timeTag(iso)}</dd></div>`);
  return `${indent}<dl class="release-dates">\n${rows.join('\n')}\n${indent}</dl>`;
}

// "Don't Look Back" vira "dont-look-back"; "Coração" vira "coracao".
export const slugify = title => title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export async function fileExists(path, base = root) {
  return (await stat(new URL(path.slice(1), base)).catch(error => {
    if (error.code === 'ENOENT') return null;
    throw error;
  }))?.isFile() ?? false;
}

export async function loadListening(base = root) {
  const tracks = [];
  for (const { artist, artistSlug, releaseSlug, description, titles } of releases) {
    const directory = `/assets/artists/${artistSlug}`;
    const cover = `${directory}/${releaseSlug}.webp`;
    for (const title of titles) {
      const slug = slugify(title);
      const mp3 = `${directory}/audio/${slug}.mp3`;
      const aac = `${directory}/audio/${slug}.m4a`;
      if (!await fileExists(mp3, base) || !await fileExists(aac, base)) continue;
      tracks.push({ id: `${artistSlug}-${slug}`, artist, artistSlug, title, description, cover, mp3, aac });
    }
  }
  return tracks;
}

// Calendário de estreias da home: uma parada por data, com as capas do que sai em cada uma.
function premieres() {
  const entries = releases.flatMap(release => [
    {
      date: release.single.date,
      world: release.world,
      title: release.single.title,
      credit: `Single de ${release.artist}`,
      cover: `/assets/artists/${release.artistSlug}/${slugify(release.single.title)}-single-192.webp`,
    },
    {
      date: release.releaseDate,
      world: release.world,
      title: release.title,
      credit: `${recordName(release.kind)} de ${release.artist}`,
      cover: `/assets/artists/${release.artistSlug}/${release.releaseSlug}-192.webp`,
      href: `/lancamentos/#${release.anchor}`,
    },
  ]);
  const dates = [...new Set(entries.map(entry => entry.date))].sort();
  const stops = dates.map(iso => {
    const items = entries.filter(entry => entry.date === iso).map(entry => {
      const title = entry.href ? `<a href="${entry.href}">${escapeHtml(entry.title)}</a>` : escapeHtml(entry.title);
      return `              <li class="${entry.world}"><img src="${entry.cover}" width="192" height="192" alt="" loading="lazy" decoding="async"><span><strong>${title}</strong><small>${escapeHtml(entry.credit)}</small></span></li>`;
    });
    const date = asDate(iso);
    return `          <li class="premiere">
            <h3><time datetime="${iso}"><span class="visually-hidden">${longDate.format(date)}</span><span class="premiere-day" aria-hidden="true">${date.getUTCDate()}</span><span class="premiere-month" aria-hidden="true">${monthName.format(date)}<small>${date.getUTCFullYear()}</small></span></time></h3>
            <ul class="premiere-releases">
${items.join('\n')}
            </ul>
          </li>`;
  });
  return `<ol class="premieres">\n${stops.join('\n')}\n        </ol>`;
}

export async function renderLabel(html, tracks, base = root) {
  // O número de faixas vem da mesma lista que monta o disco, para os dois não divergirem.
  html = html.replace(/<!--count:([a-z-]+)-->/g, (_, slug) => {
    const release = releases.find(item => item.releaseSlug === slug);
    if (!release) throw new Error(`Lançamento desconhecido na contagem de faixas: ${slug}`);
    return `${release.titles.length} faixas`;
  });

  html = html.replace(/^([ \t]*)<!--tracklist:([a-z-]+)-->$/gm, (_, indent, slug) => {
    const release = releases.find(item => item.releaseSlug === slug);
    if (!release) throw new Error(`Lançamento desconhecido na lista de faixas: ${slug}`);
    const items = release.titles.map(title => `${indent}  <li>${escapeHtml(title)}</li>`).join('\n');
    return `${indent}<ol class="tracklist" aria-label="${escapeHtml(release.tracklistLabel)}">\n${items}\n${indent}</ol>`;
  });

  html = html.replace(/<!--sticker:([a-z-]+)-->/g, (_, slug) => {
    const release = releases.find(item => item.releaseSlug === slug);
    if (!release) throw new Error(`Lançamento desconhecido no adesivo: ${slug}`);
    return sleeveSticker(release);
  });

  html = html.replace(/^([ \t]*)<!--dates:([a-z-]+)-->$/gm, (_, indent, slug) => {
    const release = releases.find(item => item.releaseSlug === slug);
    if (!release) throw new Error(`Lançamento desconhecido nas datas: ${slug}`);
    return releaseDates(release, indent);
  });

  // Com faixas na vitrola, cada disco ganha o link para ouvir; sem elas, a marcação some.
  html = html.replace(/^([ \t]*)<!--listen:([a-z-]+)-->\n/gm, (line, indent, artist) => {
    if (!tracks.some(track => track.artistSlug === artist)) return '';
    return line.replace(/<!--.*-->/, '<a class="label-link" href="/#vitrola">Ouvir na Abt Sonora</a>');
  });

  // Sem faixas, "Ouvir" sai do menu e do rodapé: um link de navegação não pode levar a uma espera.
  if (!tracks.length) html = html.replace(/^[ \t]*<a(?: class="label-listen-link")? href="\/#listen">Ouvir<\/a>\n/gm, '');

  if (!html.includes('<!--label-player-->')) return html;
  if (!tracks.length) {
    return html
      .replace(/^.*<!--(?:player-resources|label-mini)-->\n/gm, '')
      .replace('<h2 id="listen-title">Ouvir</h2>', '<h2 id="listen-title">Estreias</h2>')
      .replace('<!--label-player-->', () => `<div class="listen-empty" id="vitrola">
        ${premieres()}
        <div class="premieres-notify">
          <p>Os quatro chegam ao Spotify, à Apple Music e às outras plataformas. Quer um lembrete no dia?</p>
          <a class="label-button" href="${NOTIFY_HREF}">Quero ser avisado</a>
          <p class="listen-address">Ou escreva para <a href="mailto:${CONTACT}">${CONTACT}</a>.</p>
        </div>
      </div>`);
  }

  const template = await readFile(new URL('scripts/player-template.html', base), 'utf8');
  const [player, mini] = template.split('<!--record-mini-->\n');
  const first = tracks[0];
  const queue = tracks.map((track, index) => `<li><a href="${escapeHtml(track.mp3)}" data-record-track="${escapeHtml(track.id)}" data-src="${escapeHtml(track.mp3)}" data-description="${escapeHtml(track.description)}"${index === 0 ? ' aria-current="true"' : ''}>
              <img src="${escapeHtml(track.cover)}" alt="" width="512" height="512" loading="lazy" decoding="async"><span><strong>${escapeHtml(track.title)}</strong><small>${escapeHtml(track.artist)}</small></span><i class="play-icon" aria-hidden="true"></i>
            </a></li>`).join('\n            ');
  const values = {
    TRACK_ID: escapeHtml(first.id),
    TITLE: escapeHtml(first.title),
    ARTIST: escapeHtml(first.artist),
    DESCRIPTION: escapeHtml(first.description),
    COVER: escapeHtml(first.cover),
    MP3: escapeHtml(first.mp3),
    AAC: escapeHtml(first.aac),
  };
  const fill = markup => markup.replace(/\{\{([A-Z0-9_]+)\}\}/g, (_, key) => values[key]);
  return html
    .replace('<!--player-resources-->', '<link rel="stylesheet" href="/player.css">\n  <script src="/player.js" type="module"></script>')
    .replace('<!--label-player-->', () => fill(player).trim().replace('<!--record-queue-->', () => queue))
    .replace('<!--label-mini-->', () => fill(mini).trim());
}
