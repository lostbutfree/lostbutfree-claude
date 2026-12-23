// decor-catalogue.js — le catalogue des objets de décor 3D (Assets/decor),
// partagé par l'Atelier, le studio photo et la garde-robe.
//   chargerCatalogue() → Promise<{ groupes, objets, parId }>
//   vignette(id) → adresse de la petite image de l'objet (96 px)

const DOSSIER = new URL('../Assets/decor/', import.meta.url).href;
let promesse = null;

export function chargerCatalogue() {
  if (!promesse) {
    promesse = fetch(DOSSIER + 'decor.json', { cache: 'no-cache' })
      .then(r => r.json())
      .then(c => ({ ...c, parId: new Map(c.objets.map(o => [o.id, o])) }));
  }
  return promesse;
}

export function vignette(id) {
  return DOSSIER + 'vignettes/' + encodeURIComponent(id) + '.webp';
}

