// Netlify inyecta contenido en index.html al servirlo (un comentario y un script propio), así que
// el archivo publicado ya no coincide con el hash que Angular guarda en ngsw.json. Ante esa
// diferencia el service worker se degrada y la aplicación deja de funcionar sin conexión.
// Se quita solo el hash de /index.html: el service worker lo sigue guardando, sin exigir que
// coincida byte a byte. Los JS y CSS conservan su verificación por hash.
import { readFileSync, writeFileSync } from 'node:fs';

const manifestPath = 'dist/juegos-de-reunion/browser/ngsw.json';
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));

if (!('/index.html' in manifest.hashTable)) {
  throw new Error(`${manifestPath} no tiene el hash de /index.html; revisa la configuración del service worker.`);
}

delete manifest.hashTable['/index.html'];
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log('ngsw.json: /index.html sin verificación de hash.');
