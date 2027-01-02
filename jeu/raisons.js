/* Pourquoi faire ceci plutôt que cela : le conseil du matin, la prochaine étape d'un projet, et ce qu'un chantier changerait vraiment, chiffres à l'appui. */
import * as G from './gestion.js';
import { compte } from './matieres.js';
export { compte };
export const prix = o => Object.entries(o).map(([k, n]) => compte(n, k)).join(', ');
/* La première chose à faire pour mener un chantier au bout. t : la phrase, par : l'action (pour les robots) */
export function etape(c, id) {
  const X = G.chantier(c, id); if (!X) return { t: 'c’est fait', par: null };
  if (X.palier > c.palier) return { t: `il faut d’abord atteindre le palier ${G.PALIERS[X.palier].nom}`, par: 'palier' }; if (X.outil && !G.a(c, 'atelier')) return { t: 'il faut d’abord l’atelier', par: 'faire:atelier' }; if (X.apres && !G.a(c, X.apres)) return { t: `il faut d’abord : ${G.BATIMENTS[X.apres].nom.toLowerCase()}`, par: 'faire:' + X.apres };
  for (const [k, n] of Object.entries(X.cout)) if (G.avoir(c, k) < n) return obtenir(c, k, n - G.avoir(c, k));
  return { t: X.h ? `tout est là, il reste à construire` : 'tout est là, tu peux construire', par: 'faire:' + id };
}
function obtenir(c, k, n, fond = 0) {
  const r = Object.keys(G.RECETTES).find(r => G.RECETTES[r].donne[k]), R = G.RECETTES[r], M = G.quoi(k); if (k === 'bois' || k === 'vert' || k === 'sec') return { t: `coupe encore ${n} bois`, par: 'couper' };
  if (!R) { const b = G.BATIMENTS[M.par]; return b && !G.a(c, M.par) ? { t: `il faut ${compte(n, k)}, et pour ça : ${b.nom.toLowerCase()}`, par: 'faire:' + M.par } : { t: `il manque ${compte(n, k)}. ${M.ou || ''}`.trim(), par: M.par || null }; }
  if (!G.connue(c, r)) return { t: `il manque ${compte(n, k)}. Il faut d’abord : ${(G.a(c, R.lieu) ? G.AMELIORATIONS[R.lieu][0] : G.BATIMENTS[R.lieu]).nom.toLowerCase()}`, par: 'faire:' + R.lieu };
  if (fond < 4) for (const [m, q] of Object.entries(R.prend)) if (G.avoir(c, m) < q) { const o = obtenir(c, m, q - G.avoir(c, m), fond + 1); return { t: fond ? o.t : `il manque ${compte(n, k)} (${prix(R.prend)} chaque fois). Pour commencer, ${o.t.replace(/^il manque/, 'il te manque')}`, par: o.par }; }
  return { t: `il manque ${compte(n, k)}, et tu as de quoi en fabriquer`, par: 'fabriquer:' + r };
}
/* On essaie le chantier sur une copie, et on compare. Rien si ça ne se chiffre pas. */
export function gain(c, id) {
  const X = G.chantier(c, id); if (!X) return ''; const d = { ...c, bat: [...c.bat], outils: [...c.outils], niv: { ...c.niv } }; if (X.n > 1) d.niv[id] = X.n - 1; else (X.outil ? d.outils : d.bat).push(id); const A = G.registre(c), B = G.registre(d), l = [], bois = A.hiver.bois - B.hiver.bois;
  if (bois > 0) l.push(`${bois} bois de moins à trouver pour l’hiver`); if (A.gate > B.gate) l.push(`cette nuit, ${A.gate - B.gate} vivres sauvés`); if (B.seche > A.seche) l.push(`cette nuit, ${B.seche - A.seche} bois séchés en plus`); if (B.frais > A.frais) l.push(`${B.frais - A.frais} vivres de plus par nuit`); if (G.places(d) > G.places(c)) l.push(`${G.places(d) - G.places(c)} places de plus`); return l.join(', ');
}
/* À quoi sert une matière : les fabrications et les chantiers ouverts qui en demandent */
export const sert = (c, k) => { const l = Object.values(G.RECETTES).filter(R => (R.prend[k] || R.prend.poisson && G.FRAIS[k] && G.FRAIS[k].p) && (R.palier || 0) <= c.palier).map(R => R.nom.toLowerCase()); for (const b of [...Object.keys(G.BATIMENTS), ...Object.keys(G.OUTILS)]) { const X = G.chantier(c, b); if (X && X.palier <= c.palier && (X.cout[k] || X.cout.bois && (k === 'sec' || k === 'vert'))) l.push(X.nom.toLowerCase()); } const p = G.FRAIS[k] && G.FRAIS[k].p ? 'poisson' : k, n = G.INGREDIENTS[p] && (G.INGREDIENTS[p].palier || 0) <= c.palier ? G.PLATS.filter(P => P.avec.includes(p)).length : 0; if (n) l.push(n > 1 ? `${n} recettes à la marmite` : 'une recette à la marmite'); const x = { cafe: 'boire un café (+35 d’énergie)', tarte: 'le goûter (+30 d’énergie)', pommes: 'le goûter (+12 d’énergie)', cidre: 'la veillée', bougies: 'le voyage', fumes: 'le voyage', rustines: 'réparer les pneus', patins: 'réparer les freins', graisse: 'réparer la chaîne' }[k]; if (x) l.push(x); return l; };

