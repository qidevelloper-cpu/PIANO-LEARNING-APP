// Garde l'appli sur l'appareil pour l'ouvrir sans internet. VERSION est écrite par tools/version.py.
const VERSION = 'piano-f7b6cc5d86';
const FICHIERS = ['./', 'index.html', 'musique.js', 'metronome.js', 'voix.js', 'programme.js', 'cahier.js', 'accords.js', 'methode.js', 'objectifs.js', 'mes-donnees.js', 'donnees.js', 'idees.js', 'ecoute.js', 'jeu.js', 'ecrans-chant.js', 'techniques.js', 'ecrans-idees.js', 'ecrans-morceau.js', 'feuille.js', 'ecrans-pdf.js', 'video.js', 'ecrans-video.js', 'app.js', 'manifest.webmanifest',
  'polices/archivo.woff2', 'polices/caveat-brush.woff2', 'icones/icone-180.png', 'icones/icone-192.png', 'icones/icone-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' }))))));
// Les anciennes copies de cette appli partent. La nouvelle version sert à la prochaine ouverture.
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('piano-') && k !== VERSION).map(k => caches.delete(k))))));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // Le lecteur de PDF est gros et ne change pas : une copie à part, faite au premier usage, survit aux mises à jour.
  if (new URL(e.request.url).pathname.includes('/pdf/pdf.')) return e.respondWith(caches.open('lecteur-pdf-4.10.38').then(async c => { const r = await c.match(e.request); if (r) return r; const n = await fetch(e.request); if (n.ok) await c.put(e.request, n.clone()); return n; }));
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
