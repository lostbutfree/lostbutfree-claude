#!/usr/bin/env python3
"""Tenue 11 « balade en ville » : tout redessiné à 100 %, ramené dans les
tons de l'elfe des bois en gardant l'esprit (tenue de ville, sangles,
pochette) :
- blouse épaules dénudées couleur parchemin, plis doux, ourlets piqués ;
  col roulé vert forêt côtelé ;
- jupe en toile sauge (au lieu du bleu ciel), ceinture et sangles de cuir
  brun, boucles en laiton, petite étiquette orange (l'orange du site) ;
- sangles de cuisse en cuir ; chaîne fleurie (fleurs blanches, laiton) ;
- pochette de ceinture en cuir brun, tirette orange, plaque gravée d'une
  feuille ;
- jambières côtelées en dégradé parchemin → sauge (au lieu de bleu → rose) ;
- sandales de bois (veinage maison), brides de cuir sombre.
De l'original on ne garde que la forme visible et la place des choses.
Textures ramenées à 1024 px max, palette 256 couleurs.

Usage : python3 dessiner-balade.py dossier [dossier_apercus]
"""
import io, sys, math
import numpy as np
from PIL import Image, ImageDraw
from importlib.machinery import SourceFileLoader
from pathlib import Path

ICI = Path(__file__).parent
rp = SourceFileLoader('rp', str(ICI / 'recolorer-piece.py')).load_module()
dc = SourceFileLoader('dc', str(ICI / 'dessiner-robe-capuche.py')).load_module()
ar = SourceFileLoader('ar', str(ICI / 'dessiner-archere.py')).load_module()
rv = SourceFileLoader('rv', str(ICI / 'dessiner-reveillon.py')).load_module()

rng = np.random.default_rng(11)
PARCHEMIN = (242, 235, 217)
FORET = (40, 84, 58)
SAUGE = (160, 190, 146)
MOUSSE = (74, 140, 92)
CUIR = (92, 62, 40)
CUIR_SOMBRE = (60, 40, 28)
LAITON = (196, 156, 72)
ORANGE = (229, 142, 38)
BOIS = (150, 112, 74)
TRAIT = (30, 22, 16)

ouvrir, flou, bords, lisser_zone, composants = ar.ouvrir, ar.flou, ar.bords, ar.lisser_zone, ar.composants
hx = rv.h


def masque(a, r=1.0):
    return dc.contour_lisse((a[:, :, 3] > 0.5).astype(np.float32), r) > 0.5


def mesures(a, m):
    r, g, b = a[:, :, 0], a[:, :, 1], a[:, :, 2]
    L = a[:, :, :3].mean(axis=2)
    s = a[:, :, :3].max(2) - a[:, :, :3].min(2)
    return r, g, b, L, s


def petits(zone, mini, maxi):
    lab, t = composants(zone)
    ok = np.zeros(len(t) + 1, bool)
    ok[1:] = (np.array(t) >= mini) & (np.array(t) <= maxi)
    return ok[lab] & zone


def sangles(rgb, a, m, zone):
    """Sangles grises → cuir brun cousu ; pièces claires → laiton ;
    pièces noires (attaches) → cuir sombre."""
    hh, w = m.shape
    r, g, b, L, s = mesures(a, m)
    gris = lisser_zone((s < 0.08) & (L > 0.22) & (L < 0.62) & zone, 1.2)
    metal = petits(lisser_zone((s < 0.1) & (L >= 0.62) & zone, 0.8), 4, 4000)
    noir = lisser_zone((L <= 0.22) & zone, 1.2)
    rgb = np.where(gris[:, :, None], ar.cuir_repousse(hh, w, CUIR, 0.05), rgb)
    rgb = np.where(noir[:, :, None], ar.cuir_repousse(hh, w, CUIR_SOMBRE, 0.04), rgb)
    dm = dc.distance_bord(metal.astype(np.float32), 3)
    rgb = np.where(metal[:, :, None], hx(LAITON)[None, None, :] * (0.78 + 0.22 * np.clip(dm / 3, 0, 1))[:, :, None], rgb)
    rgb = dc.poser(rgb, (bords(gris) | bords(noir) | bords(metal)).astype(np.float32), TRAIT, 0.8)
    rgb = dc.poser(rgb, ar.couture(gris, 3, 6).astype(np.float32), LAITON, 0.6)
    return rgb, gris | metal | noir


