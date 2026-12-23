/* Copié depuis agents-skills/modeles, sous le nom sw.js : variante pour les sites lourds ou de plus de 100 fichiers.
   Aucune liste à tenir : GitHub donne l'empreinte de chaque fichier du dépôt public, et seuls ceux qui ont
   changé sont retéléchargés. La nouvelle copie remplace l'ancienne d'un coup, quand elle est complète.
   Mode « auto » : réseau d'abord, copie locale si le réseau est absent ou trop lent.
   Mode « hors » : copie locale uniquement, aucun appel au réseau. */
// --- Réglages
const NOM = 'hors-ligne:/edmond-pages/'; // unique : tous les sites de oliviercalmels.github.io partagent le même stockage
const DEPOT = 'OlivierCalmels/edmond-pages'; // dépôt publié, branche main
const IGNORES = /(^|\/)\.|(^|\/)apercu\.jpg$|^sw\.js$|\.(md|map|py)$/; // jamais copiés
const ANCIENS = []; // caches d'un ancien service worker : servent de secours, puis sont effacés
// --- Fin des réglages

const CACHE = NOM, MODE = NOM + '-mode', RESERVE = NOM + '-reserve';
const ATTENTE = 3000; // ms avant de se rabattre sur la copie locale
const SITE = self.registration.scope;
const CLE_MODE = new URL('__mode', SITE).href, CLE_ETAT = new URL('__etat', SITE).href;
const cle = url => { const u = new URL(url); u.search = u.hash = ''; u.pathname = u.pathname.replace(/index\.html$/, ''); return u.href; };
const adresse = chemin => cle(SITE + chemin.split('/').map(encodeURIComponent).join('/'));
let lentJusqua = 0, encours = null, progres = null, echec = {};

async function lireMode() {
  const r = await (await caches.open(MODE)).match(CLE_MODE);
  return r ? r.text() : 'auto';
}
const ecrireMode = async m => (await caches.open(MODE)).put(CLE_MODE, new Response(m));
// { date de publication, fichiers: { chemin: [empreinte, taille] } } ; absent tant que la copie n'est pas complète
async function lireEtat() {
  const r = await (await caches.open(CACHE)).match(CLE_ETAT);
  return r ? r.json() : null;
}
async function annoncer(msg) {
  for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage(msg);
}
async function empreinte(octets) { // la même que git
  const tete = new TextEncoder().encode(`blob ${octets.byteLength}\0`);
  const tout = new Uint8Array(tete.length + octets.byteLength);
  tout.set(tete); tout.set(new Uint8Array(octets), tete.length);
  return [...new Uint8Array(await crypto.subtle.digest('SHA-1', tout))].map(b => b.toString(16).padStart(2, '0')).join('');
}

const synchroniser = tout => encours ??= copier(tout).finally(() => { encours = progres = null; });
async function copier(tout) {
  const r = await fetch(`https://api.github.com/repos/${DEPOT}/git/trees/main?recursive=1`, { cache: 'no-store', signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error('liste');
  const fichiers = (await r.json()).tree.filter(f => f.type === 'blob' && !IGNORES.test(f.path));
  const etat = await lireEtat();
  const neufs = fichiers.filter(f => tout || etat?.fichiers[f.path]?.[0] !== f.sha);
  // Réserve : un téléchargement interrompu reprend où il en était.
  const reserve = await caches.open(RESERVE), place = f => `${SITE}__reserve/${f.sha}`;
  const file = neufs.slice(); let faits = 0, arret = false;
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (file.length && !arret) {
      const f = file.shift();
      try {
        if (tout || !(await reserve.match(place(f)))) {
          const rep = await fetch(adresse(f.path), { cache: tout ? 'reload' : 'no-cache', signal: AbortSignal.timeout(60000) });
          if (!rep.ok) throw new Error(f.path);
          const octets = await rep.arrayBuffer();
          if (await empreinte(octets) !== f.sha) throw new Error('publication en cours : ' + f.path);
          await reserve.put(place(f), new Response(octets, { headers: { 'content-type': rep.headers.get('content-type') ?? 'application/octet-stream' } }));
        }
      } catch (e) { arret = true; throw e; }
      progres = [++faits, neufs.length];
      if (faits % 20 === 0) annoncer({ progres });
    }
  }));
  const tete = await fetch(SITE, { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(20000) });
  const c = await caches.open(CACHE);
  const copies = await Promise.all(neufs.map(async f => [f, await reserve.match(place(f))]));
  if (copies.some(([, x]) => !x)) throw new Error('réserve');
  await Promise.all(copies.map(([f, x]) => c.put(adresse(f.path), x.clone())));
  const presents = new Set(fichiers.map(f => f.path));
  for (const chemin of Object.keys(etat?.fichiers ?? {})) if (!presents.has(chemin)) await c.delete(adresse(chemin));
  await c.put(CLE_ETAT, new Response(JSON.stringify({
    date: tete.headers.get('last-modified'), fichiers: Object.fromEntries(fichiers.map(f => [f.path, [f.sha, f.size]])) })));
  await caches.delete(RESERVE);
  for (const nom of ANCIENS) await caches.delete(nom);
  annoncer({ pret: true });
}

