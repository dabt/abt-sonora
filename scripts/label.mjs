import { readFile, stat } from 'node:fs/promises';
import { escapeHtml } from './catalogue.mjs';

const root = new URL('../', import.meta.url);
export const pages = [
  { file: 'index.html', path: '/', name: 'Abt Sonora' },
  { file: 'trabalhos/index.html', path: '/trabalhos/', name: 'Lançamentos', type: 'CollectionPage' },
  { file: 'estudio/index.html', path: '/estudio/', name: 'O selo', type: 'AboutPage' },
  { file: 'artists/people-in-pictures/index.html', path: '/artists/people-in-pictures/', name: 'People in Pictures' },
  { file: 'artists/east-of-monday/index.html', path: '/artists/east-of-monday/', name: 'East of Monday' },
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
    ],
  },
  {
    artist: 'East of Monday',
    artistSlug: 'east-of-monday',
    releaseSlug: 'east-of-monday',
    tracklistLabel: 'Faixas do EP East of Monday',
    description: 'Do EP de estreia de East of Monday.',
    titles: [
      'Nothing Left to Lose',
      'Under My Skin',
      'Somewhere We Belong',
      'Still Got the Night',
      'Good for Nothing',
    ],
  },
];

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
      const slug = title.toLowerCase().replaceAll(' ', '-');
      const mp3 = `${directory}/audio/${slug}.mp3`;
      const aac = `${directory}/audio/${slug}.m4a`;
      if (!await fileExists(mp3, base) || !await fileExists(aac, base)) continue;
      tracks.push({ id: `${artistSlug}-${slug}`, artist, artistSlug, title, description, cover, mp3, aac });
    }
  }
  return tracks;
}

export async function renderLabel(html, tracks, base = root) {
  html = html.replace(/^([ \t]*)<!--tracklist:([a-z-]+)-->$/gm, (_, indent, slug) => {
    const release = releases.find(item => item.releaseSlug === slug);
    if (!release) throw new Error(`Lançamento desconhecido na lista de faixas: ${slug}`);
    const items = release.titles.map(title => `${indent}  <li>${escapeHtml(title)}</li>`).join('\n');
    return `${indent}<ol class="tracklist" aria-label="${escapeHtml(release.tracklistLabel)}">\n${items}\n${indent}</ol>`;
  });

  html = html.replace(/^[ \t]*<!--listen:([a-z-]+)-->\n/gm, (line, artist) => {
    if (!tracks.some(track => track.artistSlug === artist)) return '';
    return line.replace(/<!--.*-->/, '<a class="label-link" href="/#vitrola">Ouvir na Abt Sonora</a>');
  });

  if (!html.includes('<!--label-player-->')) return html;
  if (!tracks.length) {
    return html
      .replace(/^.*<!--(?:player-resources|label-mini)-->\n/gm, '')
      .replace('<!--label-player-->', '<p class="listen-empty" id="vitrola">As faixas do catálogo estarão aqui quando estiverem disponíveis para escuta.</p>');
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
