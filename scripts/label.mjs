import { readFile, stat } from 'node:fs/promises';
import { escapeHtml } from './html.mjs';

const root = new URL('../', import.meta.url);
export const CONTACT = 'contato@abt.dev.br';
// Sem serviço de newsletter, o aviso de lançamento é um e-mail com assunto pronto.
export const NOTIFY_HREF = `mailto:${CONTACT}?subject=Quero%20ser%20avisado%20dos%20lan%C3%A7amentos`;
export const STREAMING_SOON = 'Em breve no Spotify e na Apple Music';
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
    releaseSlug: 'pacific-days',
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
    releaseSlug: 'before-monday-comes',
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

  // Os discos ainda não estão nas plataformas: o aviso é texto, sem links nem logotipos das marcas.
  html = html.replace(/^([ \t]*)<!--listen:([a-z-]+)-->\n/gm, (line, indent, artist) => {
    const soon = `${indent}<p class="release-soon">${STREAMING_SOON}</p>\n`;
    if (!tracks.some(track => track.artistSlug === artist)) return soon;
    return soon + line.replace(/<!--.*-->/, '<a class="label-link" href="/#vitrola">Ouvir na Abt Sonora</a>');
  });

  // Sem faixas, "Ouvir" sai do menu e do rodapé: um link de navegação não pode levar a uma espera.
  if (!tracks.length) html = html.replace(/^[ \t]*<a(?: class="label-listen-link")? href="\/#listen">Ouvir<\/a>\n/gm, '');

  if (!html.includes('<!--label-player-->')) return html;
  if (!tracks.length) {
    return html
      .replace(/^.*<!--(?:player-resources|label-mini)-->\n/gm, '')
      .replace('<h2 id="listen-title">Ouvir</h2>', '<h2 id="listen-title">Em breve</h2>')
      .replace('<!--label-player-->', () => `<div class="listen-empty" id="vitrola">
          <p>Pacific Days e Before Monday Comes chegam em breve ao Spotify e à Apple Music. Mande um e-mail e avisamos quando saírem.</p>
          <a class="label-button" href="${NOTIFY_HREF}">Quero ser avisado</a>
          <p class="listen-address">Ou escreva para <a href="mailto:${CONTACT}">${CONTACT}</a>.</p>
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
