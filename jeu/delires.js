/* Ce qu'on voit dans les courses de courses.js : les paysages en plus, les pièges, et les choses géantes qui n'ont rien à faire là.
   Les règles sont dans physique.js : ici on ne fait que dessiner, à partir des mêmes positions (ou). */
import { T, Pate, MAT, BOIS, TEMPS, lueur } from './formes.js';
import { sapin, RAMURE } from './foret.js';
import { tresor } from './tresors.js';
import { ou, leve } from './physique.js';
const C = c => new T.Color(c);
/* heures : mêmes colonnes que cle() dans decor.js. base : le paysage dont on garde tout le reste */
export const PAYSAGES = {
  pre: { base: 'foret', herbe: ['#62783a', '#465c2c', '#848c4a'], terre: '#5d4833', t1: ['#34501f', '#7f9a45'], t2: ['#8d6f68', '#dcc0b6'], densite: .6 },
  bles: { base: 'foret', herbe: ['#b8964c', '#8c6f36', '#d2b468'], terre: '#9b7f54', t1: ['#3a4a22', '#76803e'], t2: ['#4c5026', '#8f8a42'], densite: .16, epis: 1.75, monts: ['#6a6a44', '#7f7f5e', '#98997f'],
    heures: [[0, '#4f7590', '#a3b6b8', '#dccfa6', '#ffe6b4', 3.9, '#b9c2bd', '#5f5130', 1.3, '#c2b994'], [.5, '#4a6479', '#b39f83', '#e2b46c', '#f2ae62', 3.5, '#b0a694', '#50422a', 1.15, '#bfa274'], [.85, '#28333f', '#665a50', '#c4854c', '#e69e5c', 2.3, '#8f909a', '#3b332b', 1.5, '#6d6050'], [1, '#080c14', '#121a26', '#26313f', '#8ba4c8', .95, '#4b5b76', '#15171d', 1.15, '#141b25']] },
  orage: { base: 'col', neige: false, clair: 1.5, herbe: ['#7d8062', '#5c614c', '#928c66'], terre: '#7a6d5c', roche: '#5b5e60', monts: ['#3e454a', '#566067', '#727c82'], densite: .34 },
  ravin: { clair: 1.35, base: 'foret', parasols: true, herbe: ['#7a5a32', '#54422a', '#94683a'], terre: '#6a4a33', roche: '#6f5f54', t1: ['#74401a', '#cf8a36'], t2: ['#6a2f16', '#c0602c'], densite: 1.1, monts: ['#4c3d2e', '#665646', '#857868'] },
  lac: { base: 'col', terre: '#8d9ba6', densite: .42, herbe: ['#c9d3dc', '#a9b8c4', '#8f9ba3'], monts: ['#4f6070', '#6f8292', '#98a9b6'] },
  champi: { base: 'foret', sec: true, arbres: 'aucun', densite: 0, geants: 'champi', herbe: ['#3b5a50', '#293c3c', '#5d4a74'], terre: '#4d3f52', roche: '#4a4458', monts: ['#2a2444', '#3c3460', '#564c80'], air: '#9dffd8',
    heures: [[0, '#1d1838', '#4a3568', '#a5688c', '#e0b0e8', 2.5, '#9486c0', '#2c2440', 1.5, '#54426c'], [.6, '#171230', '#3c2a5c', '#8a4c86', '#c898e8', 2.1, '#8478b8', '#281f3c', 1.5, '#443460'], [1, '#090716', '#1d1536', '#4a2c62', '#9aa0f0', 1.3, '#6a64a4', '#1c1630', 1.45, '#251b40']] },
  nuages: { base: 'cote', sec: true, ile: true, arbres: 'genets', densite: .5, geants: 'iles', herbe: ['#7c8c4c', '#5b6c3a', '#a3a05c'], terre: '#a08a68', roche: '#8c877c', monts: ['#c4ccd4', '#d2d8de', '#e0e4e8'], fond: '#aebccb', vide: ['#b9c6d4', '#f4f1ea'],
    heures: [[0, '#4f86b4', '#a8c6d8', '#f0e2cc', '#fff0d0', 3.6, '#c6d4de', '#8a8c88', 1.5, '#cfdae0'], [.5, '#5a76a4', '#c6a8b0', '#f6c49c', '#ffc080', 3.3, '#c8bcc4', '#7c7078', 1.4, '#d8c0b8'], [.85, '#33385e', '#7a5c7c', '#dc8870', '#f09870', 2.2, '#9a8eac', '#4c4458', 1.4, '#8c7088'], [1, '#0a1020', '#1a2440', '#3c4a6c', '#a0b4e0', 1.2, '#5f6f98', '#20263a', 1.3, '#28304a']] },
  horloge: { base: 'volcan', feu: false, sec: true, mort: true, geants: 'rouages', densite: .1, herbe: ['#5e4c34', '#453827', '#78603a'], terre: '#6e5a42', roche: '#4c4238', monts: ['#3c3026', '#564636', '#74624c'], vide: ['#1a1410', '#4a3a28'],
    heures: [[0, '#4a4238', '#8c765a', '#d8ac6c', '#f4cc90', 3, '#aa9c88', '#4c3e2e', 1.35, '#94805f'], [.6, '#332c28', '#6c5440', '#c88440', '#e8a058', 2.6, '#94846f', '#40342a', 1.3, '#6c563e'], [1, '#0c0b0e', '#221b18', '#5a3a22', '#b0a8b8', 1.2, '#5c5660', '#241f1e', 1.3, '#2c231c']] },
  lune: { base: 'volcan', feu: false, sec: true, mort: true, pele: true, arbres: 'aucun', densite: 0, geants: 'terre', etoiles: 1, herbe: ['#8a8a8c', '#6c6c70', '#a2a19e'], terre: '#77767a', roche: '#5a5a5e', monts: ['#3c3c42', '#55555c', '#707078'], vide: ['#000004', '#16161f'], air: '#8a8a98',
    heures: [[0, '#020207', '#05060d', '#12141f', '#fff6e4', 3.6, '#70748a', '#2a2a30', .8, '#15161e'], [1, '#010106', '#04050b', '#0d1020', '#c8d4ff', 2.2, '#565c78', '#202028', .9, '#0f111a']] },
  cirque: { clair: 1.4, base: 'volcan', mort: true, geants: 'cirque', densite: .12, herbe: ['#5c3a3c', '#402a30', '#7c4c3c'], terre: '#7a5648', roche: '#3c2c34', monts: ['#341f34', '#4c2c44', '#6c4054'],
    heures: [[0, '#2c1c48', '#7a3a5c', '#e8844c', '#ffb880', 2.9, '#a884a0', '#4c3038', 1.4, '#84505c'], [.6, '#20143c', '#5c2850', '#d0603c', '#f09060', 2.5, '#907094', '#40282f', 1.35, '#603c4c'], [1, '#0a0818', '#281430', '#7c3030', '#b098d8', 1.3, '#68587c', '#281c28', 1.35, '#301c2c']] },
  envers: { base: 'foret', sec: true, geants: 'envers', densite: .26, herbe: ['#a85c86', '#743e66', '#cf8a8c'], terre: '#5c4a70', roche: '#4c5a78', t1: ['#1c5c5e', '#58b8a4'], t2: ['#7c2c5c', '#e07a94'], monts: ['#3c6a5c', '#5c8c78', '#8cb49c'], vide: ['#123830', '#58b890'], air: '#ffd0f0',
    heures: [[0, '#1f6a5c', '#6cb494', '#e8e0a0', '#fff0b8', 3.1, '#a8c8bc', '#5c4460', 1.35, '#8cb89c'], [.6, '#1c5458', '#5c9488', '#f0b08c', '#ffc088', 2.8, '#a0b4b0', '#4c3854', 1.3, '#80988c'], [1, '#08181c', '#143034', '#3c5458', '#b0e0d0', 1.3, '#5c8084', '#201c30', 1.35, '#1c3438']] },
  fin: { clair: 1.75, base: 'volcan', mort: true, geants: 'debris', densite: .3, etoiles: .7, herbe: ['#3c2a2c', '#281e22', '#54342c'], terre: '#5c4038', roche: '#28222a', monts: ['#2c1418', '#48201c', '#6c3020'],
    heures: [[0, '#1c0a14', '#5c1a1c', '#e05820', '#ff9c58', 2.8, '#98706c', '#48281f', 1.4, '#70342a'], [.6, '#12060e', '#481216', '#c83c14', '#f07838', 2.5, '#846060', '#3c221c', 1.35, '#50241f'], [1, '#050208', '#280a10', '#90240c', '#c08078', 1.5, '#685058', '#2c1a18', 1.4, '#301416']] },
  forge: { clair: 1.75, base: 'horloge', feu: true, herbe: ['#3a2a24', '#281e1c', '#4c3226'], terre: '#4e3c34', roche: '#2e2828', monts: ['#241a1a', '#3a2622', '#54342a'],
    heures: [[0, '#120e10', '#3a2420', '#a84a1c', '#ffa860', 2.5, '#8c7468', '#44291e', 1.3, '#4c2c22'], [1, '#050405', '#1c1010', '#6c2810', '#e09068', 1.7, '#685450', '#30201a', 1.35, '#2a1814']] },
  banquise: { base: 'lac', densite: .16, monts: ['#26364a', '#3c5068', '#5c7488'], herbe: ['#a8bccc', '#8498ac', '#70808e'], terre: '#7c909f',
    heures: [[0, '#0e1c34', '#2c4c6c', '#7c9cb0', '#dcecff', 2.3, '#8ca8c8', '#3c4c60', 1.3, '#4c6880'], [1, '#040914', '#0e1e34', '#2c4860', '#a8c8f0', 1.5, '#5c7498', '#202c3c', 1.35, '#1c2e42']] },
  cyclone: { base: 'nuages', densite: .34, herbe: ['#5c6c50', '#42503e', '#74785c'], terre: '#6c6456', roche: '#5a5c5c', monts: ['#3c4850', '#505c64', '#68747a'], fond: '#46545c', vide: ['#2c383f', '#74868a'],
    heures: [[0, '#1c2830', '#48585c', '#98a48c', '#f0ecc8', 2.3, '#98a8a8', '#48504c', 1.35, '#5c6c6c'], [.6, '#161e2a', '#3a4650', '#80846c', '#d8d8b0', 2, '#84949c', '#3c4440', 1.35, '#465458'], [1, '#080c14', '#1a222c', '#3c4648', '#a8b8d0', 1.4, '#5c6c80', '#242c30', 1.35, '#242e36']] },
  neant: { clair: 1.9, base: 'fin', densite: .16, etoiles: 1, feu: false, herbe: ['#2e2c38', '#201e28', '#44404e'], terre: '#44404c', roche: '#1e1c24', monts: ['#14121c', '#221e2e', '#342e44'], vide: ['#020104', '#2c1c48'],
    heures: [[0, '#04030a', '#140e22', '#4c3470', '#f4ecff', 2.9, '#8880a4', '#2e2838', 1.2, '#241c34'], [1, '#010104', '#08060f', '#2a1c44', '#c8c0f0', 1.9, '#645c84', '#201c2a', 1.25, '#120e1c']] }
};

