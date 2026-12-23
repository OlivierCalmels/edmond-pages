/* Bouton « Paramètres » en haut à droite : date de mise à jour, hors ligne, partage, réparation, signalement, reprise de la position.
   Copié depuis agents-skills/modeles. À placer à la racine du site, à côté de sw.js et qrcode.js, puis en fin de <body> :
   <script src="parametres.js" data-depot="compte/depot"></script>
   data-depot sert au signalement ; sans lui, le dépôt est déduit de l'adresse github.io.
   data-base="nom" : base IndexedDB de la page (photos, documents), comptée dans la place utilisée.
   Réglable dans la page : --pr-fond, --pr-encre, --pr-accent, --pr-accent-encre, --pr-position:fixed si l'en-tête reste à l'écran,
   --pr-haut et --pr-droite pour s'écarter d'un autre bouton,
   --pr-affichage:none pour le cacher pendant une partie. */
{
  const racine = new URL('.', document.currentScript.src);
  const sw = navigator.serviceWorker;
  // https://compte.github.io/depot/ correspond au dépôt compte/depot ; à la racine, au dépôt compte.github.io.
  const base = document.currentScript.dataset.base;
  const depot = document.currentScript.dataset.depot
    ?? (location.hostname.endsWith('.github.io') ? `${location.hostname.split('.')[0]}/${racine.pathname.split('/')[1] || location.hostname}` : '');
  const hote = document.createElement('div');
  const vue = hote.attachShadow({ mode: 'open' });
  vue.innerHTML = `<style>
    :host{all:initial;color-scheme:inherit;font:inherit;
      --f:var(--pr-fond,light-dark(#fff,#1e2226));--e:var(--pr-encre,light-dark(#1b1f23,#f0f2f4));
      --a:var(--pr-accent,light-dark(#1f5fbf,#8fbcff));--ae:var(--pr-accent-encre,light-dark(#fff,#0b1a30))}
    *{box-sizing:border-box}
    @media print{:host{display:none!important}}
    button{font:inherit;font-weight:700;min-height:46px;padding:10px 16px;border-radius:12px;cursor:pointer;
      border:2px solid var(--e);background:var(--f);color:var(--e)}
    button:focus-visible{outline:3px solid var(--a);outline-offset:2px}
    button:disabled{opacity:.6;cursor:default}
    svg{display:block;width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
    #ouvrir{position:var(--pr-position,absolute);z-index:1000;top:calc(var(--pr-haut,12px) + env(safe-area-inset-top));right:calc(var(--pr-droite,12px) + env(safe-area-inset-right));
      width:46px;height:46px;padding:0;display:var(--pr-affichage,grid);place-items:center}
    #point{position:absolute;top:-5px;right:-5px;width:16px;height:16px;border-radius:50%;background:var(--a);border:2px solid var(--f)}
    [hidden]{display:none!important}
    dialog{width:min(440px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;padding:20px;border:0;border-radius:18px;
      background:var(--f);color:var(--e);font-size:17px;line-height:1.45}
    dialog::backdrop{background:rgb(0 0 0/.55)}
    header{display:flex;justify-content:space-between;align-items:center;gap:12px}
    #fermer{width:46px;padding:0;display:grid;place-items:center;border-color:transparent}
    h2{font-size:24px;line-height:1.2;margin:0}h3{font-size:17px;margin:20px 0 4px}p{margin:0 0 10px}
    .plein{width:100%}.plein+.plein{margin-top:10px}
    .info{margin:8px 0 0;overflow-wrap:anywhere}.info:empty{display:none}
    a{display:flex;align-items:center;justify-content:center;text-align:center;font-weight:700;min-height:46px;padding:10px 16px;border-radius:12px;
      border:2px solid var(--e);color:var(--e);text-decoration:none}a:focus-visible{outline:3px solid var(--a);outline-offset:2px}
    #qr{margin:12px auto 0;width:min(240px,100%)}#qr svg{width:100%;height:auto;border-radius:10px}.fort{background:var(--a);color:var(--ae);border-color:var(--a)}
  </style>
  <button id="ouvrir" aria-haspopup="dialog" aria-label="Paramètres"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h9M18 6h3M3 12h3M12 12h9M3 18h11M20 18h1"/><circle cx="15" cy="6" r="2.5"/><circle cx="9" cy="12" r="2.5"/><circle cx="17" cy="18" r="2.5"/></svg><span id="point" hidden></span></button>
  <dialog aria-labelledby="titre">
    <header><h2 id="titre">Paramètres</h2><button id="fermer" aria-label="Fermer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button></header>
    <h3>Dernière mise à jour</h3>
    <p id="date"></p><p id="version" role="status"></p>
    <button id="maj" class="plein fort" hidden>Mettre à jour</button>
    <h3>Hors ligne</h3>
    <p id="etat" role="status"></p>
    <button id="hl" class="plein" disabled>Passer hors ligne</button>
    <h3>Place utilisée</h3>
    <p id="place" role="status"></p>
    <h3>Partager</h3>
    <button id="copier" class="plein">Copier l’adresse de la page</button>
    <button id="voir-qr" class="plein" aria-expanded="false" aria-controls="qr">Afficher le QR code</button>
    <p id="copie" class="info" role="status"></p>
    <div id="qr" hidden></div>
    <h3>Un problème ?</h3>
    <p>Retélécharge tout le site, sans attendre. Ce que tu as enregistré est conservé.</p>
    <button id="reparer" class="plein">Forcer rechargement</button>
    <a id="signaler" class="plein" target="_blank" rel="noopener" hidden>Signaler un problème</a>
    <p id="aide" class="info" role="status"></p>
  </dialog>`;
  document.body.append(hote);
  const $ = i => vue.getElementById(i), boite = vue.querySelector('dialog');

  /* Version : date de publication envoyée par le serveur, conservée avec la copie locale.
     Elle correspond donc toujours à la page réellement affichée. */
  const [mois, jour, an, h, m, s] = document.lastModified.split(/\D/).map(Number);
  const affichee = new Date(an, mois - 1, jour, h, m, s);
  const dire = d => new Intl.DateTimeFormat('fr-FR', { dateStyle: 'full', timeStyle: 'short' }).format(d);
  $('date').textContent = dire(affichee);

  let mode = 'auto', complet = false, dernier = 0;

  const signaler = quoi => {
    $('point').hidden = !quoi;
    $('ouvrir').setAttribute('aria-label', quoi ? `Paramètres, ${quoi}` : 'Paramètres');
  };
  async function verifier() {
    if (mode === 'hors') {
      $('version').textContent = 'Recherche de mise à jour suspendue en mode hors ligne.';
      $('maj').hidden = true;
      return signaler('mode hors ligne');
    }
    dernier = Date.now();
    try {
      // HEAD n'est pas intercepté par sw.js : la réponse vient toujours du serveur.
      const r = await fetch(location.pathname, { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(8000) });
      const d = new Date(r.headers.get('last-modified') ?? NaN);
      if (!r.ok || isNaN(d)) throw 0;
      if (mode === 'hors') return;
      const neuve = d - affichee > 1000;
      $('version').textContent = neuve ? `Nouvelle version en ligne : ${dire(d)}.` : 'Tu as la dernière version.';
      $('maj').hidden = !neuve;
      signaler(neuve && 'mise à jour disponible');
    } catch {
      if (mode === 'hors') return;
      $('version').textContent = 'Pas de connexion : impossible de chercher une version plus récente.';
      $('maj').hidden = true;
      signaler('');
    }
  }

  // Un téléchargement complet peut être long ; une simple question, non.
  let avance = () => {};
  const demander = msg => new Promise((ok, non) => {
    const c = new MessageChannel();
    c.port1.onmessage = e => ok(e.data);
    const long = msg.mode === 'hors' || msg.maj || msg.reparer; let fin;
    const attendre = () => { clearTimeout(fin); fin = setTimeout(non, long ? 90000 : 8000); };
    attendre();
    if (long) avance = attendre; // tant que le téléchargement avance, on patiente
    sw.controller.postMessage(msg, [c.port2]);
  });
  const afficher = r => {
    ({ mode, complet } = r);
    $('hl').disabled = false;
    $('hl').textContent = mode === 'hors' ? 'Repasser en ligne' : 'Passer hors ligne';
    $('etat').textContent = r.erreur ? 'Téléchargement incomplet. Réessaie avec une meilleure connexion.'
      : mode === 'hors' ? 'Mode hors ligne : tout s’ouvre depuis cet appareil.'
      : complet ? 'Copie de secours prête : elle s’ouvre toute seule sans Internet.' : enCours(r.progres);
  };
  const enCours = p => p ? `Copie de secours en cours : ${p[0]} fichiers sur ${p[1]}.` : 'Copie de secours incomplète.';
  let tour = 0; // seule la dernière question compte : sw.js peut être remplacé pendant l'attente
  const envoyer = async msg => {
    const moi = ++tour;
    try { const r = await demander(msg); if (moi === tour) afficher(r); return r; }
    catch { if (moi !== tour) return; $('hl').disabled = false; $('etat').textContent = 'Pas de réponse. Recharge la page.'; }
  };

  $('hl').onclick = async () => {
    $('hl').disabled = true;
    const vers = mode === 'hors' ? 'auto' : 'hors';
    $('etat').textContent = vers === 'hors' ? 'Téléchargement…' : 'Un instant…';
    await envoyer({ mode: vers });
    if (mode === 'auto') inscrire();
    verifier(); mesurer();
  };
  $('maj').onclick = async () => {
    $('maj').disabled = true;
    $('version').textContent = 'Téléchargement…';
    const r = sw?.controller ? await envoyer({ maj: true }) : {};
    $('maj').disabled = false;
    if (r && !r.erreur) location.reload();
    else $('version').textContent = 'La mise à jour n’a pas abouti. Réessaie avec une meilleure connexion.';
  };
  $('copier').onclick = async () => {
    $('copie').textContent = ''; // une seconde copie est annoncée elle aussi
    try { await navigator.clipboard.writeText(location.href); $('copie').textContent = `Adresse copiée : ${location.href}`; }
    catch { $('copie').textContent = `Copie refusée par le navigateur. Voici l’adresse : ${location.href}`; }
  };

  /* Place utilisée par ce site seul : navigator.storage.estimate() compterait tous ceux de la même adresse github.io. */
  const poids = v => typeof v === 'string' ? v.length : v?.size ?? v?.byteLength
    ?? (v && typeof v === 'object' ? Object.values(v).reduce((n, x) => n + poids(x), 0) : 8);
  const lireBase = () => new Promise((ok, non) => {
    const r = indexedDB.open(base);
    r.onupgradeneeded = () => r.transaction.abort(); // la base n'existe pas encore : ne pas la créer à la place de la page
    r.onerror = e => { e.preventDefault(); ok(0); };
    r.onsuccess = () => {
      const bd = r.result, tables = [...bd.objectStoreNames];
      if (!tables.length) { bd.close(); return ok(0); }
      const t = bd.transaction(tables); let n = 0;
      for (const nom of tables) t.objectStore(nom).openCursor().onsuccess = e => {
        const c = e.target.result; if (c) { n += poids(c.value); c.continue(); }
      };
      t.oncomplete = () => { bd.close(); ok(n); };
      t.onabort = () => { bd.close(); non(t.error); };
    };
  });
  const enClair = o => new Intl.NumberFormat('fr-FR', o < 1e6
    ? { style: 'unit', unit: 'kilobyte', maximumFractionDigits: 0 }
    : { style: 'unit', unit: 'megabyte', maximumFractionDigits: 1 }).format(o < 1e6 ? Math.ceil(o / 1e3) : o / 1e6);
  async function mesurer() {
    try {
      const copie = sw?.controller ? (await demander({ taille: true })).taille : 0;
      const donnees = base ? await lireBase() : 0;
      if (copie == null) throw 0;
      $('place').textContent = `Copie hors ligne : ${enClair(copie)}.` + (base ? ` Photos et données : ${enClair(donnees)}.` : '');
    } catch { $('place').textContent = 'Mesure impossible pour le moment.'; }
  }

  /* QR code : dessiné sur place, sans service extérieur. */
  const cacherQr = () => {
    $('qr').hidden = true;
    $('voir-qr').textContent = 'Afficher le QR code'; $('voir-qr').setAttribute('aria-expanded', false);
  };
  const charger = src => new Promise((ok, non) => {
    const s = Object.assign(document.createElement('script'), { src, onload: ok, onerror: non });
    document.head.append(s);
  });
  $('voir-qr').onclick = async () => {
    if (!$('qr').hidden) return cacherQr();
    try {
      if (!window.qrcode) await charger(new URL('qrcode.js', racine));
      const q = qrcode(0, 'M'); q.addData(location.href); q.make();
      const n = q.getModuleCount(); let d = '';
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`;
      $('qr').innerHTML = `<svg viewBox="0 0 ${n + 8} ${n + 8}" role="img" aria-label="QR code de cette page" shape-rendering="crispEdges"><path fill="#fff" stroke="none" d="M0 0h${n + 8}v${n + 8}H0z"/><path fill="#000" stroke="none" d="${d}"/></svg>`;
      $('qr').hidden = false;
      $('voir-qr').textContent = 'Masquer le QR code'; $('voir-qr').setAttribute('aria-expanded', true);
      $('qr').scrollIntoView({ block: 'nearest' });
    } catch { $('copie').textContent = 'Le QR code n’a pas pu être chargé. Réessaie avec Internet.'; }
  };

  /* Forcer rechargement : tout est retéléchargé avant de remplacer la copie, donc un échec ne casse rien.
     localStorage et IndexedDB (progression, photos) ne sont jamais touchés. */
  $('reparer').onclick = async () => {
    $('reparer').disabled = true;
    $('aide').textContent = 'Téléchargement…';
    try {
      // « reload » contourne sw.js et le cache du navigateur.
      const lire = async f => {
        const r = await fetch(f, { cache: 'reload', signal: AbortSignal.timeout(20000) });
        if (!r.ok) throw new Error(f);
        return [f, new Response(await r.blob(), { headers: r.headers })];
      };
      if (sw) {
        const code = await (await lire(new URL('sw.js', racine).href))[1].text();
        if (!code.includes('FICHIERS = [')) { // grand site : sw.js connaît la liste
          if (sw.controller && (await demander({ reparer: true })).erreur) throw 0;
        } else {
        const nom = code.match(/NOM = '([^']+)'/)[1];
        const fichiers = [...code.match(/FICHIERS = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map(m => new URL(m[1], racine).href);
        const neufs = await Promise.all(fichiers.map(lire));
        await caches.delete(nom); await caches.delete(nom + '-mode');
        const c = await caches.open(nom);
        await Promise.all(neufs.map(([f, r]) => c.put(f, r)));
        const inscrit = await sw.getRegistration(racine);
        if (inscrit?.scope === racine.href) await inscrit.unregister();
        }
      } else await lire(location.pathname);
      try { sessionStorage.setItem('repare', 1); } catch {}
      location.reload();
    } catch {
      $('aide').textContent = 'Rechargement impossible : il faut une bonne connexion. Rien n’a été modifié.';
      $('reparer').disabled = false;
    }
  };

  /* Signaler : ouvre un ticket GitHub prérempli, que la personne relit avant de l'envoyer. */
  $('signaler').hidden = !depot;
  const preparerTicket = () => {
    const corps = `## Que se passe-t-il ?\n\n\n## Que devrait-il se passer ?\n\n\n---\n- Page : ${location.origin + location.pathname}\n- Version affichée : ${dire(affichee)}\n- Mode : ${mode === 'hors' ? 'hors ligne' : 'en ligne'}, copie ${complet ? 'complète' : 'incomplète'}\n- Écran : ${innerWidth} × ${innerHeight}\n- Navigateur : ${navigator.userAgent}`;
    $('signaler').href = `https://github.com/${depot}/issues/new?${new URLSearchParams({ title: `Problème sur « ${document.title} »`, body: corps })}`;
  };
  $('signaler').onclick = preparerTicket;

  $('ouvrir').onclick = () => { $('copie').textContent = $('aide').textContent = ''; cacherQr(); preparerTicket(); mesurer(); boite.showModal(); verifier(); };
  $('fermer').onclick = () => boite.close();
  boite.onclick = e => { if (e.target === boite) {
    const b = boite.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) boite.close();
  } };

  const inscrire = () => sw.register(new URL('sw.js', racine)).catch(() => {
    if (!sw.controller) $('etat').textContent = 'Mode hors ligne indisponible.';
  });
  if (sw) {
    $('etat').textContent = 'Préparation de la copie de secours…';
    sw.addEventListener('controllerchange', () => envoyer({}));
    sw.addEventListener('message', e => { // grands sites : avancement de la copie
      if (e.data?.progres) { avance(); if (!complet && mode === 'auto') $('etat').textContent = enCours(e.data.progres); }
      if (e.data?.pret) { envoyer({}); mesurer(); }
    });
    if (sw.controller) envoyer({}).then(() => { if (mode !== 'hors') inscrire(); verifier(); });
    else { inscrire(); verifier(); }
    navigator.storage?.persist?.().catch(() => {});
  } else {
    $('hl').hidden = true;
    $('etat').textContent = 'Ce navigateur ne permet pas le mode hors ligne.';
    verifier();
  }
  addEventListener('online', verifier);
  try {
    if (sessionStorage.getItem('repare')) {
      sessionStorage.removeItem('repare');
      $('ouvrir').click();
      $('aide').textContent = 'C’est fait : tout le site a été retéléchargé.';
      $('aide').scrollIntoView({ block: 'nearest' });
    }
  } catch {}

  /* Reprise de la position dans la page. Le reste de l'état est enregistré par la page elle-même. */
  const CLE = 'position:' + location.pathname;
  try {
    const y = +localStorage.getItem(CLE);
    if (y && !scrollY && !location.hash) scrollTo({ top: y, behavior: 'instant' });
  } catch {}
  const retenir = () => { try { localStorage.setItem(CLE, Math.round(scrollY)); } catch {} };
  addEventListener('pagehide', retenir);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) retenir();
    else if (Date.now() - dernier > 60000) verifier();
  });
}