def blouse(a):
    """_13 : blouse parchemin + col roulé vert forêt."""
    hh, w = a.shape[:2]
    m = masque(a)
    r, g, b, L, s = mesures(a, m)
    col = lisser_zone((L < 0.6) & m, 3) & m
    y, x = np.mgrid[0:hh, 0:w].astype(np.float32)
    rgb = rv.plis(hh, w, PARCHEMIN, 70, 0.07, 80)
    cote = 0.9 + 0.1 * (np.sin(x / 2.2) > 0)
    rgb = np.where(col[:, :, None], dc.remplir(np.ones((hh, w), np.float32), FORET, 0.04) * cote[:, :, None], rgb)
    blanc = m & ~col
    rgb = dc.poser(rgb, ar.couture(blanc, 4, 6).astype(np.float32), (196, 176, 140), 0.8)
    rgb = dc.poser(rgb, (bords(blanc) | bords(col)).astype(np.float32), (150, 134, 108), 0.7)
    return dc.vers_image(rgb, m.astype(np.float32))


def jupe(a):
    """_15 : jupe sauge + ceinture et sangles de cuir, étiquette orange."""
    hh, w = a.shape[:2]
    m = masque(a)
    r, g, b, L, s = mesures(a, m)
    y, x = np.mgrid[0:hh, 0:w].astype(np.float32)
    serge = 1 + 0.04 * np.sin((x + y) / 1.6)
    rgb = dc.remplir(np.ones((hh, w), np.float32), SAUGE, 0.05) * serge[:, :, None]
    orange = lisser_zone((r - b > 0.3) & (r > 0.6) & m, 0.8)
    toile = lisser_zone((b - r > 0.08) & m, 1.5)
    rgb, cuir = sangles(rgb, a, m, m & ~toile & ~orange)
    rgb = np.where(orange[:, :, None], hx(ORANGE)[None, None, :], rgb)
    rgb = dc.poser(rgb, ar.couture(toile, 4, 6).astype(np.float32), (112, 140, 100), 0.7)
    rgb = dc.poser(rgb, bords(m).astype(np.float32), (90, 110, 80), 0.8)
    return dc.vers_image(rgb, m.astype(np.float32))


def sangles_cuisse(a):
    """_17 : sangles de cuisse."""
    hh, w = a.shape[:2]
    m = masque(a)
    rgb = ar.cuir_repousse(hh, w, CUIR, 0.05)
    rgb, _ = sangles(rgb, a, m, m)
    rgb = dc.poser(rgb, bords(m).astype(np.float32), TRAIT, 0.8)
    return dc.vers_image(rgb, m.astype(np.float32))


def pochette(a):
    """_16 : pochette de cuir brun, tirette orange, plaque à feuille."""
    hh, w = a.shape[:2]
    m = masque(a)
    r, g, b, L, s = mesures(a, m)
    orange = lisser_zone((r - b > 0.3) & (r > 0.6) & m, 0.8)
    plaque = lisser_zone((s < 0.08) & (L > 0.3) & m, 2)
    plaque = petits(plaque, 200, 10 ** 6)
    rgb = ar.cuir_repousse(hh, w, CUIR, 0.06)
    dm = dc.distance_bord(m.astype(np.float32), 12)
    rgb *= (0.8 + 0.2 * np.clip(dm / 12, 0, 1))[:, :, None]
    # rabat : les lignes sombres de l'original = coutures du rabat
    rabat = lisser_zone((L < 0.12) & m, 1) & ~bords(m)
    rgb = dc.poser(rgb, rabat.astype(np.float32), CUIR_SOMBRE, 0.9)
    rgb = np.where(orange[:, :, None], hx(ORANGE)[None, None, :], rgb)
    rgb = np.where(plaque[:, :, None], hx(LAITON)[None, None, :], rgb)
    S = rv.S
    cal = Image.new('RGBA', (w * S, hh * S), (0, 0, 0, 0))
    lab, t = composants(plaque)
    for k, n in enumerate(t, 1):
        ys, xs = np.nonzero(lab == k)
        ar.feuille_chene(cal, xs.mean() * S, ys.mean() * S, min(np.ptp(xs), np.ptp(ys) * 2.2) * 0.8 * S, 0, (120, 88, 40, 255), (230, 200, 130, 255))
    rgb = rv.poser(rgb, cal, m.astype(np.float32))
    rgb = dc.poser(rgb, ar.couture(m, 5, 6).astype(np.float32), LAITON, 0.7)
    rgb = dc.poser(rgb, (bords(m) | bords(plaque) | bords(orange)).astype(np.float32), TRAIT, 0.8)
    return dc.vers_image(rgb, m.astype(np.float32))


