// Couleurs des vêtements de Niamh, partagées par la garde-robe
// (essai-garde-robe.html), le site (character.js), le studio photo et
// l'Atelier.
//
// Chaque matériau d'un vêtement = une zone. On repeint sa texture dans le
// navigateur : la couleur principale du tissu prend la teinte choisie, les
// plis et les ombres sont gardés, et les détails d'une autre couleur
// (broderies, boutons, boucles) ne bougent pas.
//
// Pas d'import de three ici : la page et character.js ne chargent pas three
// depuis la même adresse, on réutilise donc la classe de la texture d'origine.

export const CLE_COULEURS = 'niamh-garde-robe-couleurs';
export const CLE_TENUES = 'niamh-garde-robe-mes-tenues';
export const enHex = c => '#' + c.map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
export const deHex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

export function zonesDe(racine) {
  const zones = new Map(); // nom du matériau -> { materiaux: [], texture }
  racine.traverse(o => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m.map || !m.map.image || /SKIN/.test(m.name)) continue; // pieds fournis avec les sandales
      const nom = m.name.replace(/ \(Outline\)$/, '');
      if (!zones.has(nom)) zones.set(nom, { materiaux: [], texture: m.map });
      zones.get(nom).materiaux.push(m);
    }
  });
  return [...zones.values()];
}

export function lirePixels(texture) {
  const img = texture.image;
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  const donnees = ctx.getImageData(0, 0, c.width, c.height);
  // couleur principale du tissu = médiane des pixels opaques
  const r = [], g = [], b = [];
  for (let i = 0; i < donnees.data.length; i += 4 * 7) {
    if (donnees.data[i + 3] < 128) continue;
    r.push(donnees.data[i]); g.push(donnees.data[i + 1]); b.push(donnees.data[i + 2]);
  }
  const med = t => (t.sort((x, y) => x - y)[t.length >> 1] || 0) / 255;
  return { canvas: c, ctx, origine: new Uint8ClampedArray(donnees.data), donnees, principale: [med(r), med(g), med(b)] };
}

// Une passe de teinture : les pixels proches de « source » (en teinte, pas
// en clarté) prennent la couleur « cible », plis et ombres gardés.
function passe(src, dst, [pr, pg, pb], [cr, cg, cb]) {
  const lumP = Math.max(0.04, 0.299 * pr + 0.587 * pg + 0.114 * pb);
  for (let i = 0; i < src.length; i += 4) {
    const r = src[i] / 255, g = src[i + 1] / 255, b = src[i + 2] / 255;
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const k = lum / lumP;
    const ecart = Math.hypot(r - pr * k, g - pg * k, b - pb * k);
    const poids = Math.min(1, Math.max(0, 1 - (ecart - 0.06) / 0.14));
    const f = Math.min(k, 1.4);
    dst[i] = (r * (1 - poids) + cr * f * poids) * 255;
    dst[i + 1] = (g * (1 - poids) + cg * f * poids) * 255;
    dst[i + 2] = (b * (1 - poids) + cb * f * poids) * 255;
    dst[i + 3] = src[i + 3];
  }
}

// hex = couleur du tissu principal (ou null) ; autres = [[sourceHex, hex], …]
// pour repeindre aussi une couleur secondaire précise (ex. un liseré vert)
export function teindre(zone, hex, autres = []) {
  const px = zone.px || (zone.px = lirePixels(zone.texture));
  const dst = px.donnees.data;
  dst.set(px.origine);
  if (hex) passe(px.origine, dst, px.principale, deHex(hex));
  for (const [source, cible] of autres) passe(new Uint8ClampedArray(dst), dst, deHex(source), deHex(cible));
  px.ctx.putImageData(px.donnees, 0, 0);
  if (!zone.nouvelle) {
    const t = zone.nouvelle = new zone.texture.constructor(px.canvas);
    t.flipY = zone.texture.flipY; t.colorSpace = zone.texture.colorSpace;
    t.wrapS = zone.texture.wrapS; t.wrapT = zone.texture.wrapT;
    t.magFilter = zone.texture.magFilter; t.minFilter = zone.texture.minFilter;
    t.anisotropy = zone.texture.anisotropy;
    if (zone.texture.channel !== undefined) t.channel = zone.texture.channel;
    for (const m of zone.materiaux) {
      // l'ombre du tissu utilise souvent la même image (dans un autre objet texture)
      if (m.shadeMultiplyTexture && m.shadeMultiplyTexture.image === zone.texture.image) {
        m.userData.ombreOrigine = m.shadeMultiplyTexture;
        m.shadeMultiplyTexture = t;
      }
      m.map = t; m.needsUpdate = true;
    }
  }
  zone.nouvelle.needsUpdate = true;
}

export function revenirOrigine(zone) {
  if (!zone.nouvelle) return;
  for (const m of zone.materiaux) {
    if (m.userData.ombreOrigine) { m.shadeMultiplyTexture = m.userData.ombreOrigine; delete m.userData.ombreOrigine; }
    m.map = zone.texture; m.needsUpdate = true;
  }
  zone.nouvelle.dispose(); zone.nouvelle = null;
}

// Repeint une pièce entière : choix = { indexDeZone: '#rrggbb' }, plus
// éventuellement { 'indexDeZone/#source': '#rrggbb' } pour une couleur secondaire
export function teindrePiece(racine, choix) {
  if (!choix) return;
  zonesDe(racine).forEach((zone, i) => {
    const autres = Object.entries(choix).filter(([k]) => k.startsWith(i + '/')).map(([k, v]) => [k.slice(k.indexOf('/') + 1), v]);
    if (choix[i] || autres.length) teindre(zone, choix[i] || null, autres);
  });
}

// Tenues sauvegardées dans « Mes tenues » (garde-robe), même navigateur
export function mesTenues() {
  try { return JSON.parse(localStorage.getItem(CLE_TENUES) || '[]'); } catch { return []; }
}
