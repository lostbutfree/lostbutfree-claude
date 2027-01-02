/* Les infobulles : on laisse la souris un instant sur quelque chose, et on sait ce que c'est, à quoi ça sert et comment faire.
   Rien n'apparaît tout seul. Au clavier, elles suivent la touche Tab ; au doigt, on garde appuyé. Un clic les ferme toujours.
   Un texte = « Nom|ce que c'est et pourquoi|comment ». Un élément peut aussi porter le sien : data-aide, ou title. */
const AIDES = {
  /* L'accueil */
  '#b-clairiere': 'La clairière|Le jeu de gestion : tu installes un camp, tu nourris une bande de copains, et tu prépares l’hiver.|Une journée dure quelques minutes. La partie se garde toute seule',
  '#b-voyage': 'Le voyage|Sept jours de vélo, une route par jour, un camp chaque soir. Tu ramènes des matériaux et des bonus à ta clairière.|Chaque route se joue comme une course, avec des bagages et de la météo en plus',
  '#b-routes': 'La course|Seulement le vélo. Aucun lien avec le camp : même vélo et mêmes chances pour tout le monde, à tout moment.|Ton meilleur temps se garde, et ton fantôme roule avec toi',
  '#b-terrain': 'Le terrain d’essai|Un petit skatepark pour apprendre les touches, la roue levée, le salto et le looping.|Sans chrono, sans classement',
  '#b-qui': 'Ton cycliste|Celui qui pédale et qui vit au camp. Ça ne change que l’allure, jamais la vitesse.',
  '#b-classements': 'Les classements|Les temps de chaque route, et les clairières des autres.|Tes temps y partent tout seuls. Ta clairière, seulement si tu le demandes',
  '#b-exploits': 'Les exploits|De petits défis qui débloquent des couleurs de vélo.',
  '#b-zero': 'Recommencer à zéro|Efface la clairière seule, ou tout.|On te demande deux fois avant',
  /* La course */
  '#chrono': 'Ton temps|Il compte pour le classement, plus 10 secondes par copain oublié en route.',
  '#ecart': 'L’écart|Ton avance ou ton retard sur ton fantôme, c’est-à-dire ton meilleur passage.',
  '#points': 'Les figures|Sauts, saltos, loopings et roue levée donnent des points.|Enchaîne deux figures en moins de 4 secondes pour multiplier',
  '#lucioles': 'Les lucioles|Chacune rend un peu de souffle. La 10e et la 25e donnent un boost.',
  '#boost': 'Le boost|Deux secondes de grande vitesse, et du souffle qui revient.|Maj ou X. Garde-le pour une côte ou un looping',
  '#jauge': 'Ton souffle|Il baisse quand tu pédales, surtout en côte. À zéro, tu avances au pas.|Lâche la pédale en descente : il remonte',
  '#route': 'La route|Le vélo, c’est toi. Le soleil, c’est le temps : arrive à la tente avant lui pour éviter la nuit.',
  '#amis': 'Les copains|Ceux qui attendent sur la route. Passe assez près pour les prendre.|Certains sont en hauteur : il faut sauter',
  '#defi': 'L’objectif|Ce qu’on te propose de réussir sur cette route. C’est un plus, jamais une obligation.',
  '#b-fantome': 'Le fantôme|Ton meilleur passage, en transparence. Il ne te touche pas.',
  /* Le bandeau de la clairière */
  '#g-stock > span:nth-child(1)': 'Vivres|Ce que la bande peut manger, et pour combien de jours. Sans dîner, le moral tombe et on finit par partir.|Pêche, récolte, cueille. Clique pour tout voir',
  '#g-stock > span:nth-child(2)': 'Bois|Pour bâtir et pour le feu de chaque nuit. Le bois vert sèche peu à peu : sec, il chauffe deux fois plus.|Garde le clic sur un arbre',
  '#g-stock > span:nth-child(3)': 'Eau|Il en faut pour cuisiner, boire et arroser.|Puise à l’étang, ça coûte un peu d’énergie',
  '#g-stock > span:nth-child(4)': 'Pierre|Pour bâtir, et pour aiguiser tes outils.|Garde le clic sur un rocher',
  '#g-stock > span:nth-child(5)': 'Graines|Une par parcelle à planter.|On en trouve en récoltant, à la cueillette et sur la route',
  '#g-stock > span:nth-child(6)': 'Sous|La monnaie du marché, pour acheter ce qui te manque.|Vends des légumes, du poisson ou ce que tu fabriques',
  '#g-temps': 'Le temps qui passe|Une saison dure sept jours. La météo change le feu, la pêche et l’arrosage.|Le ciel de demain est annoncé : prévois',
  '#g-gestes, #g-cout': 'Les heures de jour|Chaque travail en prend. Quand il n’en reste plus, tout le monde rentre au feu.|Il y en a 10 en été, 6 en hiver',
  '#g-entrain': 'L’entrain|Des heures en plus, une fois le jour fini. Il se garde d’un jour à l’autre.|Bon repas, première prise du jour, envie d’un copain',
  '#g-energie': 'Ton énergie|Ton corps. Travailler et récolter en demandent, même s’il reste du jour.|Mange, bois, dors. Clique pour voir tout',
  '#g-elan': 'L’élan|Les bonus de ton dernier voyage, pour quelques jours.|Un nouveau voyage les relance',
  '#g-quetes': 'Le carnet|Le fil de l’histoire, et la prochaine chose à faire.|Chaque page finie donne un point de savoir-faire',
  '#g-envie': 'L’envie du jour|Un copain aimerait quelque chose. Le faire remonte son moral et te donne 1 d’entrain.|Demain, il aura oublié',
  '#g-projet': 'Ton projet|Ce que tu veux bâtir, et ce qui te manque encore.|Clique pour y aller',
  '#g-alerte': 'Les sangliers|Cette nuit, ils mangeront une partie du potager.|La bande, puis le poste de guet. Une palissade règle ça pour de bon',
  '#g-bande': 'La bande|Donne un métier à chacun. Ils travaillent pendant que tu fais autre chose.|Un copain à son métier préféré rapporte plus',
  '#g-batir': 'Le camp|Tout ce qu’on peut bâtir, le niveau du camp et tes savoir-faire.|Un niveau de plus ouvre de nouvelles choses',
  '#g-velo': 'Partir à vélo|Une sortie ramène ce qui manque ici, et parfois un nouveau copain.|Elle prend la journée et de l’énergie',
  '#g-soir': 'Finir la journée|La nuit, on mange, on brûle du bois, et tout pousse.|Regarde les vivres et le bois avant',
  '.tete .crans': 'Le niveau|Un carré par niveau de ce bâtiment.',
  '.tete .etoiles': 'Le soin|La qualité de ta construction, selon ta main.|Trois étoiles donnent plus de confort',
  '.confort': 'Le confort|Plus le camp est confortable, plus la bande a le moral et plus tu as d’énergie.',
  /* Le voyage */
  '#m-objectifs, #s-objectifs': 'Les étoiles|Trois objectifs par jour. Chaque étoile remplit la malle que tu ramènes à la clairière.',
  '#m-poids, #m-jauge': 'Le poids|Plus tu portes, moins tu vas vite en côte.|Prends ce qui sert à la route et à la météo du jour',
  '#s-malle h3': 'La malle|Ce que tu ramèneras à la clairière, même si tu rentres avant la fin.',
  '#etoiles': 'Les étoiles|Avant la nuit, avec tous les copains, sans une chute.'
};
const tout = Object.entries(AIDES).map(([s, t]) => [s, t]), SEL = tout.map(([s]) => s).join(',') + ',[data-aide],[title]';
/* Au doigt, on ne parle pas de clic */
export const geste = t => matchMedia('(pointer: coarse)').matches ? t.replace(/arde le clic/g, 'arde le doigt').replace(/Clique sur/g, 'Touche').replace(/Clique/g, 'Touche').replace('Maj ou X. ', '').replace('Garde la touche', 'Garde le bouton').replace(/âche la touche/g, 'âche le bouton') : t;
const texte = e => { if (e.title) { e.dataset.aide = e.title; e.removeAttribute('title'); } const a = tout.find(([s]) => e.matches(s)), d = e.dataset.aide; return d && a && !d.includes('|') ? `${a[1]}|${d}` : d || (a ? a[1] : ''); };
export function bulles({ doigt }) {
  const B = document.createElement('div'); B.id = 'aide'; B.setAttribute('role', 'tooltip'); document.body.append(B); let sur = null, t = 0, vue = 0;
  const cacher = () => { clearTimeout(t); if (sur) sur.removeAttribute('aria-describedby'); sur = null; if (B.className) { B.className = ''; vue = performance.now(); } };
  const montrer = e => {
    const T = geste(texte(e)).split('|'); if (!T[0] || !e.isConnected || sur !== e) return; const nom = T.length > 1; B.replaceChildren(...T.filter(Boolean).map((x, i) => { const p = document.createElement(nom && !i ? 'b' : 'span'); p.textContent = x.replace(/([^.!?…])$/, nom && !i ? '$1' : '$1.'); if (i > 1) p.className = 'comment'; return p; }));
    const r = e.getBoundingClientRect(); B.className = 'pose'; const w = B.offsetWidth, h = B.offsetHeight, m = 10, x = Math.max(m, Math.min(innerWidth - w - m, r.left + r.width / 2 - w / 2)); let y = r.bottom + 9; if (y + h > innerHeight - m) y = r.top - h - 9; if (y < m) y = Math.min(innerHeight - h - m, r.bottom + 9);
    /* Dans une fiche, à côté plutôt que dessus : on continue à lire */
    const F = e.closest('#g-fiche, .boite, .volet'), f = F && F.getBoundingClientRect(); let X = x; if (f && innerWidth - f.right > w + 2 * m) { X = f.right + 9; y = r.top; } else if (f && f.left > w + 2 * m) { X = f.left - w - 9; y = r.top; }
    B.style.left = `${X}px`; B.style.top = `${Math.max(m, Math.min(innerHeight - h - m, y))}px`; B.className = 'pose la'; e.setAttribute('aria-describedby', 'aide');
  };
  const viser = (e, d) => { if (e === sur) return; const suite = B.className || performance.now() - vue < 300; cacher(); if (!e) return; texte(e); sur = e; t = setTimeout(() => montrer(e), suite ? 120 : d); }, cible = e => e.target.closest ? e.target.closest(SEL) : null;
  addEventListener('pointerover', e => { if (e.pointerType !== 'touch') viser(e.buttons ? null : cible(e), 450); });
  document.documentElement.addEventListener('pointerleave', cacher); addEventListener('scroll', cacher, true); addEventListener('blur', cacher); addEventListener('click', cacher, true);
  addEventListener('keydown', e => { if (e.key !== 'Tab') cacher(); }); addEventListener('focusin', e => { if (e.target.matches(':focus-visible') && clavier) viser(cible(e), 700); });
  let clavier = false; addEventListener('keydown', e => { clavier = e.key === 'Tab'; }, true); addEventListener('pointerdown', e => { clavier = false; cacher(); if (e.pointerType === 'touch' || doigt()) { const c = cible(e); if (c) { sur = c; t = setTimeout(() => montrer(c), 550); } } });
  for (const f of ['pointerup', 'pointercancel']) addEventListener(f, e => { if (e.pointerType === 'touch') { if (B.className) setTimeout(cacher, 2600); else cacher(); } });
  return cacher;
}
export { AIDES };
