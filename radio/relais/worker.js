/* Relais des radios (Cloudflare Worker « lbf-radio »).

   Une page https n'a pas le droit de jouer un flux http. Ce relais va chercher
   le flux et le rend en https, sans le modifier, le stocker ni noter qui écoute.

   GET /?u=<adresse du flux>
   Seules les adresses de radio/relais/flux.json (publiées avec le site) passent :
   personne ne peut s'en servir pour relayer autre chose.

   Variable facultative : SITES, adresses du site séparées par des virgules. */
import { connect } from 'cloudflare:sockets';

const SITES = 'https://lostbutfree.github.io/,https://lostbutfree.github.io/lostbutfree-claude/';
const ENTETES = { 'User-Agent': 'radio-globe/1.0', 'Accept': '*/*' };
const DELAI = 10000;

export default {
  async fetch(req, env, ctx) {
    if (req.method !== 'GET') return refus(405, 'Lecture seule.');
    const sites = (env.SITES || SITES).split(',').map(s => s.trim());
    const u = new URL(req.url).searchParams.get('u') || '';
    if (!u) return refus(200, 'Le relais des radios est en route.');
    const page = req.headers.get('Referer');
    if (page && !sites.some(s => new URL(s).origin === new URL(page).origin)) return refus(403, 'Réservé au site.');
    if (!/^http:\/\//.test(u) || !(await connue(u, sites))) return refus(403, 'Radio inconnue.');
    try {
      const flux = await ouvrir(u, ctx);
      return new Response(flux.corps, { headers: {
        'Content-Type': flux.type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'
      } });
    } catch (e) {
      return refus(502, 'Cette radio ne répond pas.');
    }
  }
};

const refus = (code, texte) => new Response(texte, { status: code, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });

async function connue(u, sites) {
  for (const s of sites) {
    try {
      const r = await fetch(s + 'radio/relais/flux.json', { cf: { cacheTtl: 3600, cacheEverything: true } });
      if (r.ok && (await r.text()).includes(JSON.stringify(u))) return true;
    } catch (e) { /* on essaie le site suivant */ }
  }
  return false;
}

// Uniquement du son : une page d'erreur ou un fichier quelconque ne passe pas
function typeSon(t) {
  t = (t || 'audio/mpeg').split(';')[0].trim().toLowerCase();
  if (t === 'application/octet-stream') return 'audio/mpeg';
  if (/^audio\//.test(t) || t === 'application/ogg') return t;
  throw new Error('pas du son');
}

async function ouvrir(u, ctx) {
  const hote = new URL(u).hostname;
  // fetch() refuse les adresses IP nues et les vieux serveurs Shoutcast (« ICY 200 OK ») : ceux-là passent par une connexion directe.
  if (!/^[\d.]+$/.test(hote)) {
    const stop = new AbortController(), garde = setTimeout(() => stop.abort(), DELAI);
    try {
      const r = await fetch(u, { headers: ENTETES, signal: stop.signal });
      if (r.ok && r.body) return { corps: r.body, type: typeSon(r.headers.get('Content-Type')) };
      if (r.body) await r.body.cancel();
    } catch (e) { /* connexion directe */ } finally { clearTimeout(garde); }
  }
  return direct(u, ctx, 0);
}

async function direct(u, ctx, sauts) {
  const a = new URL(u);
  if (a.protocol !== 'http:') {
    const r = await fetch(u, { headers: ENTETES });
    if (!r.ok) throw new Error('refusé');
    return { corps: r.body, type: typeSon(r.headers.get('Content-Type')) };
  }
  const prise = connect({ hostname: a.hostname, port: Number(a.port) || 80 });
  let garde;
  const trop = new Promise((_, non) => { garde = setTimeout(() => non(new Error('délai')), DELAI); });
  try {
    const tete = await Promise.race([lireTete(prise, a), trop]);
    const [, code] = tete.lignes[0].split(' ');
    const champ = n => { const l = tete.lignes.find(x => x.toLowerCase().startsWith(n + ':')); return l && l.slice(n.length + 1).trim(); };
    if (/^30\d$/.test(code) && champ('location') && sauts < 3) {
      prise.close().catch(() => {});
      return await direct(new URL(champ('location'), u).href, ctx, sauts + 1);
    }
    if (code !== '200' || /chunked/i.test(champ('transfer-encoding') || '')) throw new Error('refusé');
    const type = typeSon(champ('content-type'));
    // Le reste coule tout seul, sans repasser par ce code : le temps de calcul gratuit suffit pour des heures d'écoute
    const { readable, writable } = new IdentityTransformStream();
    ctx.waitUntil((async () => {
      const w = writable.getWriter();
      if (tete.reste.length) await w.write(tete.reste);
      w.releaseLock();
      await prise.readable.pipeTo(writable);
    })().catch(() => prise.close().catch(() => {})));
    return { corps: readable, type };
  } catch (e) {
    prise.close().catch(() => {});
    throw e;
  } finally { clearTimeout(garde); }
}

async function lireTete(prise, a) {
  const w = prise.writable.getWriter();
  await w.write(new TextEncoder().encode(
    `GET ${a.pathname}${a.search} HTTP/1.0\r\nHost: ${a.host}\r\n` +
    Object.entries(ENTETES).map(([k, v]) => `${k}: ${v}\r\n`).join('') + '\r\n'));
  w.releaseLock();
  const r = prise.readable.getReader();
  let vu = new Uint8Array(0);
  while (vu.length < 16384) {
    const { value, done } = await r.read();
    if (done) break;
    const n = new Uint8Array(vu.length + value.length); n.set(vu); n.set(value, vu.length); vu = n;
    for (let i = 3; i < vu.length; i++) {
      if (vu[i] === 10 && vu[i - 1] === 13 && vu[i - 2] === 10 && vu[i - 3] === 13) {
        r.releaseLock();
        return { lignes: new TextDecoder('latin1').decode(vu.subarray(0, i - 3)).split('\r\n'), reste: vu.slice(i + 1) };
      }
    }
  }
  throw new Error('réponse illisible');
}
