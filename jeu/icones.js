/* Un dessin par matière, à plat : [couleur, tracé] dans une case de 24. Aucune image à charger. */
const B = '#8a6a45', C = '#d9bd8c', F = '#5d7a3c', P = '#8f8c84', O = '#d19a45', G = '#3a3631';
const buche = (a, b) => [[a, 'M3 13h13v6H3zM6 6h13v6H6z'], [b, 'M16 13a2.4 3 0 1 0 .1 0zM19 6a2.4 3 0 1 0 .1 0z']];
const D = {
  frais: [['#c8643a', 'M9 8c5 0 6 4 3 8l-5 6c-3-2-3-10 2-14z'], [F, 'M10 9c0-4 2-6 4-7 0 3 1 3 5 2-1 4-4 6-9 5z']],
  conserves: [['#b9c0b4', 'M7 3h10v3H7z'], ['#b5522f', 'M6 7h12v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z'], [C, 'M8 11h8v5H8z']],
  bois: buche(B, C), sec: buche(B, C), vert: buche('#5f6b3e', '#a9b27a'),
  pierre: [[P, 'M3 17l3-7 6-3 6 3 3 7-4 3H7z'], ['#b5b2a8', 'M6 10l6-3 2 5-5 2z']],
  graines: [[O, 'M7 11c3-4 6-2 5 1s-5 4-7 3c0-2 1-3 2-4zM16 5c3-3 5-1 4 2s-5 4-6 2c0-2 1-3 2-4zM17 15c3-3 5-1 4 2s-5 4-6 2c0-2 1-3 2-4z']],
  compost: [['#4f3a29', 'M2 19c3-8 6-10 10-10s7 2 10 10z'], [F, 'M12 10c0-4-2-6-5-6 0 4 2 6 5 6zm0 0c0-5 3-7 6-7 0 5-3 7-6 7z']],
  argile: [['#a9643f', 'M4 18c-1-5 2-8 6-8 1-3 6-3 7 1 4 1 4 5 2 8z'], ['#c98a62', 'M8 12c2-1 4-1 4 0s-3 2-4 0z']],
  minerai: [[G, 'M3 17l3-8 7-3 6 4 2 7-5 3H7z'], ['#b8633a', 'M8 10l3-1 1 3-3 1zM14 12l3 1-1 3-3-1z']],
  fibres: [['#b5a870', 'M11 21C7 14 6 9 7 3c3 5 4 9 5 12 0-5 1-9 5-12 1 7-1 12-4 18z'], [B, 'M8 14h8v3H8z']],
  ble: [['#dcb44a', 'M12 2l2 3-2 3-2-3zM8 6l3 2 0 4-3-2zM16 6l-3 2 0 4 3-2zM8 11l3 2 0 4-3-2zM16 11l-3 2 0 4 3-2zM11.3 15h1.4v7h-1.4z']],
  herbes: [[F, 'M12 22c-1-8-5-9-9-9 1 6 4 8 9 9zm0 0c1-8 5-9 9-9-1 6-4 8-9 9zM12 14c-3-4-3-8 0-12 3 4 3 8 0 12z']],
  laine: [['#d8d0c0', 'M12 4a8 8 0 1 0 .1 0z'], ['#9c9382', 'M6 9l11 9-1 1L5 10zM8 6l11 9-.6 1.2L7 7zM5 13l7 6-1 1-6-5z']],
  miel: [['#e0a030', 'M6 8h12v10a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z'], [B, 'M5 4h14v4H5z']],
  planches: [[B, 'M2 16l14-5 5 2-14 6z'], [C, 'M2 10l14-5 5 2-14 6z']],
  corde: [['#b59a62', 'M12 3a9 9 0 1 0 .1 0zm0 5a4 4 0 1 1-.1 0z'], ['#7f693c', 'M11 3h2v5h-2zM11 16h2v5h-2zM3 11h5v2H3zM16 11h5v2h-5z']],
  briques: [['#a24b2e', 'M3 6h8v5H3zM13 6h8v5h-8zM3 13h4v5H3zM9 13h8v5H9zM19 13h2v5h-2z']],
  charbon: [[G, 'M4 17l2-6 5-2 3-4 5 5 1 7-5 3H8z'], ['#6a655d', 'M9 12l3-1 1 2-3 2z']],
  farine: [['#d8cdb4', 'M6 8c-3 5-3 9 0 13h12c3-4 3-8 0-13z'], [B, 'M7 3l10 0-2 4H9z']],
  pain: [['#b87836', 'M3 14c0-5 4-8 9-8s9 3 9 8c0 3-2 5-4 5H7c-2 0-4-2-4-5z'], ['#e6c08a', 'M8 8l2 0 1 5-2 0zM13 7.500l2 .5 1 5-2 0z']],
  fer: [['#9aa3a8', 'M6 8h12l4 9H2z'], ['#c6ced2', 'M6 8h12l-1 3H7z']],
  tissu: [['#7a4a3a', 'M4 5h16v14H4z'], ['#a8745c', 'M4 8h16v2H4zM4 14h16v2H4z']],
  remedes: [['#6f8f6a', 'M9 8h6c3 3 4 6 3 9a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4c-1-3 0-6 3-9z'], [B, 'M9 3h6v4H9z'], ['#dfe6d4', 'M11 12h2v2h2v2h-2v2h-2v-2H9v-2h2z']],
  manteaux: [['#6b4f3a', 'M8 3h8l5 5-2 4-2-1v10H7V11l-2 1-2-4z'], [C, 'M11 3h2v18h-2z']],
  entrain: [['#e07a2a', 'M12 2c1 4 6 6 6 12a6 7 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9z'], ['#f5c860', 'M12 12c2 2 3 3 3 5a3 3.5 0 0 1-6 0c0-2 2-3 3-5z']],
  poisson: [['#8fa9b0', 'M2 12c4-6 11-6 15-1l5-4v10l-5-4c-4 5-11 5-15-1z'], [G, 'M6 10.500h1.800v1.800H6z']],
  energie: [['#e8b53c', 'M13 1L4 14h6l-1 9 10-14h-7z']], eau: [['#6f9fb5', 'M12 2c4 5 6 8 6 12a6 6.500 0 0 1-12 0c0-4 2-7 6-12z']],
  ver: [['#b0705a', 'M4 15c0-5 5-5 6-2s3 4 4 0 5-5 6-1l-2.500 1c-.5-1.500-1-1-1.500 1-1.500 5-6.500 5-8.500 1-.5-1-1.500-1-1.500 1z']],
  vif: [['#8fa9b0', 'M2 12c4-6 11-6 15-1l5-4v10l-5-4c-4 5-11 5-15-1z']],
  mouche: [[G, 'M12 8c3 0 4 3 4 6s-2 6-4 6-4-3-4-6 1-6 4-6z'], ['#b7c4c8', 'M11 10C8 4 3 5 3 8s4 5 8 4zm2 0c3-6 8-5 8-2s-4 5-8 4z']],
  champignons: [['#a5583a', 'M3 12c0-6 4-9 9-9s9 3 9 9z'], [C, 'M9 12h6l1 8H8z']],
  sel: [['#c9d6d8', 'M7 9h10l2 12H5z'], [P, 'M8 4h8v4H8z']],
  fromage: [['#dcb44a', 'M2 15L18 5c3 2 4 6 4 10zM2 16h20v4H2z'], ['#b88f2e', 'M12 11a1.800 1.800 0 1 0 .1 0zM17 16.500a1.300 1.300 0 1 0 .1 0z']],
  velo: [[G, 'M5.500 11a4.500 4.500 0 1 0 .1 0zm0 2a2.500 2.500 0 1 1-.1 0zM18.500 11a4.500 4.500 0 1 0 .1 0zm0 2a2.500 2.500 0 1 1-.1 0z'], ['#8a3f14', 'M5 15l3-7h7l1-3h3v1.500h-2l-.6 2 2.600 6.500h-1.600l-1.800-4.500-3.600 5H5zm3.800-5l-1.500 3.800h3zm1.900 0l1.700 3.200 2.300-3.200z']],
  heure: [[O, 'M12 3a9 9 0 1 0 .1 0zm0 3a6 6 0 1 1-.1 0z'], [O, 'M11 7h2v5l3 2-1 1.500-4-2.500z']]
};
const NS = 'http://www.w3.org/2000/svg';
export function icone(k) { const e = document.createElementNS(NS, 'svg'); e.setAttribute('viewBox', '0 0 24 24'); e.setAttribute('aria-hidden', 'true'); e.classList.add('ico'); for (const [c, d] of D[k] || []) { const p = document.createElementNS(NS, 'path'); p.setAttribute('fill', c); p.setAttribute('d', d); e.append(p); } return e; }
