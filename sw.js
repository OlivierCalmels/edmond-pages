/* Copié depuis agents-skills/modeles. Seuls NOM et FICHIERS changent d'un site à l'autre.
   Mode « auto » : réseau d'abord, copie locale si le réseau est absent ou trop lent.
   Mode « hors » : copie locale uniquement, aucun appel au réseau. */
const NOM = 'hors-ligne:/edmond-pages/'; // unique : tous les sites de oliviercalmels.github.io partagent le même stockage
// Tous les fichiers du site. Un dossier s'écrit « dossier/ », pas « dossier/index.html ».
const FICHIERS = [
  './',
  '404.html',
  'anagram-dictionary-words.txt',
  'anagram-signature-index.tsv',
  'apple-touch-icon.png',
  'icone-192.png',
  'icone-512.png',
  'impression.css',
  'manifest.webmanifest',
  'parametres.js',
  'qrcode.js',
  'static/css/main.css',
  'static/js/main.js',
  'static/js/main.js.LICENSE.txt'
].map(f => new URL(f, self.registration.scope).href);

const CACHE = NOM, MODE = NOM + '-mode';
const ATTENTE = 3000; // ms avant de se rabattre sur la copie locale
const CLE_MODE = new URL('__mode', self.registration.scope).href;
const cle = url => { const u = new URL(url); u.search = u.hash = ''; u.pathname = u.pathname.replace(/index\.html$/, ''); return u.href; };
let lentJusqua = 0, encours = null;

async function lireMode() {
  const r = await (await caches.open(MODE)).match(CLE_MODE);
  return r ? r.text() : 'auto';
}
const ecrireMode = async m => (await caches.open(MODE)).put(CLE_MODE, new Response(m));

async function complet() {
  const c = await caches.open(CACHE);
  return (await Promise.all(FICHIERS.map(f => c.match(f)))).every(Boolean);
}
async function peser() {
  const c = await caches.open(CACHE);
  const t = await Promise.all((await c.keys()).map(async k => (await (await c.match(k)).blob()).size));
  return t.reduce((a, b) => a + b, 0);
}
// On télécharge tout avant d'écrire, pour que la copie ne mélange jamais deux versions.
const telecharger = () => encours ??= (async () => {
  const reps = await Promise.all(FICHIERS.map(async f => {
    const r = await fetch(f, { cache: 'no-cache', signal: AbortSignal.timeout(60000) });
    if (!r.ok) throw new Error(f);
    return [f, r.headers, await r.blob()];
  }));
  const c = await caches.open(CACHE);
  await Promise.all(reps.map(([f, headers, corps]) => c.put(f, new Response(corps, { headers }))));
})().finally(() => { encours = null; });

self.addEventListener('install', e => e.waitUntil((async () => {
  // En mode hors ligne, rien ne change : la nouvelle version attendra le retour en ligne.
  if (self.registration.active && await lireMode() === 'hors') throw new Error('mode hors ligne');
  await telecharger();
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

async function depuisCache(k) {
  const c = await caches.open(CACHE);
  const r = await c.match(k);
  if (r) return r;
  if (!k.endsWith('/') && await c.match(k + '/')) return Response.redirect(k + '/');
}
// GitHub autorise le navigateur à garder chaque fichier 10 minutes sans rien redemander : une page
// neuve pourrait alors tourner avec d'anciens scripts. « no-cache » l'oblige à repasser par ici.
function frais(r) {
  if (!r.ok) return r;
  const headers = new Headers(r.headers);
  headers.set('cache-control', 'no-cache');
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers });
}
// Page inconnue ou absente de la copie.
async function introuvable() {
  const r = await (await caches.open(CACHE)).match(new URL('404.html', self.registration.scope).href);
  return new Response(r ? await r.blob() : 'Page absente de la copie hors ligne.', {
    status: 404, headers: { 'content-type': `text/${r ? 'html' : 'plain'}; charset=utf-8` } });
}
const date = r => r?.headers.get('last-modified');
// Un fichier a changé en ligne : on renouvelle toute la copie d'un coup.
async function suivre(k, r) {
  const c = await caches.open(CACHE);
  if (!FICHIERS.includes(k)) return c.put(k, r);
  if (date(await c.match(k)) !== date(r)) await telecharger();
}

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  if (request.cache === 'reload') return; // bouton « Forcer rechargement » : directement au serveur
  const k = cle(request.url), page = request.mode === 'navigate';

  e.respondWith((async () => frais(await (async () => {
    const copie = await depuisCache(k);
    if (await lireMode() === 'hors') return copie ?? introuvable();

    const net = fetch(request.url, { cache: 'no-cache' }).then(r => {
      if (r.redirected) return Response.redirect(r.url);
      if (r.ok) { const double = r.clone(); e.waitUntil(suivre(k, double).catch(() => {})); }
      return r;
    });
    e.waitUntil(net.catch(() => {}));
    if (!copie) return page ? net.catch(introuvable) : net;
    // Réseau déjà reconnu comme lent : ne pas refaire attendre pour chaque fichier.
    if (!page && Date.now() < lentJusqua) return copie;
    const r = await Promise.race([net.catch(() => null), new Promise(f => setTimeout(f, ATTENTE, null))]);
    const bon = r && r.status < 500;
    lentJusqua = bon ? 0 : Date.now() + 30000;
    return bon ? r : copie;
  })()))());
});

self.addEventListener('message', e => e.waitUntil((async () => {
  const { mode, maj, taille } = e.data;
  let erreur = false;
  if (mode === 'hors' || maj) {
    try { await telecharger(); } catch { erreur = maj || !(await complet()); }
  }
  if (mode === 'auto' || (mode === 'hors' && !erreur)) await ecrireMode(mode);
  e.ports[0]?.postMessage({ mode: await lireMode(), erreur, complet: await complet(), taille: taille && await peser() });
})()));