/* Le conseil du matin : la chose la plus utile à savoir aujourd'hui, ou rien. « nom|texte » quand il parle d'un copain. */
export function conseil(c) {
  const R = G.registre(c), W = R.hiver, s = G.saison(c.jour), triste = c.bande.find(b => b.moral < 1.5 && b.m !== 'repos'), B = Math.round(W.bois - G.chaleur(c)), V = W.vivres - G.vivres(c);
  if (triste) return `${triste.n}|n’a plus le moral. Un ou deux jours de repos lui feraient du bien.`;
  if (R.bois < 2) return 'Il reste à peine de quoi faire le feu. Coupe du bois aujourd’hui.'; if (R.vivres < 2) return 'Le garde-manger est presque vide. L’étang est juste là.';
  if (!G.a(c, 'cabane') && c.jour > 5 && c.bande.length) return 'Sans cabane, le feu mange deux fois plus de bois. À ta place, je commencerais par là.';
  if (c.palier && G.points(c) > 0 && Object.keys(G.SAVOIRS).some(k => !G.sait(c, k) && !G.bloque(c, k)) && c.jour % 2) return 'Tu as appris des choses, ces jours-ci. Regarde ton savoir-faire, dans le camp.'; if (c.foret < 20 && s < 3) return 'La forêt est clairsemée. Laisse-la respirer, ou replante.'; if (!G.a(c, 'bucher') && c.vert > 9 && c.vert > c.sec) return 'Ton bois est vert, il chauffe deux fois moins. Un bûcher le ferait sécher plus vite.';
  if (s === 2 || s === 1) { if (B > W.bois * .4) return `L’hiver est dans ${W.jours} jours. Il te manque environ ${B} bois sec.`; if (V > W.vivres * .4) return `L’hiver est dans ${W.jours} jours. Il te manque environ ${V} vivres. Mets-en en conserve.`; }
  if (c.an > 1 && s === 0 && c.jour < 4) return `Chaque hiver est plus dur que le précédent. Pour celui-ci, compte environ ${W.bois} bois sec et ${W.vivres} vivres.`;
  if (c.frais > R.faim * 3 + 4) return 'Tout ce frais ne tiendra pas. Mets-en en conserve.'; if (!c.bande.length && c.jour > 1) return 'C’est calme, ici. Sur la route, on croise toujours quelqu’un.'; if (c.parcelles.every(q => !q.p) && c.graines && s < 3) return 'La terre est nue. Même des radis, c’est mieux que rien.';
  if (c.palier >= G.MARCHE && V < -W.vivres * .5 - 10 && c.jour % 2 === 0) return `Tu as de quoi manger pour plus d’un hiver. Vends ce qui dépasse : au marché, les sous achètent ce qui manque aux chantiers.`;
  if (c.projet) { const X = G.chantier(c, c.projet); if (X) return `Pour ${X.nom.toLowerCase()} : ${etape(c, c.projet).t}.`; } const m = G.besoins(c).find(b => b.n < b.but); return m && (!c.palier || c.jour % 3 === 0) ? `Pour le palier ${G.PALIERS[c.palier + 1].nom}, il manque : ${m.b ? G.BATIMENTS[m.b].nom.toLowerCase() : `${m.texte[0].toLowerCase()}${m.texte.slice(1)}, ${m.n} sur ${m.but}`}.` : '';
}
