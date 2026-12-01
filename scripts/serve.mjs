import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadListening, renderLabel } from './label.mjs';
import { applySeo } from './seo.mjs';
const rootUrl = new URL('../', import.meta.url);
const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const types = {
  '.html':'text/html; charset=utf-8', '.css':'text/css', '.js':'text/javascript', '.svg':'image/svg+xml',
  '.woff2':'font/woff2', '.ttf':'font/ttf', '.txt':'text/plain; charset=utf-8', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg',
  '.webp':'image/webp', '.avif':'image/avif', '.mp4':'video/mp4', '.webm':'video/webm', '.mp3':'audio/mpeg', '.m4a':'audio/mp4', '.wav':'audio/wav', '.ogg':'audio/ogg', '.json':'application/json'
};
const port = Number(process.env.PORT || 4322);
// Os redirecionamentos vêm do vercel.json, para a prévia e a produção não divergirem.
// Só o formato usado lá é aceito: um caminho fixo, com ou sem "/:path*" no fim.
const redirects = JSON.parse(await readFile(new URL('vercel.json', rootUrl), 'utf8')).redirects.map(({ source, destination }) => {
  const wildcard = source.endsWith('/:path*');
  const prefix = wildcard ? source.slice(0, -'/:path*'.length) : source;
  if (/[:*(]/.test(prefix)) throw new Error(`Redirecionamento não suportado na prévia: ${source}`);
  return {
    match: new RegExp(`^${prefix.replace(/[.+?^${}()|[\]\\]/g, '\\$&')}${wildcard ? '(?:/(.*))?' : '/?'}$`),
    target: rest => destination.endsWith('/:path*') ? destination.replace(/:path\*$/, rest ?? '') : destination,
  };
});
const render = async html => applySeo(await renderLabel(html, await loadListening()));
createServer(async (req,res) => {
  try {
    const requestUrl = new URL(req.url, 'http://localhost');
    const path = decodeURIComponent(requestUrl.pathname).replace(/\/{2,}/g, '/');
    for (const { match, target } of redirects) {
      const found = match.exec(path);
      if (!found) continue;
      const [location, hash = ''] = target(found[1]).split('#');
      res.writeHead(308, { Location: location + requestUrl.search + (hash && '#' + hash) });
      return res.end();
    }
    function redirect(canonical) {
      const encoded = canonical.split('/').map(encodeURIComponent).join('/');
      res.writeHead(308, { Location: encoded + requestUrl.search });
      res.end();
    }
    let file = resolve(root, '.' + path);
    if (file !== root && !file.startsWith(root + sep)) throw new Error('Forbidden');
    const info = await stat(file).catch(() => null);
    if (info?.isDirectory()) {
      if (!path.endsWith('/')) return redirect(path + '/');
      file = resolve(file, 'index.html');
    }
    if (path.endsWith('/index.html')) return redirect(path.slice(0, -'index.html'.length));
    let body = await readFile(file);
    if (extname(file) === '.html') {
      body = Buffer.from(await render(body.toString()));
    }
    const headers = {'Content-Type': types[extname(file)] || 'application/octet-stream', 'Accept-Ranges': 'bytes'};
    // Áudio precisa de requisições parciais para o navegador permitir avançar e voltar dentro da faixa.
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (range) {
      const start = range[1] === '' ? Math.max(0, body.length - Number(range[2])) : Number(range[1]);
      const end = range[1] === '' || range[2] === '' ? body.length - 1 : Math.min(Number(range[2]), body.length - 1);
      if (start > end || start >= body.length) { res.writeHead(416, {'Content-Range': `bytes */${body.length}`}); return res.end(); }
      res.writeHead(206, {...headers, 'Content-Range': `bytes ${start}-${end}/${body.length}`, 'Content-Length': end - start + 1});
      return res.end(body.subarray(start, end + 1));
    }
    res.writeHead(200, {...headers, 'Content-Length': body.length});
    res.end(body);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(await readFile(new URL('404.html', rootUrl), 'utf8').then(render).catch(() => 'Página não encontrada'));
  }
}).listen(port, '127.0.0.1', () => console.log(`Local: http://127.0.0.1:${port}`));
