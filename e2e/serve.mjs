// Servidor estático para las pruebas e2e: sirve el build de producción como lo hace Netlify,
// con las cabeceras de netlify.toml, la regla de SPA y el contenido que Netlify inyecta en
// index.html (un comentario y su script). Así las pruebas detectan problemas que solo aparecen
// en producción, como la CSP o el hash de index.html en el service worker.
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';

const root = resolve('dist/juegos-de-reunion/browser');
const port = Number(process.env.PORT ?? 4300);
const NETLIFY_SCRIPT = '/.netlify/scripts/hud';

if (!existsSync(join(root, 'index.html'))) {
  console.error('No existe el build de producción. Ejecuta antes: npm run build');
  process.exit(1);
}

/** Lee los bloques [[headers]] de netlify.toml (solo el formato que usa este proyecto). */
function readNetlifyHeaders() {
  const rules = [];
  for (const block of readFileSync('netlify.toml', 'utf8').split('[[headers]]').slice(1)) {
    const pattern = block.match(/^\s*for\s*=\s*"([^"]+)"/m)?.[1];
    const values = {};
    for (const [, name, value] of block.matchAll(/^([A-Za-z-]+)\s*=\s*"(.*)"\s*$/gm)) {
      values[name] = value;
    }
    if (pattern) rules.push({ pattern, values });
  }
  return rules;
}

/** Como Netlify: `*` coincide con cualquier texto en cualquier parte de la ruta. */
const toRegExp = (pattern) =>
  new RegExp(`^${pattern.split('*').map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`);

const rules = readNetlifyHeaders().map((rule) => ({ ...rule, regexp: toRegExp(rule.pattern) }));
const headersFor = (path) =>
  Object.assign({}, ...rules.filter(({ regexp }) => regexp.test(path)).map(({ values }) => values));

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8',
};

createServer((request, response) => {
  const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);

  if (path === NETLIFY_SCRIPT) {
    response.writeHead(200, { ...headersFor(path), 'Content-Type': 'text/javascript' });
    response.end('/* Script simulado de Netlify */');
    return;
  }

  let file = normalize(join(root, path));
  if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) {
    file = join(root, 'index.html');
  }

  response.writeHead(200, {
    'Content-Type': types[extname(file)] ?? 'application/octet-stream',
    ...headersFor(path),
  });
  if (file.endsWith('index.html')) {
    response.end(
      readFileSync(file, 'utf8')
        .replace('<head>', '<head>\n<!-- This site is hosted on Netlify. -->')
        .replace('</body>', `<script async src="${NETLIFY_SCRIPT}"></script></body>`),
    );
    return;
  }
  createReadStream(file).pipe(response);
}).listen(port, () => console.log(`Build de producción en http://localhost:${port}`));
