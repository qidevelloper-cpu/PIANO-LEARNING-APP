// Garde l'appli sur l'appareil pour l'ouvrir sans internet. VERSION est écrite par tools/version.py.
const VERSION = 'piano-9378a3ec44';
const FICHIERS = ['./', 'index.html', 'musique.js', 'metronome.js', 'voix.js', 'programme.js', 'cahier.js', 'accords.js', 'methode.js', 'objectifs.js', 'mes-donnees.js', 'donnees.js', 'idees.js', 'ecoute.js', 'jeu.js', 'ecrans-chant.js', 'techniques.js', 'ecrans-idees.js', 'ecrans-morceau.js', 'feuille.js', 'ecrans-pdf.js', 'video.js', 'ecrans-video.js', 'app.js', 'manifest.webmanifest',
  'polices/archivo.woff2', 'polices/caveat-brush.woff2', 'icones/icone-180.png', 'icones/icone-192.png', 'icones/icone-512.png'];
// Empreinte de chaque fichier, écrite par tools/version.py.
const EMPREINTES = {'index.html': 'd131f88f', 'musique.js': '1386ba8f', 'metronome.js': '04a01a06', 'voix.js': '2b6835a8', 'programme.js': 'c135dc41', 'cahier.js': '94977931', 'accords.js': '65715dad', 'methode.js': 'e19e1f4e', 'objectifs.js': 'ffa7679f', 'mes-donnees.js': '5bbf3fe9', 'donnees.js': '64351c1a', 'idees.js': 'a5e86a22', 'ecoute.js': 'fd677c63', 'jeu.js': '98f90fcd', 'ecrans-chant.js': '32ad51e0', 'techniques.js': '016d0c3d', 'ecrans-idees.js': '4d6b3717', 'ecrans-morceau.js': '9e607f11', 'feuille.js': '9eb3f713', 'ecrans-pdf.js': 'e4d00df1', 'video.js': '5dec6bf4', 'ecrans-video.js': '6f5fb54d', 'app.js': 'ade34597', 'manifest.webmanifest': 'd25c8027', 'polices/archivo.woff2': '6c58bb2f', 'polices/caveat-brush.woff2': 'fe9f998d', 'icones/icone-180.png': '68cd6aba', 'icones/icone-192.png': '3016ac69', 'icones/icone-512.png': '7eedcba2'};
// Une mise à jour ne télécharge que les fichiers changés. Les autres viennent de la copie d'avant.
async function garder(c, f) { const cle = `${f}?h=${EMPREINTES[f === './' ? 'index.html' : f]}`, r = await caches.match(cle) || await fetch(cle, { cache: 'reload' }); if (!r.ok) throw new Error(f); await c.put(cle, r); }
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => Promise.all(FICHIERS.map(f => garder(c, f))))));
// Les anciennes copies de cette appli partent. La nouvelle version sert à la prochaine ouverture.
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('piano-') && k !== VERSION).map(k => caches.delete(k))))));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // Le lecteur de PDF est gros et ne change pas : une copie à part, faite au premier usage, survit aux mises à jour.
  if (new URL(e.request.url).pathname.includes('/pdf/pdf.')) return e.respondWith(caches.open('lecteur-pdf-4.10.38').then(async c => { const r = await c.match(e.request); if (r) return r; const n = await fetch(e.request); if (n.ok) await c.put(e.request, n.clone()); return n; }));
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