self.addEventListener('install', e => e.waitUntil((async () => {
  // En mode hors ligne, rien ne change : la nouvelle version attendra le retour en ligne.
  if (self.registration.active && await lireMode() === 'hors') throw new Error('mode hors ligne');
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

async function depuisCache(k) {
  const c = await caches.open(CACHE);
  let r = await c.match(k);
  if (!r && !k.endsWith('/') && await c.match(k + '/')) return Response.redirect(k + '/');
  if (!r) for (const nom of ANCIENS) if (await caches.has(nom)) {
    const a = await caches.open(nom); r = await a.match(k) ?? await a.match(k + 'index.html'); if (r) return r;
  }
  if (!r) return;
  const headers = new Headers(r.headers), date = (await lireEtat())?.date;
  if (date) headers.set('last-modified', date);
  return new Response(r.body, { headers });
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
  const r = await (await caches.open(CACHE)).match(new URL('404.html', SITE).href);
  return new Response(r ? await r.blob() : 'Page absente de la copie hors ligne.', {
    status: 404, headers: { 'content-type': `text/${r ? 'html' : 'plain'}; charset=utf-8` } });
}
// Une page plus récente que la copie est arrivée : la copie suit. Second essai, car une version a pu
// sortir pendant le premier. Ensuite, pas de nouvel essai pour cette version avant une minute.
async function suivre(r) {
  const voulue = Date.parse(r.headers.get('last-modified'));
  const aJour = async () => Date.parse((await lireEtat())?.date) >= voulue;
  if (echec.voulue === voulue && Date.now() - echec.heure < 60000) return;
  for (let essai = 0; essai < 2; essai++) {
    if (await aJour()) return;
    await synchroniser().catch(() => {});
  }
  if (!(await aJour())) echec = { voulue, heure: Date.now() };
}

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith('http') || request.headers.has('range')) return;
  if (!request.url.startsWith(SITE)) { // autre site : bloqué en mode hors ligne
    if (new URL(request.url).origin !== location.origin) e.respondWith(lireMode().then(m => m === 'hors' ? Response.error() : fetch(request)));
    return;
  }
  if (request.cache === 'reload') return; // rechargement forcé : directement au serveur
  const k = cle(request.url), page = request.mode === 'navigate';

  e.respondWith((async () => frais(await (async () => {
    const copie = await depuisCache(k);
    if (await lireMode() === 'hors') return copie ?? introuvable();

    const net = fetch(request.url, { cache: 'no-cache' }).then(r => {
      if (r.redirected) return Response.redirect(r.url);
      if (r.ok && page) e.waitUntil(suivre(r));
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
  const { mode, maj, taille, reparer } = e.data;
  let erreur = false;
  if (mode === 'hors' || maj || reparer) {
    if (reparer) await encours?.catch(() => {});
    try { await synchroniser(reparer); }
    catch {
      if (mode === 'hors') erreur = !(await lireEtat());
      else if (reparer) erreur = true;
      else erreur = !(await fetch(SITE, { method: 'HEAD', cache: 'no-store' }).catch(() => null))?.ok; // la page viendra du réseau
    }
  }
  if (!erreur && (mode || reparer)) await ecrireMode(mode ?? 'auto');
  const etat = await lireEtat();
  e.ports[0]?.postMessage({ mode: await lireMode(), erreur, complet: !!etat, progres,
    taille: taille && Object.values(etat?.fichiers ?? {}).reduce((n, [, t]) => n + t, 0) });
  if (!etat && await lireMode() !== 'hors') await synchroniser().catch(() => {});
})()));