const SOLS = { glace: ['#7d9dac', .08, .86, 1.16], boue: ['#33271c', .3, .92, 1.1], feuilles: ['#a8541f', .9, .55, 1.05], tapis: ['#2c2a30', .5, .95, 1], fusee: ['#1c1a20', .35, .95, 1.1] };
const M2 = (c, r, o) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: 0, transparent: o < 1, opacity: o, polygonOffset: true, polygonOffsetFactor: -2 });
/* Un ruban posé sur le chemin */
function ruban(sol, x0, x1, l, h = .025) { const P = [], U = [], I = [], n = Math.max(2, Math.round((x1 - x0) / .2)); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, b = l * (.86 + .14 * Math.sin(x * 2.1) * Math.sin(x * .9 + 1)), y = sol(x) + h; P.push(x, y, -b, x, y, b); U.push(x - x0, 0, x - x0, 1); if (i < n) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; }
/* Boue, glace, feuilles : la même bande, mais ses bords se perdent dans le chemin et sa couleur n'est pas unie */
function nappe(sol, x0, x1, l, h = .025) {
  const P = [], K = [], I = [], n = Math.max(4, Math.round((x1 - x0) / .2)), Z = [-1, -.72, -.3, .3, .72, 1], m = Z.length, b = (x, z) => .5 + .25 * Math.sin(x * 2.3 + z * 3.1) + .25 * Math.sin(x * .83 - z * 5.3 + 1.7);
  for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = sol(x) + h, bout = Math.min(1, Math.min(x - x0, x1 - x) / .55); Z.forEach((z, k) => { const g = l * (.9 + .2 * b(x * 1.7, Math.sign(z))), v = b(x, z * l), c = .72 + .5 * v; P.push(x, y, z * g); K.push(c, c, c, (k === 0 || k === m - 1 ? 0 : 1) * bout); if (i < n && k < m - 1) { const q = i * m + k; I.push(q, q + 1, q + m, q + 1, q + m + 1, q + m); } }); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 4)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const anime = (frag, o = {}) => new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, side: T.DoubleSide, uniforms: { temps: TEMPS, ...o }, vertexShader: 'varying vec2 v; varying vec3 w; void main(){ v = uv; w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 v; varying vec3 w; uniform float temps; ' + frag.replace(/}$/, '\n#include <colorspace_fragment>\n}') });