def jambieres(a):
    """_18 : jambières côtelées, dégradé parchemin → sauge."""
    hh, w = a.shape[:2]
    m = masque(a)
    ys = np.nonzero(m.any(1))[0]
    y, x = np.mgrid[0:hh, 0:w].astype(np.float32)
    t = np.clip((y - ys.min()) / max(np.ptp(ys), 1), 0, 1)[:, :, None]
    rgb = hx(PARCHEMIN)[None, None, :] * (1 - t) + hx(SAUGE)[None, None, :] * t
    rgb = rgb * (0.92 + 0.08 * (np.sin(x / 2.6) > 0))[:, :, None] * dc.grain(hh, w, 0.03)[:, :, None]
    bord_haut = (y - ys.min()) < 22
    rgb = np.where(bord_haut[:, :, None], rgb * (0.9 + 0.1 * (np.sin(y / 2.0) > 0))[:, :, None], rgb)
    rgb = dc.poser(rgb, bords(m).astype(np.float32), (120, 130, 104), 0.7)
    return dc.vers_image(rgb, m.astype(np.float32))


def sandales(a):
    """_19 : semelles de bois (veinage maison), brides de cuir sombre."""
    hh, w = a.shape[:2]
    m = masque(a)
    r, g, b, L, s = mesures(a, m)
    bois = lisser_zone((r - b > 0.06) & (s > 0.07) & (L > 0.25) & m, 2)
    y, x = np.mgrid[0:hh, 0:w].astype(np.float32)
    onde = np.sin(x / 9.0 + 2.2 * np.sin(y / 37.0) + 0.6 * np.sin(y / 11.0))
    veine = 0.88 + 0.12 * (np.abs(onde) > 0.85) * -1 + 0.06 * onde
    rgb = ar.cuir_repousse(hh, w, CUIR_SOMBRE, 0.05)
    rgb = np.where(bois[:, :, None], hx(BOIS)[None, None, :] * veine[:, :, None] * dc.grain(hh, w, 0.04)[:, :, None], rgb)
    rgb = dc.poser(rgb, (bords(m) | bords(bois)).astype(np.float32), TRAIT, 0.8)
    return dc.vers_image(rgb, m.astype(np.float32))


PIECES = {
    'balade-tops.vrm': {'_13': blouse},
    'balade-bottoms.vrm': {'_15': jupe},
    'balade-onepiece.vrm': {'_17': sangles_cuisse, '_14': rv.bijoux},
    'balade-tops-2.vrm': {'_16': pochette},
    'balade-shoes.vrm': {'_18': jambieres},
    'balade-shoes-2.vrm': {'_19': sandales},
}

if __name__ == '__main__':
    dossier = Path(sys.argv[1])
    sortie = Path(sys.argv[2]) if len(sys.argv) > 2 else None
    for fichier, dessins in PIECES.items():
        chemin = dossier / fichier
        j, B = rp.lire(str(chemin))
        vues = [B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in j['bufferViews']]
        for img in j['images']:
            dessin = dessins.get(img.get('name'))
            if not dessin:
                continue
            neuf = dessin(ouvrir(Image.open(io.BytesIO(vues[img['bufferView']]))))
            if sortie:
                neuf.save(sortie / f"{chemin.stem}-{img['name']}.png")
            t = io.BytesIO()
            neuf.quantize(256, method=Image.Quantize.FASTOCTREE).save(t, 'PNG', optimize=True)
            vues[img['bufferView']] = t.getvalue()
            img['mimeType'] = 'image/png'
        rp.ecrire(str(chemin), j, vues)
        print(fichier, 'redessiné')
