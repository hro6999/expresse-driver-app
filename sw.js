// Le « service worker » : il copie l'application dans le téléphone pour qu'elle
// s'ouvre instantanément, même sans réseau.
// ⚠️ À chaque mise à jour des fichiers, augmente le numéro : ed-v1 → ed-v2.
const CACHE = 'ed-v3';

const FICHIERS = [
  './',
  './index.html',
  './manifest.json',
  './css/animations.css',
  './css/base.css',
  './css/composants.css',
  './fonts/saira-400.woff2',
  './fonts/saira-500.woff2',
  './fonts/saira-600.woff2',
  './fonts/saira-700-italique.woff2',
  './fonts/saira-700.woff2',
  './icons/icone-180.png',
  './icons/icone-192.png',
  './icons/icone-512.png',
  './icons/icone-maskable-512.png',
  './js/app.js',
  './js/calculs/argent.js',
  './js/calculs/constantes.js',
  './js/calculs/csv.js',
  './js/calculs/journees.js',
  './js/calculs/objectifs.js',
  './js/calculs/periodes.js',
  './js/calculs/recurrentes.js',
  './js/calculs/sauvegarde.js',
  './js/calculs/stats.js',
  './js/calculs/taches.js',
  './js/composants/champs.js',
  './js/composants/dom.js',
  './js/composants/effets.js',
  './js/composants/feuille.js',
  './js/composants/graphiques.js',
  './js/composants/jauge.js',
  './js/composants/lignes.js',
  './js/donnees/db.js',
  './js/donnees/fichiers.js',
  './js/donnees/magasin.js',
  './js/ecrans/accueil.js',
  './js/ecrans/courses.js',
  './js/ecrans/depenses.js',
  './js/ecrans/reglages.js',
  './js/ecrans/stats.js',
  './js/ecrans/taches.js',
  './js/formulaires/bilan.js',
  './js/formulaires/course.js',
  './js/formulaires/depense.js',
  './js/formulaires/export.js',
  './js/formulaires/journee.js',
  './js/formulaires/pave.js',
  './js/formulaires/tache.js'
];

const requetes = liste => liste.map(f => new Request(f, { cache: 'reload' }));

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(requetes(FICHIERS))));
});

self.addEventListener('activate', e => {
  // On ne supprime QUE nos anciennes copies (préfixe « ed- ») : d'autres
  // applications partagent la même adresse web.
  e.waitUntil(caches.keys()
    .then(noms => Promise.all(noms.filter(n => n.startsWith('ed-') && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

async function completer() {
  const cache = await caches.open(CACHE);
  const manquants = [];
  for (const f of FICHIERS) if (!await cache.match(f)) manquants.push(f);
  await cache.addAll(requetes(manquants));
}

self.addEventListener('message', e => {
  if (e.data === 'activer') self.skipWaiting();
  if (e.data === 'completer') e.waitUntil(completer().catch(() => {}));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const copie = await cache.match(e.request, { ignoreSearch: true })
      ?? (e.request.mode === 'navigate' ? await cache.match('./index.html') : undefined);
    return copie ?? fetch(e.request);
  }));
});
