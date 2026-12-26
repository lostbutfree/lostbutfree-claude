// admin-loader.js — charge Niamh sur les pages du site.
// ?edit=bivouac88admin : connexion, puis ouverture de l'Atelier de Niamh
//   (assistant-bivouac88/atelier.html). L'ancien panneau flottant reste
//   joignable avec ?edit=bivouac88admin&ancien=1.
// ?atelier=1 : page affichée DANS l'Atelier (aperçu) : Niamh seule, sans
//   scène ni visite ; c'est l'Atelier qui la pilote.
import { authenticateAdmin, showAdminError } from './admin-auth.js';
import { estCachee, montrerRappel } from './discretion.js';

const OUTILS = ['studio-photo.html', 'essai-garde-robe.html'];

(async function () {
  try {
    const isAdmin =
      new URLSearchParams(window.location.search).get('edit') === 'bivouac88admin';

    const params = new URLSearchParams(window.location.search);
    const dansAtelier = params.get('atelier') === '1' && window.parent !== window;

    // Authentification AVANT tout chargement du panneau.
    if (isAdmin) {
      const authorized = await authenticateAdmin();
      if (!authorized) return;

      // Outil demandé (studio photo, garde-robe) : on y retourne, connecté.
      // La connexion GitHub ne revient que sur les pages du site, d'où ce détour.
      const outil = params.get('outil');
      if (OUTILS.includes(outil)) {
        const racineOutil = window.B88?.racine || '';
        window.location.replace(new URL(racineOutil + 'assistant-bivouac88/' + outil, window.location.href).href);
        return;
      }

      if (outil === 'coulisses') {
        window.location.replace(new URL((window.B88?.racine || '') + 'chiffres/', window.location.href).href);
        return;
      }

      // Le nouvel Atelier remplace le panneau flottant.
      if (params.get('ancien') !== '1') {
        if (!document.body) {
          await new Promise(r => document.addEventListener('DOMContentLoaded', r, { once: true }));
        }
        const racineAtelier = window.B88?.racine || '';
        const cible = new URL(racineAtelier + 'assistant-bivouac88/atelier.html', window.location.href);
        const pageActuelle = document.body.dataset.page;
        if (pageActuelle) cible.searchParams.set('page', pageActuelle);
        window.location.replace(cible.href);
        return;
      }
    }
    const racine = window.B88?.racine || '';
    const url = racine + 'assistant-bivouac88/js/scenes-v2.json';

    // Charger les scènes.
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error('Impossible de charger le JSON des scènes.');
    }
    const data = await response.json();
    if (!data || data.version !== 2 || !Array.isArray(data.scenes)) {
      throw new Error('JSON des scènes invalide.');
    }
    // Le module peut s'exécuter avant que <body> existe (chargé depuis <head>).
    if (!document.body) {
      await new Promise(r => document.addEventListener('DOMContentLoaded', r, { once: true }));
    }
    // Déterminer les scènes adaptées à la page et à l'appareil.
    const page = document.body.dataset.page || '';
    const device = window.innerWidth < 768 ? 'mobile' : 'pc';
    const matchingScenes = data.scenes.filter(scene =>
      scene.enabled &&
      scene.pages.includes(page) &&
      scene.devices.includes(device)
    );

    // Hitbox initiale.
    const initialScene = [...matchingScenes]
      .sort((a, b) => (Number(b.priority) || 0) - (Number(a.priority) || 0))
      .find(scene => scene.trigger?.type === 'load')
      || matchingScenes[0];
    window.B88_INITIAL_HITBOX =
      initialScene?.steps?.[0]?.hitbox
      || initialScene?.hitbox
      || data.avatar?.hitbox
      || { width: 140, height: 145, offsetX: 0, offsetY: 0 };

    // Niamh accompagne Bivouac88 : elle vient sur les pages du projet,
    // même sans scène enregistrée (scene-reader.js la fait accompagner la
    // visite et se poser dans le coin). Pas sur l'accueil Lost but Free
    // (le hub, décision de Tito le 08/12). Sur le journal, elle n'est qu'une
    // petite bulle dans un coin (bulle.js, Tito 25/12).
    const SANS_NIAMH = ['hub'];
    if (!isAdmin && !dansAtelier && (!page || SANS_NIAMH.includes(page))) return;

    // Charger les styles.
    const cssDialogue = document.createElement('link');
    cssDialogue.rel = 'stylesheet';
    cssDialogue.href = racine + 'assistant-bivouac88/css/dialogue.css';
    document.head.appendChild(cssDialogue);

    const cssCharacter = document.createElement('link');
    cssCharacter.rel = 'stylesheet';
    cssCharacter.href = racine + 'assistant-bivouac88/css/character.css';
    document.head.appendChild(cssCharacter);

    const cssBulles = document.createElement('link');
    cssBulles.rel = 'stylesheet';
    cssBulles.href = racine + 'assistant-bivouac88/css/bulles.css';
    document.head.appendChild(cssBulles);

    if (page === 'journal' && !isAdmin && !dansAtelier) {
      await import('./bulle.js');
      return;
    }

    // Le visiteur a caché Niamh : on ne charge rien de lourd, seulement la
    // pastille qui la rappelle (discretion.js).
    if (!isAdmin && !dansAtelier && estCachee()) {
      window.B88_NIAMH_CACHEE = true;
      montrerRappel(() => demarrer().catch(erreur => console.error('[Bivouaciste] Erreur de chargement :', erreur)));
      return;
    }
    // La page d'abord, Niamh ensuite : sa 3D est lourde, on attend que la page
    // soit chargée et que le navigateur souffle (bilan qualité du 08/12/2026).
    if (!isAdmin && !dansAtelier) await apresLaPage();
    await demarrer();

    function apresLaPage() {
      return new Promise(resoudre => {
        const ensuite = () => {
          if ('requestIdleCallback' in window) requestIdleCallback(() => resoudre(), { timeout: 1500 });
          else setTimeout(resoudre, 300);
        };
        if (document.readyState === 'complete') ensuite();
        else window.addEventListener('load', ensuite, { once: true });
      });
    }

    async function demarrer() {
    // Forme de la bulle du dialogue choisie dans l'Atelier.
    window.B88_BULLE = data.avatar?.bulle || null;

    // Charger les modules du Bivouaciste.
    await import('./character.js');
    await import('./dialogue.js');
    await import('./scene-reader.js');

    // Le contrôleur n'est chargé qu'après validation Cloudflare.
    if (isAdmin) {
      window.B88_SCENES_DATA = data;
      await import('./controller.js');
    }

    if (dansAtelier) {
      // Aperçu de l'Atelier : aucune scène ne part toute seule.
      window.B88_ATELIER = true;
      window.b88InitScenes({ ...data, scenes: [] });
      document.dispatchEvent(new CustomEvent('b88:atelier-pret'));
      window.parent.postMessage({ type: 'b88-atelier-pret' }, window.location.origin);
      return;
    }

    window.b88InitScenes(data);

    console.info(
      `[Bivouaciste] ${matchingScenes.length} scène(s) disponible(s) pour "${page}" / "${device}".`
    );
    }

  } catch (error) {
    console.error('[Bivouaciste] Erreur de chargement :', error);

    const isAdmin =
      new URLSearchParams(window.location.search).get('edit') === 'bivouac88admin';

    if (isAdmin) {
      showAdminError('Erreur de chargement : ' + error.message);
    }
  }
})();
