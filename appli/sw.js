// Garde l'appli sur l'appareil pour l'ouvrir sans internet. VERSION est écrite par tools/version.py.
const VERSION = 'piano-f8f85d3bf1';
const FICHIERS = ['./', 'index.html', 'musique.js', 'metronome.js', 'voix.js', 'programme.js', 'cahier.js', 'accords.js', 'methode.js', 'objectifs.js', 'mes-donnees.js', 'donnees.js', 'idees.js', 'ecoute.js', 'jeu.js', 'analyse.js', 'ecrans-chant.js', 'techniques.js', 'ecrans-idees.js', 'ecrans-morceau.js', 'feuille.js', 'ecrans-pdf.js', 'explications.js', 'ecrans-aide.js', 'doigts.js', 'ecrans-doigts.js', 'barre.js', 'minuteur.js', 'ecrans-objectifs.js', 'faire-pdf.js', 'ecrans-fiche.js', 'video.js', 'touches.js', 'ecrans-touches.js', 'ecrans-video.js', 'app.js', 'manifest.webmanifest',
  'polices/archivo.woff2', 'polices/caveat-brush.woff2', 'icones/icone-180.png', 'icones/icone-192.png', 'icones/icone-512.png'];
// Empreinte de chaque fichier, écrite par tools/version.py.
const EMPREINTES = {'index.html': 'e67e3a5b', 'musique.js': '1386ba8f', 'metronome.js': '04a01a06', 'voix.js': '2b6835a8', 'programme.js': 'c135dc41', 'cahier.js': '94977931', 'accords.js': '65715dad', 'methode.js': 'a7e26665', 'objectifs.js': 'ffa7679f', 'mes-donnees.js': '5bbf3fe9', 'donnees.js': 'dd2a254d', 'idees.js': 'a5e86a22', 'ecoute.js': 'fe71d2c0', 'jeu.js': '98f90fcd', 'analyse.js': '35ad4c43', 'ecrans-chant.js': '9054d267', 'techniques.js': '016d0c3d', 'ecrans-idees.js': '91bf4b5b', 'ecrans-morceau.js': 'e384409c', 'feuille.js': '9eb3f713', 'ecrans-pdf.js': 'e4d00df1', 'explications.js': 'f03cf74b', 'ecrans-aide.js': 'ac4b7a69', 'doigts.js': '7a6dbdeb', 'ecrans-doigts.js': '46735bf9', 'barre.js': '9c5a34f4', 'minuteur.js': 'f1dae651', 'ecrans-objectifs.js': '973deb74', 'faire-pdf.js': 'f9a8474d', 'ecrans-fiche.js': '8347fdeb', 'video.js': '79b99848', 'touches.js': '3c633240', 'ecrans-touches.js': 'c129def4', 'ecrans-video.js': 'f98bca1e', 'app.js': '404b7568', 'manifest.webmanifest': 'd25c8027', 'polices/archivo.woff2': '6c58bb2f', 'polices/caveat-brush.woff2': 'fe9f998d', 'icones/icone-180.png': '68cd6aba', 'icones/icone-192.png': '3016ac69', 'icones/icone-512.png': '7eedcba2'};
// Une mise à jour ne télécharge que les fichiers changés. Les autres viennent de la copie d'avant.
async function garder(c, f) { const cle = `${f}?h=${EMPREINTES[f === './' ? 'index.html' : f]}`, r = await caches.match(cle) || await fetch(cle, { cache: 'reload' }); if (!r.ok) throw new Error(f); await c.put(cle, r); }
// Chaque adresse d'installation a sa propre copie : deux applis installées ne s'effacent plus.
const COPIE = VERSION + self.registration.scope;
self.addEventListener('install', e => e.waitUntil(caches.open(COPIE).then(c => Promise.all(FICHIERS.map(f => garder(c, f)))).then(() => self.skipWaiting())));
// La nouvelle version sert dès la prochaine ouverture. Une appli en arrière-plan se recharge seule ; une appli à l'écran propose un bouton.
self.addEventListener('activate', e => e.waitUntil((async () => {
  const l = await caches.keys(), vieilles = l.filter(k => k !== COPIE && (/^piano-[0-9a-f]+$/.test(k) || k.startsWith('piano-') && k.endsWith(self.registration.scope)));
  await Promise.all(vieilles.map(k => caches.delete(k))); await self.clients.claim();
  if (vieilles.length) for (const c of await self.clients.matchAll({ type: 'window' })) if (c.visibilityState === 'hidden') c.navigate(c.url).catch(() => {});
})()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // Le lecteur de PDF est gros et ne change pas : une copie à part, faite au premier usage, survit aux mises à jour.
  if (new URL(e.request.url).pathname.includes('/pdf/pdf.')) return e.respondWith(caches.open('lecteur-pdf-4.10.38').then(async c => { const r = await c.match(e.request); if (r) return r; const n = await fetch(e.request); if (n.ok) await c.put(e.request, n.clone()); return n; }));
  // L'outil qui cherche les notes : même règle.
  if (/\/notes\/(tf|modele)\.js$/.test(new URL(e.request.url).pathname)) return e.respondWith(caches.open('outil-notes-1').then(async c => { const r = await c.match(e.request); if (r) return r; const n = await fetch(e.request); if (n.ok) await c.put(e.request, n.clone()); return n; }));
  e.respondWith(caches.open(COPIE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