const HA = 'float ha(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);} float br(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ha(i),ha(i+vec2(1,0)),f.x),mix(ha(i+vec2(0,1)),ha(i+vec2(1,1)),f.x),f.y);} ';
/* Le fond des trous : eau noire, brume ou spores */
export function fond(genre, d) { const [a, b] = genre === 'eau' ? ['#101a1e', '#33474c'] : genre === 'spores' ? ['#2c1650', '#b060d8'] : d.vide || ['#20242c', '#8c949c']; return new T.ShaderMaterial({ uniforms: { temps: TEMPS, a: { value: C(a) }, b: { value: C(b) } }, vertexShader: 'varying vec3 w; void main(){ w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: HA + 'varying vec3 w; uniform float temps; uniform vec3 a, b; void main(){ vec2 p = w.xz * .45; float n = br(p + temps * .16) * .6 + br(p * 2.6 - temps * .22) * .4; gl_FragColor = vec4(mix(a, b, smoothstep(.3, .85, n)), 1.);\n#include <colorspace_fragment>\n}' }); }

const ROUGE = '#a8342a', CREME = '#d8ccb0', FER = '#3c3b3e', CUIVRE = '#8a5c32';
/* Un grand champignon : pied, lamelles, chapeau à taches. R : rayon du chapeau */
export function champignon(R, H, teinte, r, plat = .55) {
  const p = new Pate(), chap = new T.SphereGeometry(1, 22, 9, 0, 6.3, 0, 1.55); p.poser(new T.CylinderGeometry(R * .2, R * .32, H, 12), '#b8a88c', [0, H / 2, 0]).poser(chap, teinte, [0, H - .05, 0], [0, 0, 0], [R, R * plat, R], .12).poser(new T.CylinderGeometry(R * .98, R * .24, R * .22, 22), '#8c7a64', [0, H - R * .1, 0], [0, 0, 0], 1, .12);
  for (let i = 0; i < 11; i++) { const a = r() * 6.3, b = .25 + r() * .95, s = Math.sin(b), c = Math.cos(b); p.poser(new T.SphereGeometry(1, 7, 5), '#e8dcc0', [Math.cos(a) * s * R, H - .05 + c * R * plat, Math.sin(a) * s * R], [0, 0, 0], [R * (.06 + r() * .05), R * .035, R * (.06 + r() * .05)], .15); } return p;
}
function rouage(R, e = .5, c = CUIVRE) { const p = new Pate(), n = Math.round(R * 7); p.poser(new T.TorusGeometry(R * .84, R * .1, 6, 40), c, [0, 0, 0], [0, 0, 0], [1, 1, e * 3]).poser(new T.CylinderGeometry(R * .2, R * .2, e * 1.3, 14), FER, [0, 0, 0], [Math.PI / 2, 0, 0]); for (let i = 0; i < 5; i++) { const a = i * 1.257; p.barre([Math.cos(a) * R * .15, Math.sin(a) * R * .15, 0], [Math.cos(a) * R * .8, Math.sin(a) * R * .8, 0], R * .06, c); } for (let i = 0; i < n; i++) { const a = i / n * 6.283; p.poser(new T.BoxGeometry(R * .17, R * .15, e), c, [Math.cos(a) * R * .97, Math.sin(a) * R * .97, 0], [0, 0, a]); } return p; }
/* plat : le dessus est écrasé, pour une île qui flotte */
const roc = (r, c, plat = 1) => { const g = new T.IcosahedronGeometry(1, 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), s = .82 + .2 * Math.sin(x * 3.1 + y * 2) * Math.cos(z * 2.7 - x); P.setXYZ(i, x * s, y * s * (y > 0 ? plat : 1), z * s); } g.computeVertexNormals(); return new Pate().poser(g, c); };

/* Ce que chaque course folle pose derrière le chemin. [nom, taille en mètres, distance du chemin, lueur, hauteur (au-dessus du sol), penché vers nous] */
const TRESORS = {
  volcan: { pas: 42, l: [['coffre', 4.2, 7, .12], ['medieval', 6, 7, .25], ['squelette', 7, 9, .05], ['marmite', 5, 8, .15], ['pioche', 4.5, 7, .1]] },
  champi: { pas: 30, l: [['escargot', 6.5, 9, .12], ['champignonniere', 10, 13, .12], ['bonsai', 7.5, 11, .1], ['chalet', 11, 16, .14], ['marmite', 5, 8, .2]] },
  rouages: { pas: 27, l: [['rouille', 7, 9, .06], ['disc', 6, 8, .06], ['tele', 4.6, 8, .1], ['vert', 8, 12, .06], ['cassette', 4.6, 7, .1, 1.2], ['boussole', 6, 9, .14]] },
  terre: { pas: 44, l: [['jaune', 3.6, 6, .2], ['tele', 2.6, 6, .2], ['vert', 5.5, 10, .1], ['rouille', 6, 12, .08], ['pioche', 3.4, 6, .12], ['boussole', 3.6, 7, .14]], ciel: [['terre', 30, .96, 22, 22], ['saturne', 26, .985, -46, 34], ['jupiter', 13, .99, 74, 46]] },
  cirque: { pas: 21, l: [['popcorn', 8, 10, .12], ['burger', 7, 9, .12], ['cadeau', 4.5, 7, .1], ['taco', 7, 9, .12], ['vaudou', 7, 10, .08], ['gateau', 7, 9, .12], ['flechettes', 5, 8, .1, 1], ['pizza', 6, 8, .12, 1.5, 1.1], ['cible', 6, 9, .1]] },
  envers: { pas: 25, l: [['piano', 17, 11, .12, 7], ['yinyang', 4.5, 9, .12, 4], ['tele', 4.5, 8, .1, 3.5], ['disc', 6, 9, .08], ['cassette', 5, 8, .1, 4], ['jaune', 5, 9, .12], ['flechettes', 4.6, 9, .1, 4]] },
  debris: { pas: 26, l: [['rip', 6, 8, .06], ['squelette', 11, 11, .08], ['immeuble', 17, 19, .04], ['coffre', 5, 7, .08], ['vaudou', 8, 11, .05], ['tour', 18, 17, .1]], ciel: [['nebuleuse', 34, .97, 34, 34]] },
  forge: { pas: 24, l: [['medieval', 7, 7, .35], ['marmite', 6, 9, .22], ['pioche', 6, 8, .1], ['rouille', 7, 10, .06], ['bois', 3.4, 6, .08], ['disc', 6, 9, .06]] },
  banquise: { pas: 30, l: [['rochers', 6, 9, .06], ['coffre', 3.4, 6, .1], ['tour', 15, 17, .12], ['bois', 2.4, 5, .1], ['squelette', 8, 9, .08], ['maison', 9, 13, .12]] },
  cyclone: { pas: 25, l: [['maison', 9, 14, .1, 7], ['bois', 3, 7, .08, 5], ['moulin', 13, 17, .1, 9], ['cible', 4, 8, .08, 4], ['piano', 8, 11, .1, 8], ['chalet', 9, 15, .12, 6], ['coffre', 3.6, 8, .1, 5]] },
  neant: { pas: 24, l: [['tour', 20, 17, .12], ['squelette', 11, 11, .08], ['boussole', 8, 10, .14, 4], ['immeuble', 17, 19, .04], ['medieval', 9, 9, .35, 2], ['rip', 6, 8, .06], ['maison', 12, 15, .1, 6], ['vaudou', 8, 11, .05]], ciel: [['nebuleuse', 34, .97, 34, 34]] },
};
/* Ceux qui volent avec un morceau de terre sous les pieds */
const SOLIDES = ['chalet', 'maison', 'moulin', 'tour'];
const ILES = ['chalet', 'bonsai', 'tour', 'moulin'];

export class Delires {
  constructor(D) {      // D : le décor (decor.js)
    this.D = D; this.p = D.p; this.d = D.d; this.g = new T.Group(); D.g.add(this.g); this.mob = []; this.tourne = []; this.flotte = []; this.r = D.r; this.mats = []; this.sols(); this.pieges(); this.dangers(); this.cieux = []; if (this.d.geants) this[this.d.geants](); this.tresors(TRESORS[this.p.id] ? this.p.id : this.d.geants);
  }
  mesh(p, mat = MAT, ombre = true) { const m = new T.Mesh(p instanceof Pate ? p.fin() : p, mat); m.castShadow = ombre; m.receiveShadow = ombre; this.g.add(m); return m; }
  sols() {
    const { sol, effets } = this.p; const un = {}; for (const z of effets) {
      const S = SOLS[z.genre]; if (S) { const naturel = ['glace', 'boue', 'feuilles'].includes(z.genre), m = this.mesh((naturel ? nappe : ruban)(sol, z.x0, z.x1, S[3]), un[z.genre] || (un[z.genre] = Object.assign(M2(S[0], S[1], S[2]), naturel ? { vertexColors: true, transparent: true, depthWrite: false } : {})), false); m.receiveShadow = true; this.mats.push(m.material); }
      if (z.genre === 'glace') { const p = new Pate(), r = this.r; for (let i = 0; i < (z.x1 - z.x0) * .8; i++) { const x = z.x0 + r() * (z.x1 - z.x0), q = (r() - .5) * 1.7, a = (r() - .5) * 1.4; p.barre([x, sol(x) + .035, q], [x + .5 * Math.cos(a), sol(x + .5 * Math.cos(a)) + .035, q + .5 * Math.sin(a)], .008, '#e4f0f6', .003, 3); } this.mesh(p, MAT, false); }
      if (z.genre === 'feuilles') { const p = new Pate(), r = this.r, K = ['#b8641f', '#8c3a16', '#c99030', '#6f4a22']; for (let i = 0; i < (z.x1 - z.x0) * 9; i++) { const x = z.x0 + r() * (z.x1 - z.x0), q = (r() - .5) * 2.4; p.poser(new T.CircleGeometry(.07 + r() * .05, 5), K[i % 4], [x, sol(x) + .04 + r() * .02, q], [-Math.PI / 2 + (r() - .5) * .5, 0, r() * 6]); } this.mesh(p, MAT, false); }
      if (z.genre === 'tapis') this.mesh(ruban(sol, z.x0, z.x1, .95, .04), this.fleches || (this.fleches = this.mat('void main(){ float q = fract((v.x - temps * 5.) * .5 - abs(v.y - .5) * .9); float a = smoothstep(.55, .62, q) * smoothstep(1., .93, q); gl_FragColor = vec4(mix(vec3(1., .42, .06), vec3(1., .85, .3), a), a * .95 + .05); }')), false).renderOrder = 2;
      if (z.genre === 'fusee') {      // des flèches chauffées à blanc, et des portiques de fer qui défilent
        this.mesh(ruban(sol, z.x0, z.x1, 1, .04), this.braise || (this.braise = this.mat('void main(){ float q = fract((v.x - temps * 16.) * .2 - abs(v.y - .5) * .7); float a = smoothstep(.35, .6, q) * smoothstep(1., .96, q); gl_FragColor = vec4(mix(vec3(.9, .12, .02), vec3(1., .66, .24), a * a), a * .96 + .04); }')), false).renderOrder = 2;
        const p = new Pate(), q = new Pate(), L = z.x1 - z.x0, n = Math.max(3, Math.round(L / 7)); for (let i = 0; i < n; i++) { const x = z.x0 + 1.5 + (L - 3) * i / (n - 1), y = sol(x), h = 3.3; p.barre([x, y - .6, -1.45], [x + .5, y + h, -1.25], .09, FER, .07, 6).barre([x, y - .6, 1.45], [x + .5, y + h, 1.25], .05, FER, .04, 6).barre([x + .5, y + h, -1.3], [x + .5, y + h, 1.3], .07, CUIVRE, .07, 6); for (const u of [-.8, 0, .8]) q.poser(new T.SphereGeometry(.11, 8, 6), '#ffb060', [x + .5, y + h - .16, u]); }
        this.mesh(p); this.mesh(q, this.lampes || (this.lampes = new T.MeshBasicMaterial({ vertexColors: true })), false); if (!this.mats.includes(this.lampes)) this.mats.push(this.lampes);
      }
      if (z.genre === 'souffle') { const L = z.x1 - z.x0, g = new T.PlaneGeometry(L, 11).translate((z.x0 + z.x1) / 2, sol(z.x0) + 2.2, -.9); this.mesh(g, this.jet || (this.jet = this.mat(HA + 'void main(){ float n = br(vec2(w.x * 2.6, w.y * .35 - temps * 3.4)) * .6 + br(vec2(w.x * 6., w.y * .8 - temps * 6.)) * .4; float a = smoothstep(.52, .8, n) * smoothstep(0., .12, v.x) * smoothstep(1., .88, v.x) * smoothstep(1., .55, v.y); gl_FragColor = vec4(1., .98, .92, a * .62); }')), false); }
    }
  }
  mat(f) { const m = anime(f); this.mats.push(m); return m; }
  pieges() {
    const { sol, objets } = this.p, r = this.r; for (const o of objets) {
      if (o.type === 'botte') { const p = new Pate(), y = sol(o.x - o.l / 2 - .1); for (const z of [-.72, .72]) { p.poser(new T.CylinderGeometry(.62, .62, 1.3, 20), '#b08a44', [o.x, y + o.H - .58, z], [Math.PI / 2, 0, 0], [1, 1, 1]); for (const k of [-.66, .66]) for (const q of [.2, .38, .54]) p.poser(new T.TorusGeometry(q, .018, 4, 18), '#856428', [o.x, y + o.H - .58, z + k]); } this.mesh(p, BOIS); }
      if (o.type === 'champi') { const y = sol(o.x - o.l / 2 - .1), p = champignon(o.l * .62, .14, r() < .5 ? '#b8402c' : '#c87a2c', r, .2); const m = this.mesh(p); m.position.set(o.x, y + .02, 0); this.mob.push({ m, o, t: 0 }); }
      if (o.type === 'canon') { const p = new Pate(), a = Math.atan2(o.vy, o.vx), y = o.y, c = Math.cos(a), s = Math.sin(a), q = (u, v = 0) => [o.x + u * c - v * s, y + 1.05 + u * s + v * c, 0]; p.barre(q(-1.1), q(1.5), .98, FER, .84, 22).barre(q(1.34), q(1.62), .98, CUIVRE, .98, 22).barre(q(-.3), q(-.05), 1.04, CUIVRE, 1.03, 22).poser(new T.SphereGeometry(.97, 18, 10), FER, q(-1.1)).poser(new T.CircleGeometry(.72, 20), '#0c0a0a', q(1.63), [0, Math.PI / 2, 0]); const e = p; for (const z of [-1.1, 1.1]) { e.poser(new T.TorusGeometry(.66, .09, 6, 22), '#5b3d2c', [o.x - .2, y + .68, z]); for (let i = 0; i < 6; i++) e.barre([o.x - .2, y + .68, z], [o.x - .2 + Math.cos(i * 1.047) * .64, y + .68 + Math.sin(i * 1.047) * .64, z], .04, '#5b3d2c'); } this.mesh(e); }
    }
  }
  /* La lampe : verte quand on a le temps de passer (leve dans physique.js) */
  feu(o, X) {
    const Y = o.y + 3.5; o.lampe = new T.MeshBasicMaterial({ color: '#ff3a20', fog: false }); this.mats.push(o.lampe); const l = new T.Mesh(new T.SphereGeometry(.24, 14, 10), o.lampe); l.position.set(X, Y, -1.9); this.g.add(l);
    const c = new Pate(); c.poser(new T.TorusGeometry(.28, .035, 6, 20), FER, [X, Y, -1.9]).barre([X, this.D.sol(X, -2) - .3, -2], [X, Y - .28, -1.95], .06, FER); this.mesh(c);
  }
  /* Ce qui te poursuit : un mur de blocs qui roulent les uns sur les autres */
  vague(genre) {
    this.rouleaux || (this.rouleaux = {});
    const r = this.r, [a, b, force] = { lave: ['#2c1813', ['#ff7a1c', '#c8320c', '#3a2420'], .62], neige: ['#dfe9f0', ['#f4f8fc', '#c8d8e6', '#a4b8cc'], .6], orage: ['#39444c', ['#5c6a70', '#3c484e', '#8c9890'], .62], ombre: ['#08060c', ['#05030a', '#1c0c34', '#5c2ca0'], .72] }[genre], g = new T.Group(), R = this.rouleaux[genre] = [];
    if (!this.fumee) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), d = x.createRadialGradient(32, 32, 2, 32, 32, 32); d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(.5, 'rgba(255,255,255,.55)'); d.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = d; x.fillRect(0, 0, 64, 64); this.fumee = new T.CanvasTexture(c); }
    const bloc = roc(r, a).fin(), voiles = b.map(color => { const m = new T.SpriteMaterial({ map: this.fumee, color, transparent: true, opacity: force, depthWrite: false }); this.mats.push(m); return m; });
    for (let i = 0; i < 22; i++) { const t = .25 + r() * .75, m = new T.Mesh(bloc, MAT); m.scale.setScalar(t); m.position.set(-t - r() * 2.6, t * .7 + r() * r() * 2.4, (r() - .5) * 6 - .6); m.castShadow = true; g.add(m); R.push([m, m.position.y, r() * 6.3, 4 + r() * 4, .5]); }
    for (let i = 0; i < 54; i++) { const h = r(), t = 2.4 + r() * 3.2, m = new T.Sprite(voiles[i % 3]); m.scale.setScalar(t); m.position.set(-t * .32 - h * h * 3.4 - r() * 7, .3 + h * 6.2, (r() - .5) * 7 - .6); g.add(m); R.push([m, m.position.y, r() * 6.3, 1.5 + r() * 2, .4]); }
    g.visible = false; this.g.add(g); return g;
  }
  poursuivre(f, dt) {
    const V = this.vagues || (this.vagues = {}); for (const k in V) V[k].visible = !!f && f.z.genre === k; if (!f) return; const m = V[f.z.genre] || (V[f.z.genre] = this.vague(f.z.genre)); m.visible = true;
    m.position.set(f.x, this.D.liss(this.D.h2, f.x), 0); for (const [b, y, e, w, k] of this.rouleaux[f.z.genre]) { if (b.isSprite) b.material.rotation += dt * .02; else b.rotation.z -= w * dt; b.position.y = y + Math.abs(Math.sin(TEMPS.value * w + e)) * k; }
  }
  dangers() {
    const r = this.r; for (const o of this.p.dangers) {
      const g = new T.Group(), p = new Pate();
      if (o.type === 'pendule') { p.barre([0, -.1, 0], [0, -o.L + .3, 0], .05, FER, .05, 6).poser(new T.SphereGeometry(o.r, 16, 12), this.d.geants === 'cirque' ? ROUGE : FER, [0, -o.L, 0]); for (let i = 0; i < 12; i++) { const a = i * 2.4, y = 1 - (i + .5) / 6, k = Math.sqrt(1 - y * y); p.poser(new T.ConeGeometry(.08, .24, 6), CUIVRE, [Math.cos(a) * k * o.r * 1.1, -o.L + y * o.r * 1.1, Math.sin(a) * k * o.r * 1.1], [Math.sin(a) * k * 1.57, 0, -Math.cos(a) * k * 1.57 + (y < 0 ? 3.14 : 0)]); }
        const q = new Pate(), h = o.y + o.h, b = this.D.sol(o.x, -2.2); for (const s of [-1, 1]) q.barre([o.x + s * 1.5, b - .3, -2.4], [o.x + s * .25, h + .3, -2.1], .13, '#4b3d32', .1); q.barre([o.x, h, -2.3], [o.x, h, .25], .09, '#4b3d32').barre([o.x - .9, b + 2, -2.3], [o.x + .9, b + 2, -2.3], .07, '#4b3d32'); this.mesh(q, BOIS);
        this.feu(o, o.x - 1.9); }
      else if (o.type === 'presse') {      // un bloc de fer entre deux glissières, avec la même lampe que les balanciers
        const R = o.r, H = o.H + R * 2 + 1.2; p.poser(new T.BoxGeometry(R * 1.9, R * 1.9, 1.9), FER).poser(new T.BoxGeometry(R * 2.05, .22, 2.05), '#c8902c', [0, -R * .82, 0]); for (let i = -2; i < 3; i++) p.poser(new T.ConeGeometry(.1, .2, 5), CUIVRE, [i * R * .36, -R, .7], [Math.PI, 0, 0]); p.barre([0, R * .9, 0], [0, o.H + .8, 0], .16, CUIVRE, .16, 10);
        const q = new Pate(), b = this.D.sol(o.x, -1.3); for (const s of [-1, 1]) q.barre([o.x + s * (R + .22), b - .4, -1.3], [o.x + s * (R + .22), o.y + H, -1.3], .13, '#3c3230', .13); q.poser(new T.BoxGeometry(R * 2 + 1, .5, 1.5), '#3c3230', [o.x, o.y + H, -.7]); this.mesh(q, BOIS); this.feu(o, o.x - R - 1.1);
      }
      else if (o.type === 'boule') { const q = roc(r, this.d.neige ? '#b8c4cc' : this.d.geants === 'cirque' ? ROUGE : this.d.roche); q.poser(new T.TorusGeometry(.99, .07, 5, 20), this.d.neige ? '#d8e0e4' : CUIVRE); p.joindre(q, [0, 0, 0], [o.r, o.r, o.r]); }
      else p.joindre(roc(r, this.d.feu || this.d.geants === 'terre' ? '#4c3430' : this.d.neige ? '#a8bccb' : this.d.roche), [0, 0, 0], [o.r, o.r, o.r]);
      const m = new T.Mesh(p.fin(), MAT); m.castShadow = true; g.add(m); this.g.add(g);
      let cible = null; if (o.type === 'chute') { cible = new T.Mesh(new T.RingGeometry(.3, .44, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ffb060', transparent: true, opacity: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); cible.position.set(o.x, this.p.sol(o.x) + .06, 0); this.g.add(cible); this.mats.push(cible.material); }
      if (o.type === 'boule' && this.d.geants === 'cirque') this.tresor('ballon', .1, b => { m.visible = false; b.scale.setScalar(o.r * 2); b.position.y = -o.r; b.castShadow = true; g.add(b); });
      this.mob.push({ m: g, d: o, cible });
    }
  }
  /* t : le temps de la course, le même que pour la physique. x : le vélo, pour ne bouger que ce qui se voit */
  bouger(t, x, dt) {
    for (const q of this.mob) { const o = q.d || q.o; if (Math.abs(o.x - x) > 45) continue;
      if (q.o) { q.t = Math.max(0, q.t - dt * 2.4); const k = Math.sin(q.t * 14) * q.t * .45; q.m.scale.set(1 + k * .4, 1 - k, 1 + k * .4); continue; }
      const w = ou(o, t); q.m.visible = !!w; if (w) { if (o.lampe) o.lampe.color.set(leve(o, t) ? '#5dff7a' : '#ff3a20'); if (o.type === 'pendule') { q.m.position.set(o.x, o.y + o.h, 0); q.m.rotation.z = w[2]; } else { q.m.position.set(w[0], o.type === 'boule' ? this.p.sol(w[0]) + o.r : w[1], 0); q.m.rotation.z = w[2]; } }
      if (q.cible) { const u = (t / o.T + o.f) % 1, v = u < .42 ? 1 - u / .42 : (u - .42) / .58 * .6; q.cible.material.opacity = u < .42 ? .95 : v * .5; q.cible.scale.setScalar(u < .42 ? .7 + v * .9 : 1.6); } }
    for (const [m, v] of this.tourne) m.rotation.z += v * dt;
    for (const [m, y, e, a] of this.flotte) if (Math.abs(m.position.x - x) < 60) { m.position.y = y + Math.sin(TEMPS.value * .8 + e) * .35; m.rotation.y = a + Math.sin(TEMPS.value * .5 + e) * .45; }
    for (const [m] of this.cieux) m.rotation.y += dt * .03;
  }
  /* Poser un trésor quand il est chargé, si la route est toujours là. Sans réseau, le décor reste comme il est. */
  tresor(nom, lueur, f) { tresor(nom, lueur).then(m => { if (this.clos) { m.material.dispose(); return; } this.mats.push(m.material); f(m); }).catch(() => {}); }
  tresors(genre) {
    const G = TRESORS[genre]; if (!G) return; let g = 11; const rr = () => r(), r = () => (g = g * 16807 % 2147483647) / 2147483647, { debut, fin } = this.p; let i = 0;
    for (let x = debut + 14; x < fin - 12; x += G.pas * (.8 + r() * .4), i++) {
      const [nom, t, d, l, h = 0, face = 0] = G.l[i % G.l.length], z = -d - r() * 3; let X = x; for (let k = 0; k < 8 && !this.D.libre(X, z); k++) X += 3; if (!this.D.libre(X, z)) continue; const a = (r() - .5) * .9, e = r() * 6.3;
      this.tresor(nom, l, m => { m.scale.setScalar(t * (h ? 1 : .9 + e * .03)); m.position.set(X, (h ? this.D.liss(this.D.h2, X) : this.D.sol(X, z)) + h - .04 * t, z); m.rotation.set(face, a, h || genre !== 'debris' ? 0 : (e - 3) * .06); m.castShadow = m.receiveShadow = true; if (h) this.flotte.push([m, m.position.y, e, a]); if (h && SOLIDES.includes(nom)) { const R = nom === 'chalet' ? .5 : .36, q = new Pate(); q.joindre(roc(rr, '#6a5f54', .1), [0, 1, 0], [R, R * .5, R]).joindre(roc(rr, '#564c44', .05), [0, 2, 0], [R * .62, R * 1.1, R * .62]); const f = this.mesh(q, MAT, false); f.position.y = -.015; m.add(f); } this.g.add(m); });
    }
    for (const [nom, t, k, x, y] of G.ciel || []) this.tresor(nom, .55, m => { m.scale.setScalar(t); m.material.fog = false; m.renderOrder = -6; m.rotation.set(.25, 2.6, .3); this.g.add(m); this.cieux.push([m, k, x, y]); if (nom === 'terre' && this.planete) { this.planete.visible = false; } });
  }
  rebond(x) { const q = this.mob.find(q => q.o && Math.abs(q.o.x - x) < 2.2); if (q) q.t = 1; }
  /* Semer de grandes choses derrière le chemin, par tronçons */
  loin(parM, z0, z1, f) { const { debut, bout } = this.p, r = this.r, l = []; for (let i = 0; i < (bout - debut) * parM; i++) { const x = debut + 4 + r() * (bout - debut - 8), z = -(z0 + r() * (z1 - z0)); if (this.D.libre(x, z)) l.push([x, this.D.sol(x, z) - .1, z, f(r, z), r() * 6.3, .85 + r() * .3]); } return l; }
  champi() {
    const r = this.r; for (const [R, H, c, n, z0, z1] of [[2.6, 5.5, '#8c3a44', .1, 6, 15], [1.9, 3.2, '#4c7878', .13, 4.5, 12], [4.4, 11, '#5c4a74', .09, 15, 34], [.5, .7, '#b07c44', .55, 2, 7]]) this.D.semer(champignon(R, H, c, r, .6).fin(), MAT, this.loin(n, z0, z1, r => .7 + r() * .65), true);
    this.D.semer(champignon(.22, .3, '#58c8a8', r).fin(), MAT, this.loin(.8, 1.5, 5, r => .7 + r() * .9), false);
  }
  iles() {
    const r = this.r, { debut, bout } = this.p; for (let i = 0; i < 26; i++) { const x = debut + r() * (bout - debut), z = -24 - r() * 70, R = 2.5 + r() * 5, p = new Pate(); p.joindre(roc(r, '#85796a', .2), [0, r() * 6, 0], [R * 1.05, R * .9, R * 1.05]).joindre(roc(r, '#6f6558', .05), [0, r() * 6, 0], [R * .62, R * 1.5, R * .62]).poser(new T.SphereGeometry(1, 16, 7), '#7b8a4c', [0, 0, 0], [0, 0, 0], [R * 1.02, R * .3, R * 1.02]); const m = this.mesh(p, MAT, false), y = this.D.liss(this.D.h2, x) + 1 + r() * 13; m.position.set(x, y, z); if (i % 2) { const s = new T.Mesh(sapin(r, { h: R * 1.1, teintes: ['#2c3c28', '#5c7048'], loin: true }), RAMURE); s.position.y = R * .22; m.add(s); } else this.tresor(ILES[i / 2 % 4], .12, t => { t.scale.setScalar(R * 1.7); t.position.y = R * .24; t.rotation.y = (i % 5 - 2) * .25; m.add(t); }); }
  }
  rouages() {
    const r = this.r, { debut, bout } = this.p, G = [rouage(4).fin(), rouage(6.5, .7, '#6c4c34').fin(), rouage(2.4, .4, '#a07840').fin()]; for (let x = debut + 10, i = 0; x < bout - 10; x += 9 + r() * 10, i++) { const k = i % 3, z = [-13, -22, -8][k] - r() * 4, m = this.mesh(G[k], MAT); m.castShadow = k !== 1; m.position.set(x, this.D.sol(x, z) + [1.4, 2.5, 1][k] + r() * 1.5, z); this.tourne.push([m, [.35, -.2, .7][k]]); }
    for (let x = debut + 30; x < bout; x += 120) { const p = new Pate(), z = -40, y = this.D.sol(x, z) - 2; p.poser(new T.BoxGeometry(9, 34, 9), '#5c4a38', [x, y + 17, z]).poser(new T.ConeGeometry(8, 9, 4), '#3c3230', [x, y + 38.5, z], [0, Math.PI / 4, 0]).poser(new T.CylinderGeometry(3.6, 3.6, .4, 30), '#d8c090', [x, y + 27, z + 4.6], [Math.PI / 2, 0, 0], 1, .55); for (let i = 0; i < 12; i++) p.poser(new T.BoxGeometry(.22, .7, .1), '#2c2420', [x + Math.sin(i * .5236) * 3, y + 27 + Math.cos(i * .5236) * 3, z + 4.85], [0, 0, -i * .5236]); this.mesh(p, MAT, false); for (const [L, v] of [[2.7, -.25], [1.8, -.021]]) { const m = this.mesh(new Pate().barre([0, -.4, 0], [0, L, 0], .13, '#2c2420', .05), MAT, false); m.position.set(x, y + 27, z + 4.95); this.tourne.push([m, v]); } }
  }
  terre() {
    const { debut, bout } = this.p, r = this.r, g = new T.SphereGeometry(15, 48, 32), P = g.attributes.position, K = [], c = new T.Color(); for (let i = 0; i < P.count; i++) { const x = P.getX(i) / 15, y = P.getY(i) / 15, z = P.getZ(i) / 15, n = Math.sin(x * 4 + 1) * Math.cos(y * 5) + Math.sin(z * 6 + x * 3) * .6, lum = Math.max(.03, Math.min(1, .25 + x * .8 + y * .3 + z * .25)); c.set(Math.abs(y) > .86 ? '#e8eef0' : n > .45 ? '#5c7444' : '#2c5c8c'); if (Math.sin(x * 9 + y * 14) * Math.sin(y * 11 - z * 5) > .45) c.lerp(C('#ffffff'), .7); c.multiplyScalar(lum); K.push(c.r, c.g, c.b); } g.setAttribute('color', new T.Float32BufferAttribute(K, 3));
    this.planete = this.mesh(g, new T.MeshBasicMaterial({ vertexColors: true, fog: false }), false); this.mats.push(this.planete.material); this.planete.renderOrder = -6;
    const cr = new T.TorusGeometry(1, .22, 6, 26).rotateX(Math.PI / 2).scale(1, .55, 1); this.D.semer(new Pate().poser(cr, '#8c8b8e').poser(new T.CircleGeometry(.95, 22).rotateX(-Math.PI / 2), '#4c4c52', [0, .05, 0]).fin(), MAT, this.loin(.1, 3, 20, r => .6 + r() * 2), false);
    const x = this.p.fin - 30, p = new Pate(), y = this.D.sol(x, -6); p.barre([x, y, -6], [x, y + 3.4, -6], .035, '#b8b8bc').poser(new T.PlaneGeometry(1.7, 1, 1, 1), '#8a3f14', [x + .87, y + 2.85, -6]); this.mesh(p, lueur(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), '0.'));
  }
  cirque() {
    const r = this.r, { debut, bout } = this.p; for (let x = debut + 20, i = 0; x < bout; x += 26 + r() * 22, i++) { const z = -16 - r() * 14, R = 4 + r() * 3, p = new Pate(), n = 16, A = i % 2 ? '#3c4c6c' : ROUGE; for (let k = 0; k < n; k++) { const c = k % 2 ? CREME : A; p.poser(new T.CylinderGeometry(R, R, R * .7, 2, 1, true, k / n * 6.283, 6.283 / n), c, [0, R * .35, 0]).poser(new T.CylinderGeometry(.05, R * 1.12, R * .9, 2, 1, true, k / n * 6.283, 6.283 / n), c, [0, R * 1.13, 0]); } p.barre([0, R * 1.5, 0], [0, R * 1.5 + 1.8, 0], .06, FER).poser(new T.BoxGeometry(1.1, .55, .03), '#c9813a', [.58, R * 1.5 + 1.5, 0]); const m = this.mesh(p); m.position.set(x, this.D.sol(x, z) - .4, z); }
    const p = new Pate(), K = ['#ffd080', '#ff8c50', '#90d8b0']; for (let x = debut + 12; x < this.p.fin - 4; x += 9) { const a = this.D.sol(x, -3.2), b = this.D.sol(x + 9, -3.2); if (!this.D.libre(x, -3.2) || !this.D.libre(x + 9, -3.2) || !this.D.libre(x + 4.5, -3.2)) continue; p.barre([x, a - .3, -3.2], [x, a + 3.2, -3.2], .05, '#5b3d2c'); for (let i = 1; i < 9; i++) { const t = i / 9; p.poser(new T.SphereGeometry(.09, 7, 5), K[i % 3], [x + 9 * t, a + 3.2 + (b - a) * t - Math.sin(t * Math.PI) * .9, -3.2], [0, 0, 0], 1, .95); } } this.mesh(p, MAT, false);
  }
  envers() {
    const r = this.r, { debut, bout } = this.p, s = sapin(r, { h: 6, teintes: ['#4c2458', '#b070a8'], loin: true }); for (let x = debut + 8; x < bout; x += 11 + r() * 12) { const z = -9 - r() * 22, h = 15 + r() * 7, m = new T.Mesh(s, RAMURE); m.rotation.set(Math.PI, r() * 6, 0); m.scale.setScalar(.9 + r() * .8); m.position.set(x, this.D.liss(this.D.h2, x) + h, z); this.g.add(m); }
    for (let x = debut + 30; x < bout; x += 55 + r() * 30) { const p = new Pate(), z = -14 - r() * 8; p.poser(new T.BoxGeometry(4, 3, 3.4), '#8c6c54', [0, 1.5, 0]).poser(new T.CylinderGeometry(.1, 3.3, 2.2, 4), '#7c3c4c', [0, 4, 0], [0, Math.PI / 4, 0]).poser(new T.BoxGeometry(.8, 1, .1), '#ffd890', [-.9, 1.7, 1.72], [0, 0, 0], 1, .8).poser(new T.BoxGeometry(.9, 1.9, .1), '#4c3428', [.9, .95, 1.72]).poser(new T.BoxGeometry(.6, 1.6, .6), '#6c5c54', [1.1, 4.4, 0]); const m = this.mesh(p); m.rotation.z = Math.PI + (r() - .5) * .4; m.position.set(x, this.D.liss(this.D.h2, x) + 11 + r() * 4, z); }
  }
  debris() {
    const r = this.r, { debut, bout } = this.p, q = roc(r, '#4c2c28').fin(); for (let x = debut + 8; x < bout; x += 8 + r() * 9) { const z = -10 - r() * 45, m = this.mesh(q, MAT, false), t = .5 + r() * r() * 4; m.scale.set(t, t * .8, t); m.rotation.set(r() * 6, r() * 6, 0); m.position.set(x, this.D.liss(this.D.h2, x) + 7 + r() * 20, z); this.tourne.push([m, (r() - .5) * .3]); }
  }
  suivre(cam) { if (this.planete) this.planete.position.set(cam.position.x * .96 + 22, cam.position.y * .95 + 22, -125); for (const [m, k, x, y] of this.cieux) m.position.set(cam.position.x * k + x, cam.position.y * .95 + y - m.scale.x / 2, -125); }
  fermer() { this.clos = true; if (this.fumee) this.fumee.dispose(); this.mats.forEach(m => m.dispose()); }
}
