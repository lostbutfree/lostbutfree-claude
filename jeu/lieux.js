/* On clique sur un endroit de la clairière, une petite fiche s'ouvre à côté : ce que c'est, ce qu'on peut y faire, ce qu'il faut pour l'améliorer.
   Ces méthodes s'ajoutent à la classe Clairiere (clairiere.js). Les règles restent dans gestion.js. */
import { NOMS, image } from './persos.js';
import { icone } from './icones.js';
import * as G from './gestion.js';
import * as E from './raisons.js';
export const $ = s => document.querySelector(s), el = (n, t, k) => { const x = document.createElement(n); if (t !== undefined) x.textContent = t; if (k) x.className = k; return x; };
export const s = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`, phrase = t => `${t[0].toUpperCase()}${t.slice(1)}`.replace(/\.?$/, '.');
export const AUTOUR = { potager: 'Le potager', foret: 'La forêt', etang: 'L’étang', feu: 'Le feu' };
const court = k => k === 'bois' ? 'Bois' : k === 'entrain' ? 'Entrain' : k === 'compost' ? 'Compost' : G.MATIERES[k].court, FAITS = Object.fromEntries(Object.entries(G.RECETTES).flatMap(([, r]) => Object.keys(r.donne).filter(k => k !== 'conserves').map(k => [k, r.lieu])));
/* Où aller chercher ce qui manque : toucher l'ingrédient y emmène */
const OU = { bois: 'foret', sec: 'foret', vert: 'foret', argile: 'etang', frais: 'etang', conserves: 'feu', fibres: 'potager', ble: 'potager', herbes: 'potager', laine: 'bergerie', miel: 'ruche', ...FAITS }, source = k => OU[k] || 'velo';
const nom = (c, id) => AUTOUR[id] || (G.BATIMENTS[id] || G.OUTILS[id] || { nom: 'La route' }).nom;

export const Fiches = {
  /* ---------- Le cadre ---------- */
  montrer(titre, note, l, { classe = '', large = false, retour = null, id = null } = {}) {
    const F = $('#g-fiche'), y = this.ici && this.ici === id ? F.scrollTop : 0, r = $('#g-retour'); this.ici = id; F.className = large ? 'large' : this.aGauche(id) ? 'cote gauche' : 'cote'; $('#g-titre').textContent = titre; $('#g-note').textContent = note || ''; $('#g-liste').className = classe; $('#g-liste').replaceChildren(...l.filter(Boolean));
    r.hidden = !retour; if (retour) { r.textContent = `Retour : ${retour.t}`; r.onclick = retour.f; } F.hidden = false; F.scrollTop = y; this.entourer(id);
    const b = [...F.querySelectorAll('button')].find(b => this.cle && b.dataset.cle === this.cle && !b.disabled) || $('#g-liste').querySelector('button:not(:disabled)') || $('#g-fermer'); this.cle = null; b.focus({ preventScroll: true });
  },
  bouton(t, f, k = '') { const b = el('button', t, k); b.type = 'button'; b.disabled = !f; if (f) b.onclick = f; return b; },
  /* Un travail : ce qu'on fait, ce que ça donne, le temps que ça prend */
  acte(t, texte, h, f, k = '') { const b = this.bouton(undefined, f && G.dispo(this.c) >= h ? () => { this.cle = t; f(); } : null, `acte ${k}`), d = el('span'); b.dataset.cle = t; d.append(el('b', t)); if (texte) d.append(el('small', f && G.dispo(this.c) < h ? 'Plus assez de jour' : texte)); b.append(d); if (h) b.append(el('i', `${h} h`)); return b; },
  ligne(im, t, texte, f, k = '') { const b = this.bouton(undefined, f, `ligne ${k}`), d = el('span'); if (im) b.append(im); d.append(el('b', t)); if (texte) d.append(el('small', texte)); b.append(d); return b; },
  portrait(n) { const i = new Image(); i.src = image(n); i.alt = ''; return i; },
  pastille(c) { const i = el('i', undefined, 'pastille'); i.style.background = c; return i; },
  crans(n, max) { const p = el('span', undefined, 'crans'); p.setAttribute('role', 'img'); p.setAttribute('aria-label', n ? `Niveau ${n} sur ${max}` : 'Pas encore construit'); for (let i = 0; i < max; i++) p.append(el('i', undefined, i < n ? 'oui' : '')); return p; },
  /* Agir sans quitter la fiche, et voir ce qu'on vient de gagner */
  agir(f, son, id, o, dit) { const c = this.c, av = { ...c }; if (!f()) return; const ou = this.ici; this.faire(true, son); this.envol(av, ou, dit); if ($('#g-fiche').hidden && G.dispo(c) && !c.fini) this.lieu(id, o); },
  envol(av, id, dit) {
    const c = this.c, l = ['entrain', ...Object.keys(G.STOCKS), 'compost'].map(k => [k, Math.round(c[k] - av[k])]).filter(x => x[1]), d = el('div', undefined, 'envol'), e = this.etiquettes.find(e => e.id === id); if (dit) d.append(el('b', dit)); for (const [k, n] of l.sort((x, y) => y[1] - x[1])) { const x = el('span', `${n > 0 ? '+' : '−'}${Math.abs(n)} ${court(k).toLowerCase()}`, n > 0 ? 'oui' : 'non'); x.prepend(icone(k)); d.append(x); } if (!d.childNodes.length) return;
    d.style.left = `${Math.max(110, Math.min(innerWidth - 110, e ? e.px : innerWidth / 2))}px`; d.style.top = `${Math.max(270, Math.min(innerHeight - 200, e ? e.py : innerHeight / 2))}px`; document.body.append(d); setTimeout(() => d.remove(), 2200);
  },

  /* ---------- Un endroit ---------- */
  lieu(id, { onglet, retour } = {}) {
    const c = this.c; if (c.fini) return; if (id === 'velo') return this.velo(retour); if (id === 'aidan') return this.troc(); if (id.startsWith('gens-')) return this.copain(id.slice(5)); if (id.startsWith('case-')) return this.planter(+id.slice(5)); if (AUTOUR[id]) return this[id](retour);
    const B = G.BATIMENTS[id] || G.OUTILS[id], A = G.AMELIORATIONS[id] || [], n = G.niv(c, id), X = G.chantier(c, id), R = n ? Object.keys(G.RECETTES).filter(k => G.RECETTES[k].lieu === id) : [], su = R.filter(k => G.connue(c, k)), T = {}, o = { retour };
    if (X) T.mieux = n ? 'Améliorer' : 'Construire'; if (su.length) T.fabriquer = 'Fabriquer'; if (id === 'atelier' && n) T.outils = 'Outils'; const t = T[onglet] ? onglet : X && (!n || G.ouvert(c, X)) || !su.length ? 'mieux' : 'fabriquer', l = [];
    const tete = el('div', undefined, 'tete'); tete.append(this.crans(n, 1 + A.length), el('span', n ? n > 1 ? A[n - 2].nom : 'Construit' : 'À construire')); l.push(tete);
    if (id === 'fumoir' && n) l.push(this.conserver(id)); if (Object.keys(T).length > 1) { const nav = el('div', undefined, 'onglets'); for (const [k, x] of Object.entries(T)) { const b = this.bouton(x, () => this.lieu(id, { onglet: k, retour })); b.setAttribute('aria-pressed', k === t); nav.append(b); } l.push(nav); }
    if (t === 'mieux') l.push(...(X ? this.chantier(X, id, o) : [el('p', 'Plus rien à améliorer ici : c’est le meilleur niveau.', 'doux')]));
    if (t === 'fabriquer') { l.push(...su.map(k => this.recette(k, id, retour))); const plus = R.filter(k => !su.includes(k)); if (plus.length) l.push(el('p', `Plus tard ici : ${plus.map(k => G.RECETTES[k].nom.toLowerCase()).join(', ')}.`, 'doux')); if (c.commande.some(k => R.includes(k)) && !c.bande.some(b => b.m === 'artisan')) l.push(this.ligne(null, 'Personne n’est à l’atelier la nuit', 'Choisis quelqu’un dans la bande', () => this.equipe())); }
    if (t === 'outils') l.push(...this.listeChantiers(Object.keys(G.OUTILS), { t: 'Atelier', f: () => this.lieu('atelier', { onglet: 'outils' }) }));
    this.montrer(nom(c, id), n ? phrase(B.texte) : '', l, { classe: 'lieu', retour, id });
  },
  /* Ce qu'il faut, en gros, et un seul bouton */
  chantier(X, id, o) {
    const c = this.c, ouvert = G.ouvert(c, X), tout = G.deQuoi(c, X.cout), g = E.gain(c, id), l = [], ici = { t: nom(c, id), f: () => this.lieu(id, { ...o, onglet: 'mieux' }) }; if (X.n > 1) l.push(el('h3', X.nom)); l.push(el('p', phrase(X.texte))); if (g) l.push(el('p', phrase(g), 'gain')); else l.push(el('p', X.pour, 'doux'));
    if (!ouvert) { l.push(el('p', phrase(E.etape(c, id).t), 'manque')); return l; }
    const d = el('div', undefined, 'tuiles'); for (const [k, n] of Object.entries(X.cout)) { const v = G.avoir(c, k), ok = v >= n, f = ok ? null : () => this.chercher(k, ici), b = f ? this.bouton(undefined, f, 'tuile non') : el('div', undefined, 'tuile oui'), q = el('b', `${Math.min(v, 999)}/${n}`); b.append(icone(k), q, el('small', court(k))); if (f) b.setAttribute('aria-label', `${court(k)} : ${v} sur ${n}. Voir où en trouver`); d.append(b); } l.push(d);
    const verbe = X.outil && X.n === 1 ? 'Fabriquer' : X.n > 1 ? 'Améliorer' : 'Construire'; l.push(this.acte(verbe, '', X.h, tout ? () => this.agir(() => G.faire(c, id), 'arrivee', id, o, `✓ ${X.nom}`) : null, 'grand'));
    if (!tout) { const v = c.projet === id, b = this.bouton(v ? '✓ Affiché à l’écran' : 'Garder ce projet à l’écran', () => { c.projet = v ? null : id; this.cle = 'suivre'; this.dessiner(); this.lieu(id, { ...o, onglet: 'mieux' }); }, 'lien'); b.dataset.cle = 'suivre'; b.setAttribute('aria-pressed', v); l.push(el('p', phrase(E.etape(c, id).t), 'manque'), b); }
    return l;
  },
  chercher(k, retour) { const ou = source(k); this.lieu(ou, { retour, onglet: FAITS[k] ? 'fabriquer' : undefined }); },
  recette(k, id, retour) {
    const c = this.c, r = G.RECETTES[k], D = G.donne(c, k), m = Object.keys(D)[0], n = G.lots(c, k), ok = G.peutFabriquer(c, k), d = el('div', undefined, 'recette'), p = el('div', undefined, 'prend'), ici = { t: nom(c, id), f: () => this.lieu(id, { onglet: 'fabriquer', retour }) }, h = el('div', undefined, 'quoi'); if (m) h.append(icone(m)); const q = el('span'); q.append(el('b', r.nom), el('small', m ? `Tu en as ${c[m]}` : r.pour)); h.append(q); h.title = r.pour;
    for (const [x, q] of Object.entries(r.prend)) { const v = G.avoir(c, x), b = v >= q ? el('span', undefined, 'mini oui') : this.bouton(undefined, () => this.chercher(x, ici), 'mini non'); b.append(icone(x), v >= q ? `${q} ${court(x).toLowerCase()}` : `${court(x)} ${v}/${q}`); b.title = court(x); b.setAttribute('aria-label', `${court(x)} : ${v} sur ${q}`); if (v >= q) b.setAttribute('role', 'img'); p.append(b); }
    const b = this.bouton(m ? `+${D[m] * n}` : 'Fêter', ok && G.dispo(c) ? () => { this.cle = k; this.agir(() => G.fabriquer(c, k), 'maillet', id, { onglet: 'fabriquer', retour }); } : null, 'go'); b.dataset.cle = k; b.append(el('i', '1 h')); b.setAttribute('aria-label', m ? `Fabriquer ${E.compte(D[m] * n, m)}, 1 heure` : 'Faire la fête, 1 heure'); d.append(h, p, b);
    if (!r.main && G.a(c, 'atelier') && c.bande.length) { const o = c.commande.includes(k), x = this.bouton(o ? '✓ La nuit aussi' : 'La nuit aussi', () => { G.commander(c, k); this.h.garder(); this.cle = k + '-nuit'; this.lieu(id, { onglet: 'fabriquer', retour }); }, 'lien'); x.dataset.cle = k + '-nuit'; x.title = `Un copain au poste « Atelier » en fait la nuit, jusqu’à en avoir ${r.plafond}`; x.setAttribute('aria-pressed', o); d.append(x); } return d;
  },
  conserver(id) { const c = this.c, n = G.aFumer(c); return this.acte('Mettre en conserve', n >= 2 && c.sec ? `${n} vivres frais deviennent ${G.enConserve(c, n)} conserves, pour 1 bois sec` : 'Il faut 2 vivres frais et 1 bois sec', G.HEURE.fumer, n >= 2 && c.sec ? () => this.agir(() => G.fumer(c), 'luciole', id) : null); },

  foret(retour) {
    const c = this.c, k = G.coupe(c); this.montrer('La forêt', `${c.foret} bois debout sur ${G.FORET}. ${G.saison(c.jour) === 3 ? 'Rien ne repousse en hiver.' : `Il en repousse ${G.repousse(c)} cette nuit.`}`, [this.jauge(c.foret / G.FORET), this.acte('Couper du bois', `+${k} bois vert, qui sèche en quelques jours`, G.HEURE.couper, c.foret > 0 ? () => this.agir(() => G.couper(c), 'maillet', 'foret', { retour }) : null), c.foret < 70 && this.acte('Replanter', '1 graine, et 3 arbres de plus', 1, G.peutReplanter(c) ? () => this.agir(() => G.replanter(c), 'luciole', 'foret', { retour }) : null), el('p', 'Le bois vert chauffe deux fois moins que le sec. Coupe un peu en avance.', 'doux')], { classe: 'lieu', retour, id: 'foret' });
  },
  etang(retour) {
    const c = this.c; this.montrer('L’étang', `${Math.floor(c.etang)} poissons sur ${G.ETANG}. Il se remplit un peu chaque nuit.`, [this.jauge(c.etang / G.ETANG), this.acte('Pêcher', c.belle ? 'À toi de jouer' : 'La première prise du jour donne de l’entrain', G.HEURE.lancer, c.etang >= 1 ? () => this.pecher() : null, 'jeu'), c.palier >= 1 && this.acte('Creuser l’argile', G.peutCreuser(c) ? `+${G.creuse(c)} argiles, pour les briques` : 'Le sol est gelé, il faut une pioche', G.HEURE.creuser, G.peutCreuser(c) ? () => this.agir(() => G.creuser(c), 'maillet', 'etang', { retour }) : null)], { classe: 'lieu', retour, id: 'etang' });
  },
  potager(retour) {
    const c = this.c, d = el('div', undefined, 'cases'), mur = c.parcelles.filter(q => G.mure(q.p)).length, o = { retour }; d.append(...c.parcelles.map((q, i) => { const P = q.p && G.PLANTS[q.p.g], m = q.p && G.mure(q.p), b = P ? el('div', undefined, m ? 'case mure' : 'case') : this.bouton(undefined, c.graines ? () => this.planter(i, retour) : null, 'case vide'); b.append(P ? this.pastille(P.teinte) : el('i', '+', 'plus'), el('b', P ? P.nom : 'Planter'), el('small', P ? m ? 'Mûr' : q.p.eau ? s(P.jours - q.p.age, 'jour') : 'À sec' : `Terre ${G.TERRES[q.sol]}`)); return b; }));
    this.montrer('Le potager', `${s(c.graines, 'graine')} en réserve. Une parcelle arrosée pousse d’un jour.`, [d, mur && this.acte('Récolter', s(mur, 'parcelle') + (mur > 1 ? ' mûres' : ' mûre'), G.HEURE.recolter, () => this.agir(() => G.recolter(c), 'copain', 'potager', o)), G.aSoif(c) && this.acte('Arroser', 'Sans eau, rien ne pousse cette nuit', G.eauH(c), () => this.agir(() => G.arroser(c), 'plouf', 'potager', o)), G.peutNourrir(c) && this.acte('Nourrir la terre', `2 composts par parcelle, tu en as ${c.compost}`, G.eauH(c), () => this.agir(() => G.nourrir(c), 'plouf', 'potager', o))], { classe: 'lieu', retour, id: 'potager' });
  },
  planter(i, retour) {
    const c = this.c, q = c.parcelles[i]; if (q.p) return this.potager(retour); const ici = { t: 'Le potager', f: () => this.potager(retour) }, h = G.planterH(c), L = Object.entries(G.PLANTS), ok = L.filter(([g]) => G.pousse(c, g)), non = L.filter(([g, P]) => !G.pousse(c, g) && (P.palier || 0) <= c.palier);
    const l = ok.map(([g, P]) => { const n = G.rendement(q, g, c), note = !G.aTemps(c, g) ? 'La saison finira avant !' : q.avant === g ? 'Deux fois de suite, la terre fatigue' : P.pour || (P.sol > 0 ? 'Nourrit la terre' : P.sol < -1 ? 'Épuise beaucoup la terre' : P.sol ? 'Épuise un peu la terre' : 'Laisse la terre comme elle est'), b = this.ligne(this.pastille(P.teinte), P.nom, note, c.graines && G.dispo(c) >= h ? () => { const av = { ...c }; if (!G.planter(c, i, g)) return; this.faire(true, 'luciole'); this.envol(av, 'potager'); const v = c.parcelles.findIndex(q => !q.p); if ($('#g-fiche').hidden && G.dispo(c)) v >= 0 && c.graines && G.dispo(c) >= G.planterH(c) ? this.planter(v, retour) : this.potager(retour); } : null), r = el('span', undefined, 'rend'); r.append(icone(P.donne || 'frais'), el('b', `${n}`), el('small', s(P.jours, 'jour'))); b.append(r); return b; });
    if (!ok.length) l.push(el('p', 'Rien ne pousse en cette saison, sauf sous une serre.')); if (non.length) l.push(el('p', `En une autre saison : ${non.map(([, P]) => P.nom.toLowerCase()).join(', ')}.`, 'doux')); this.montrer(`Planter, parcelle ${i + 1}`, c.graines ? `Terre ${G.TERRES[q.sol]}. Il te reste ${s(c.graines, 'graine')}${h ? ', une plantation prend 1 h' : ''}.` : 'Plus de graines. On en trouve en récoltant, et sur la route.', l, { classe: 'lieu planter', retour: ici, id: 'potager' });
  },
  feu(retour) {
    const c = this.c, N = G.registre(c), d = el('div', undefined, 'tuiles'); for (const [k, v, n, t] of [['frais', G.vivres(c), N.faim, 'À manger'], ['bois', Math.floor(G.chaleur(c)), N.feu, 'À brûler']]) { const b = el('div', undefined, `tuile ${v >= n ? 'oui' : 'non'}`); b.append(icone(k), el('b', `${v}/${n}`), el('small', t)); d.append(b); }
    this.montrer('Le feu', 'Ce qu’il faut pour passer la nuit.', [d, N.vivres < 1 && this.ligne(icone('frais'), 'Il manque à manger', 'Aller à l’étang', () => this.etang({ t: 'Le feu', f: () => this.feu(retour) })), N.bois < 1 && this.ligne(icone('bois'), 'Il manque du bois', 'Aller à la forêt', () => this.foret({ t: 'Le feu', f: () => this.feu(retour) })), this.acte('Cuisiner', c.repas ? 'C’est déjà servi pour ce soir' : 'Trois gestes à réussir, pour de l’entrain', 0, c.repas ? null : () => this.cuisine({ t: 'Le feu', f: () => this.feu(retour) }), 'jeu'), !G.a(c, 'fumoir') && this.conserver('feu'), this.acte('Finir la journée', c.heures ? `Il reste ${s(c.heures, 'heure')} de jour` : c.entrain ? 'L’entrain se garde pour demain' : '', 0, () => this.coucher())], { classe: 'lieu', retour, id: 'feu' });
  },
  /* Choisir le plat, puis le petit jeu au bord du feu */
  cuisine(retour) {
    const c = this.c; this.montrer('Cuisiner', 'Ce qui va dans la marmite compte pour le repas de ce soir. Mieux c’est fait, plus la bande a d’entrain.', G.plats(c).map(k => { const P = G.PLATS[k], ok = G.peutCuisiner(c, k), b = this.ligne(null, P.nom, '', ok ? () => this.mitonner(k) : null, 'route'), d = el('span', undefined, 'butin'); for (const [x, n] of Object.entries(P.prend)) { const v = G.avoir(c, x), e = el('span', `${n} ${court(x).toLowerCase()}`, v < n ? 'faute' : ''); e.prepend(icone(x)); d.append(e); } const e = el('span', `jusqu’à +${P.vaut}`, 'entrain'); e.prepend(icone('entrain')); d.append(e); b.append(d); return b; }), { classe: 'lieu', retour, id: 'feu' });
  },
  /* L'entrain, expliqué une fois pour toutes */
  entrain() {
    const c = this.c; this.montrer('L’entrain', `${c.entrain} sur ${G.ENTRAIN}. Chaque point fait une heure de travail en plus. Il sert quand le jour est fini, et il se garde.`, [c.envie && !c.envie.fait && this.ligne(this.portrait(c.envie.n), `${NOMS[c.envie.n]} ${G.ENVIES[c.envie.t]}`, '+1 d’entrain, et son moral remonte', () => this.suivreEnvie()), this.ligne(icone('frais'), 'Cuisiner un bon repas', c.repas ? '✓ Fait aujourd’hui' : 'Jusqu’à +3, selon le plat et tes gestes', c.repas ? null : () => this.cuisine()), this.ligne(icone('poisson'), 'Attraper un poisson', c.belle ? '✓ Fait aujourd’hui' : '+1 pour le premier du jour, +2 pour un gros', () => this.etang()), this.ligne(icone('velo'), 'Partir à vélo', '+1 avant la nuit, +1 avec un copain, +1 avec assez de lucioles', () => this.velo())], { classe: 'lieu', id: 'entrain' });
  },
  suivreEnvie() { const e = this.c.envie; if (!e || e.fait) return; ({ peche: () => this.etang(), velo: () => this.velo(), cuisine: () => this.cuisine(), planter: () => this.potager() })[e.t](); },
  jauge(x) { const d = el('div', undefined, 'jauge'), i = el('i'); i.style.width = `${Math.round(Math.min(1, x) * 100)}%`; if (x < .3) i.className = 'bas'; d.append(i); return d; },

  /* ---------- La bande ---------- */
  coeurs: b => `${'♥'.repeat(Math.ceil(b.moral))}${'♡'.repeat(5 - Math.ceil(b.moral))}`,
  equipe() {
    const c = this.c; this.montrer('La bande', c.bande.length ? `${c.bande.length} sur ${G.places(c)} places. Choisis quelqu’un pour changer son travail.` : 'Personne pour l’instant. Sur la route, on croise toujours quelqu’un.', c.bande.length ? c.bande.map(b => this.ligne(this.portrait(b.n), NOMS[b.n], `${G.METIERS[b.m].nom}${G.DONS[b.n] === b.m ? ' ★' : ''} · moral ${this.coeurs(b)}`, () => this.copain(b.n, { t: 'La bande', f: () => this.equipe() }), b.moral < 1.5 ? 'triste' : '')) : [this.ligne(null, 'Partir à vélo', 'Une sortie prend la journée', G.peutPartir(c) ? () => this.velo() : null)], { classe: 'lieu', id: 'bande' });
  },
  copain(n, retour) {
    const c = this.c, b = c.bande.find(b => b.n === n); if (!b) return; this.montrer(NOMS[n], `Moral ${this.coeurs(b)}${b.m === 'repos' ? '' : b.xp >= G.AGUERRI ? '. Aguerri à son poste.' : `. Aguerri dans ${s(G.AGUERRI - b.xp, 'jour')}.`}`, [...Object.entries(G.METIERS).filter(([m]) => m !== 'artisan' || G.a(c, 'atelier')).map(([m, M]) => { const x = this.ligne(null, `${M.nom}${G.DONS[n] === m ? ' ★' : ''}`, M.texte, () => { G.affecter(c, n, m); this.cle = m; this.dessiner(); this.copain(n, retour); }, 'metier'); x.dataset.cle = m; x.setAttribute('aria-pressed', b.m === m); return x; }), el('p', '★ : le métier de cœur, on y travaille deux fois mieux. Changer de poste remet l’habitude à zéro.', 'doux')], { classe: 'lieu', retour, id: `gens-${n}` });
  },

  /* ---------- Tout le camp, en liste ---------- */
  listeChantiers(ids, retour) {
    const c = this.c, l = ids.map(b => [b, G.chantier(c, b)]).filter(([b, X]) => G.niv(c, b) || G.ouvert(c, X)); return l.sort((x, y) => G.peutFaire(c, y[0]) - G.peutFaire(c, x[0])).map(([b, X]) => { const n = G.niv(c, b), pret = X && G.peutFaire(c, b), k = this.ligne(null, nom(c, b), !X ? 'Meilleur niveau' : pret ? n ? `Prêt à améliorer : ${X.nom.toLowerCase()}` : 'Tu as tout ce qu’il faut' : !G.ouvert(c, X) ? `Suite au palier ${G.PALIERS[X.palier].nom}` : `Il faut ${E.prix(X.cout)}`, () => this.lieu(b, { retour }), pret ? 'pret' : ''); k.append(this.crans(n, 1 + (G.AMELIORATIONS[b] || []).length)); return k; });
  },
  camp() {
    const c = this.c, P = G.PALIERS[c.palier], S = G.PALIERS[c.palier + 1], d = el('div', undefined, 'suite'), ici = { t: 'Le camp', f: () => this.camp() }, B = Object.keys(G.BATIMENTS), l = [d], plus = B.filter(b => !G.a(c, b) && !G.ouvert(c, G.chantier(c, b)));
    if (S) { const u = el('ul'); u.append(...G.besoins(c).map(b => el('li', `${b.texte}${b.but > 1 ? ` (${b.n} sur ${b.but})` : ''}`, b.n >= b.but ? 'fait' : ''))); d.append(el('b', `Pour devenir ${S.nom}`), u, el('small', `Ouvre ${S.ouvre[0].toLowerCase()}${S.ouvre.slice(1)}. ${S.gain}.`)); } else d.append(el('b', 'Le dernier palier'), el('small', 'Ton camp a tout ce qu’un camp peut avoir. Il reste à le faire vivre.'));
    const a = el('div', undefined, 'autour'); a.append(...Object.entries(AUTOUR).map(([k, t]) => this.bouton(t, () => this.lieu(k, { retour: ici })))); l.push(a, el('h3', 'Bâtiments'), ...this.listeChantiers(B, ici)); if (plus.length) l.push(el('p', `Plus tard : ${plus.map(b => G.BATIMENTS[b].nom.toLowerCase()).join(', ')}.`, 'doux')); if (G.a(c, 'atelier')) l.push(el('h3', 'Outils'), ...this.listeChantiers(Object.keys(G.OUTILS), ici)); this.montrer(P.nom, 'Tu peux aussi cliquer directement dans la clairière.', l, { classe: 'lieu', id: 'camp' });
  },

  /* ---------- Les réserves, le troc, la route ---------- */
  registre() {
    const c = this.c, N = G.registre(c), H = N.hiver, t = el('table'), rang = (k, l) => { const r = el('tr'); l.forEach((x, i) => r.append(el(i && k !== 'th' ? 'td' : 'th', x))); return r; }, plus = n => n ? `+${n}` : '·', moins = n => n ? `−${n}` : '·', d = el('div', undefined, 'tuiles reserve'), dit = el('p', 'Touche une matière pour voir à quoi elle sert.', 'doux');
    d.append(...[...Object.keys(G.MATIERES), 'compost'].filter(k => c[k] >= 1).map(k => { const b = this.bouton(undefined, () => { const u = k === 'compost' ? ['nourrir la terre, au potager'] : E.sert(c, k); dit.textContent = `${court(k)} : ${u.length ? `sert pour ${u.slice(0, 6).join(', ')}.` : { frais: 'se mange, mais s’abîme vite.', conserves: 'se garde tout l’hiver.', graines: 'se plante au potager.', remedes: 'relève un copain triste, tout seul, la nuit.', manteaux: 'un copain bien habillé demande deux fois moins de feu.', pain: 'se mange, et ne s’abîme pas.' }[k] || 'rien pour l’instant.'}`; }, 'tuile'); b.append(icone(k), el('b', Math.floor(c[k])), el('small', court(k))); return b; }));
    t.append(rang('th', ['', 'La bande apporte', 'La nuit prend']), rang('', ['Vivres', plus(N.frais), moins(N.faim + N.gate)]), rang('', ['Bois', plus(N.vert), moins(N.feu)]), rang('', ['Graines', plus(N.graines), '·']));
    this.montrer('Les réserves', '', [d, dit, el('h3', 'D’ici demain'), t, N.gate ? el('p', `Dont ${s(N.gate, 'vivre')} qui s’abîme${N.gate > 1 ? 'nt' : ''}. ${G.a(c, 'reserve') ? '' : 'Une cave en sauverait la plupart.'}`, 'doux') : null, el('h3', H.jours > 0 ? `L’hiver, dans ${s(H.jours, 'jour')}` : 'Jusqu’au printemps'), this.versHiver('Vivres', G.vivres(c), H.vivres), this.versHiver('Bois sec', Math.floor(G.chaleur(c)), H.bois)], { classe: 'lieu', id: 'registre' });
  },
  versHiver(t, v, n) { const d = el('div', undefined, 'vers'); d.append(el('span', `${t} : ${v} sur environ ${n}`), this.jauge(v / Math.max(1, n))); return d; },
  troc() { const c = this.c; if (!c.troc) return; this.montrer('Aidan échange', 'Ses prix changent à chaque passage. Il repart ce soir.', c.troc.map((o, k) => { const b = this.ligne(icone(o.y), E.compte(o.n, o.y), o.fait ? '✓ Échangé' : `contre ${E.compte(o.m, o.x)}, tu en as ${c[o.x]}`, !o.fait && c[o.x] >= o.m ? () => this.agir(() => G.echanger(c, k), 'copain', 'aidan') : null); b.append(icone(o.x)); return b; }), { classe: 'lieu', id: 'aidan' }); },
  velo(retour) {
    const c = this.c, ok = G.peutPartir(c), place = G.absents(c).length; this.montrer('Partir à vélo', ok ? 'La sortie prend toute la journée. Plus tu ramasses de lucioles, plus tu rapportes.' : 'Une sortie prend la journée : pars demain matin.', [...Object.entries(G.SORTIES).map(([r, S]) => { const b = this.ligne(null, this.h.nomRoute(r), '', ok ? () => this.h.sortir(r) : null, 'route'), d = el('span', undefined, 'butin'); for (const [k, n] of Object.entries(S)) if (k !== 'texte') { const x = el('span', `${n}`); x.title = court(k); x.prepend(icone(k)); d.append(x); } b.append(d); b.title = S.texte; return b; }), el('p', 'Rentrer avant la nuit, avec un copain et assez de lucioles : jusqu’à +3 d’entrain.', 'gain'), el('p', place ? 'Des copains attendent sur le chemin.' : G.places(c) < 9 ? 'Plus de place pour un copain : construis plus grand.' : 'Toute la bande est là.', 'doux')], { classe: 'lieu', retour, id: 'velo' });
  }
};
