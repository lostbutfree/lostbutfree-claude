#!/usr/bin/env python3
"""Tenue 10 « robe du réveillon » : redessinée à 100 %, fidèle à l'esprit
choisi par Tito (bordeaux, noir, perles, roses) :
- robe bordeaux : corsage capitonné (losanges piqués, perle à chaque
  croisement), ceinture noire à boucle dorée, jupe drapée en velours aux
  plis maison semée de perles, jupon de satin noir ;
- dentelle maison (feuilles de chêne et petites roses sur tulle sombre),
  volants noirs plissés ;
- nœuds de satin lie-de-vin, roses dessinées, perles en sphères ;
- collier de perles, diadème de fleurs blanches sur chaîne dorée ;
- escarpins vernis noirs, rubans de satin noir.
De l'original on ne garde que la forme visible et la place des choses
(où est la ceinture, où sont les roses, les perles, les nœuds).
Textures ramenées à 1024 px max, palette 256 couleurs.

Usage : python3 dessiner-reveillon.py dossier [dossier_apercus]
"""
import io, sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from importlib.machinery import SourceFileLoader
from pathlib import Path

ICI = Path(__file__).parent
rp = SourceFileLoader('rp', str(ICI / 'recolorer-piece.py')).load_module()
dc = SourceFileLoader('dc', str(ICI / 'dessiner-robe-capuche.py')).load_module()
ar = SourceFileLoader('ar', str(ICI / 'dessiner-archere.py')).load_module()

TAILLE = 1024
rng = np.random.default_rng(31)
BORDEAUX = (150, 24, 46)
LIE = (96, 18, 32)
NOIR = (20, 18, 20)
PERLE = (240, 236, 226)
ROSE = (206, 96, 112)
OR = (196, 156, 72)
S = 3   # sur-échantillonnage des calques dessinés

ouvrir = ar.ouvrir
flou, bords, interieur, composants, lisser_zone = ar.flou, ar.bords, ar.interieur, ar.composants, ar.lisser_zone


def h(c):
    return np.array(c, np.float32) / 255


def calque(w, hh):
    return Image.new('RGBA', (w * S, hh * S), (0, 0, 0, 0))


def poser(rgb, cal, m=None):
    return ar.poser_calque(rgb, cal, m)


def perle(d, x, y, r):
    x, y, r = x * S, y * S, r * S
    d.ellipse([x - r, y - r, x + r, y + r], fill=(150, 140, 130, 255))
    d.ellipse([x - r * 0.9, y - r * 0.95, x + r * 0.85, y + r * 0.8], fill=PERLE + (255,))
    d.ellipse([x - r * 0.55, y - r * 0.6, x - r * 0.05, y - r * 0.1], fill=(255, 255, 255, 255))


def rose(d, x, y, r, c=ROSE):
    """Rose vue de dessus : pétales en arcs concentriques qui s'enroulent."""
    x, y, r = x * S, y * S, r * S
    sombre = tuple(int(v * 0.62) for v in c)
    d.ellipse([x - r, y - r, x + r, y + r], fill=sombre + (255,))
    for k in range(6):
        rr = r * (1 - k * 0.15)
        a0 = k * 67
        d.pieslice([x - rr, y - rr, x + rr, y + rr], a0, a0 + 250, fill=c + (255,) if k % 2 == 0 else tuple(int(v * 0.85) for v in c) + (255,))
        d.arc([x - rr, y - rr, x + rr, y + rr], a0, a0 + 250, fill=sombre + (255,), width=max(1, int(r / 7)))
    d.ellipse([x - r * 0.15, y - r * 0.15, x + r * 0.15, y + r * 0.15], fill=sombre + (255,))


def fleur(d, x, y, r):
    for k in range(5):
        a = k * 2 * math.pi / 5
        px, py = x + math.cos(a) * r * 0.55, y + math.sin(a) * r * 0.55
        d.ellipse([(px - r * 0.5) * S, (py - r * 0.5) * S, (px + r * 0.5) * S, (py + r * 0.5) * S], fill=(248, 246, 240, 255), outline=(170, 160, 150, 255))
    d.ellipse([(x - r * 0.3) * S, (y - r * 0.3) * S, (x + r * 0.3) * S, (y + r * 0.3) * S], fill=OR + (255,))


def plis(hh, w, base, periode=38, force=0.22, ondule=40):
    """Plis verticaux maison : ombre sinusoïdale qui ondule doucement."""
    y, x = np.mgrid[0:hh, 0:w].astype(np.float32)
    phase = 0.8 * np.sin(y / ondule) + 0.5 * np.sin(x / 97.0)
    o = 1 - force * 0.5 + force * 0.3 * np.sin(2 * math.pi * x / periode + phase) \
        + force * 0.2 * np.sin(2 * math.pi * x / (periode * 0.43) + 1.7 * phase + 1.3)
    o *= dc.grain(hh, w, 0.03)
    return np.clip(h(base)[None, None, :] * o[:, :, None], 0, 1)


def satin(m, base, hh, w):
    """Satin : ombré selon la distance au bord + reflet doux."""
    d = dc.distance_bord(m.astype(np.float32), 14)
    o = 0.65 + 0.35 * np.clip(d / 14, 0, 1)
    y, x = np.mgrid[0:hh, 0:w].astype(np.float32)
    reflet = 0.18 * np.clip(np.sin((x + y) / 23.0), 0, 1) ** 4
    return np.clip(h(base)[None, None, :] * o[:, :, None] + reflet[:, :, None], 0, 1)


def centres(zone, mini=3):
    lab, t = composants(zone)
    out = []
    for k, n in enumerate(t, 1):
        if n < mini:
            continue
        ys, xs = np.nonzero(lab == k)
        out.append((xs.mean(), ys.mean(), max(np.ptp(xs), np.ptp(ys)) / 2 + 0.5, n))
    return out


def grappe(d, zone, mini=2, fleurs=False):
    """Perles (ou fleurs) dessinées sur chaque amas blanc ; un rang de perles
    qui se touchent est redécoupé en perles régulières."""
    lab, t = composants(zone)
    for k, n in enumerate(t, 1):
        if n < mini:
            continue
        ys, xs = np.nonzero(lab == k)
        r = max(np.ptp(xs), np.ptp(ys)) / 2 + 0.5
        epais = max(1.6, min(4.0, n / max(2 * r, 1) / 2))
        if fleurs and r > 7 and n > 0.5 * r * r:
            fleur(d, xs.mean(), ys.mean(), r * 0.9)
        elif r <= epais * 1.6:
            perle(d, xs.mean(), ys.mean(), max(r, 1.6))
        else:
            pris = []
            for i in rng.permutation(len(xs)):
                x, y = xs[i], ys[i]
                if all((x - px) ** 2 + (y - py) ** 2 >= (2 * epais) ** 2 for px, py in pris):
                    pris.append((x, y))
            for x, y in pris:
                perle(d, x, y, epais)


def classes(a, m):
    r, g, b = a[:, :, 0], a[:, :, 1], a[:, :, 2]
    L = a[:, :, :3].mean(axis=2)
    s = a[:, :, :3].max(2) - a[:, :, :3].min(2)
    blanc = (L > 0.68) & (s < 0.16) & m
    dore = (r - b > 0.2) & (g - b > 0.1) & (g > 0.45) & m & ~blanc
    rose_ = (r - g > 0.2) & (L > 0.36) & m & ~dore & ~blanc
    lie = (r - g > 0.08) & (L <= 0.36) & m
    noir = m & ~blanc & ~dore & ~rose_ & ~lie
    return blanc, dore, rose_, lie, noir


# ---------------------------------------------------------------- pièces

def robe(a):
    """_13 : corsage capitonné + ceinture + jupe drapée bordeaux."""
    hh, w = a.shape[:2]
    m = dc.contour_lisse((a[:, :, 3] > 0.5).astype(np.float32), 1.2) > 0.5
    L = a[:, :, :3].mean(axis=2)
    ys = np.nonzero(m.any(1))[0]
    # ceinture : rangées très sombres dans la largeur du corsage
    noir_ligne = ((L < 0.15) & m).sum(1) / np.maximum(m.sum(1), 1)
    larg = m.sum(1)
    jupe_y = next(y for y in ys if larg[y] > w * 0.8)
    rang = [y for y in ys if y < jupe_y and larg[y] > w * 0.4 and noir_ligne[y] > 0.55]
    ceint_h, ceint_b = (min(rang), max(rang)) if rang else (ys.min() + 100, ys.min() + 125)
    corsage_x = np.nonzero(m[(ys.min() + ceint_h) // 2 + 20])[0]
    cx0, cx1 = corsage_x.min(), corsage_x.max()
    y, x = np.mgrid[0:hh, 0:w].astype(np.float32)
    rgb = plis(hh, w, BORDEAUX, 92, 0.24, 90)
    # le bas de la jupe un peu plus sombre (profondeur du drapé)
    rgb *= (1 - 0.18 * np.clip((y - jupe_y) / max(hh - jupe_y, 1), 0, 1) * (y > jupe_y))[:, :, None]
    cal = calque(w, hh)
    d = ImageDraw.Draw(cal)
    # corsage : velours + capitonnage dans le panneau central
    zc = m & (y < ceint_h)
    vel = dc.remplir(np.ones((hh, w), np.float32), BORDEAUX, 0.05) * 0.95
    rgb = np.where(zc[:, :, None], vel, rgb)
    milieu = (cx0 + cx1) / 2
    demi = (cx1 - cx0) * 0.26
    pas = 22.0
    u = (x - milieu) / pas + (y - ceint_h) / pas
    v = (x - milieu) / pas - (y - ceint_h) / pas
    du = np.abs(u - np.round(u)); dv = np.abs(v - np.round(v))
    panneau = zc & (np.abs(x - milieu) < demi)
    bombe = (1 - 0.25 * (np.minimum(du, dv) < 0.5) * (0.5 - np.minimum(du, dv)) ** 0) * 1.0
    creux = (np.minimum(du, dv) * pas < 1.3)
    coussin = 0.86 + 0.14 * np.sin(np.pi * np.clip(du * 2, 0, 1)) * np.sin(np.pi * np.clip(dv * 2, 0, 1))
    rgb = np.where(panneau[:, :, None], rgb * coussin[:, :, None], rgb)
    rgb = dc.poser(rgb, (panneau & creux).astype(np.float32), LIE, 0.9)
    for i in range(-12, 13):
        for j in range(-12, 13):
            px = milieu + (i + j) * pas / 2
            py = ceint_h + (i - j) * pas / 2
            if abs(px - milieu) < demi - 4 and ys.min() + 34 < py < ceint_h - 6 and (i + j) % 4 == 0:
                if 0 <= int(py) < hh and 0 <= int(px) < w and panneau[int(py), int(px)]:
                    perle(d, px, py, 2.0)
    # coutures des panneaux du corsage
    for bx in (milieu - demi, milieu + demi):
        rgb = dc.poser(rgb, (zc & (np.abs(x - bx) < 1.2)).astype(np.float32), LIE, 0.9)
    # haut du corsage (col montant étroit) : volant noir + rang de perles + rose
    col = m & (y < ys.min() + 32)
    rgb = np.where(col[:, :, None], plis(hh, w, NOIR, 7, 0.5, 9), rgb)
    for px in np.arange(cx0 + 8, cx1 - 8, 9.0):
        py = ys.min() + 34
        if 0 <= int(py) < hh and m[int(py), int(px)]:
            perle(d, px, py, 2.8)
    cols_top = np.nonzero(m[ys.min() + 2])[0]
    if len(cols_top):
        rose(d, cols_top.mean(), ys.min() + 14, 13)
    # ceinture noire, boucle dorée au milieu
    zb = m & (y >= ceint_h) & (y <= ceint_b)
    rgb = np.where(zb[:, :, None], satin(zb, NOIR, hh, w), rgb)
    bh = (ceint_b - ceint_h) * 0.8
    for k, c in ((0, OR), (3.2, (20, 18, 20))):
        d.rectangle([(milieu - bh * 0.45 + k) * S, ((ceint_h + ceint_b) / 2 - bh / 2 + k) * S,
                     (milieu + bh * 0.45 - k) * S, ((ceint_h + ceint_b) / 2 + bh / 2 - k) * S], fill=c + (255,))
    d.rectangle([(milieu - 1.2) * S, ((ceint_h + ceint_b) / 2 - bh / 2) * S, (milieu + 1.2) * S, ((ceint_h + ceint_b) / 2 + bh / 2) * S], fill=OR + (255,))
    # jupe : perles semées, plus nombreuses vers l'ourlet
    zj = m & (y > ceint_b)
    jys, jxs = np.nonzero(zj)
    for _ in range(110):
        k = rng.integers(len(jxs))
        if rng.random() < (jys[k] - ceint_b) / (hh - ceint_b) + 0.2:
            perle(d, jxs[k], jys[k], 2.6)
    # bords : trait lie-de-vin + ourlet piqué
    rgb = dc.poser(rgb, bords(m).astype(np.float32), LIE, 0.9)
    dd = dc.distance_bord(zj.astype(np.float32), 8)
    rgb = dc.poser(rgb, ((dd > 4) & (dd <= 5) & (((x + y) // 4) % 2 == 0)).astype(np.float32), (120, 20, 38), 0.8)
    rgb = poser(rgb, cal, m.astype(np.float32))
    return dc.vers_image(rgb, m.astype(np.float32))


def jupon(a):
    """_16 : jupon de satin noir plissé."""
    hh, w = a.shape[:2]
    m = dc.contour_lisse((a[:, :, 3] > 0.5).astype(np.float32), 1.2) > 0.5
    rgb = plis(hh, w, (34, 30, 34), 30, 0.45, 50)
    rgb = dc.poser(rgb, bords(m).astype(np.float32), (8, 8, 8), 0.9)
    return dc.vers_image(rgb, m.astype(np.float32))


def noeuds(a):
    """_17, _18 : nœuds de satin, roses, perles, rubans noirs."""
    hh, w = a.shape[:2]
    m = dc.contour_lisse((a[:, :, 3] > 0.5).astype(np.float32), 0.8) > 0.5
    blanc, dore, rose_, lie, noir = classes(a, m)
    lie = lisser_zone(lie | rose_ & False, 1.5) & m
    rgb = satin(m, NOIR, hh, w)
    rgb = np.where(lie[:, :, None], satin(lie, LIE, hh, w) * 1.25, rgb)
    rgb = np.where(dore[:, :, None], h(OR)[None, None, :], rgb)
    rgb = dc.poser(rgb, (bords(lie) | bords(m)).astype(np.float32), (14, 6, 8), 0.8)
    cal = calque(w, hh)
    d = ImageDraw.Draw(cal)
    for cx, cy, r, n in centres(lisser_zone(rose_, 2), 40):
        rose(d, cx, cy, max(r * 0.9, 5))
    grappe(d, blanc)
    rgb = poser(rgb, cal, m.astype(np.float32))
    return dc.vers_image(rgb, m.astype(np.float32))


def dentelle(a):
    """_15 : dentelle maison (feuilles de chêne et petites roses noires sur
    tulle lie-de-vin sombre), volants noirs plissés."""
    hh, w = a.shape[:2]
    m = dc.contour_lisse((a[:, :, 3] > 0.5).astype(np.float32), 1) > 0.5
    L = a[:, :, :3].mean(axis=2)
    tulle = lisser_zone((flou(np.where(m, L, 0), 6) > 0.2) & m, 4) & m
    y, x = np.mgrid[0:hh, 0:w].astype(np.float32)
    rgb = plis(hh, w, NOIR, 6, 0.6, 7)
    fond = np.ones((hh, w, 3), np.float32) * h((72, 40, 46))
    maille = ((np.abs(((x + y * 0.58) % 6) - 3) < 0.6) | (np.abs(((x - y * 0.58) % 6) - 3) < 0.6))
    fond = np.where(maille[:, :, None], h((30, 20, 22)), fond)
    rgb = np.where(tulle[:, :, None], fond, rgb)
    cal = calque(w, hh)
    d = ImageDraw.Draw(cal)
    tys, txs = np.nonzero(tulle)
    if len(txs):
        for gy in np.arange(tys.min(), tys.max(), 26):
            for gx in np.arange(txs.min() + (13 if (gy // 26) % 2 else 0), txs.max(), 26):
                if rng.random() < 0.5:
                    rose(d, gx, gy, 6.5, (26, 20, 22))
                else:
                    ar.feuille_chene(cal, gx * S, gy * S, 18 * S, rng.uniform(0, 6.28), (22, 16, 18, 255), (60, 40, 44, 255))
    rgb = poser(rgb, cal, tulle.astype(np.float32))
    # bord festonné de la dentelle
    db = dc.distance_bord(tulle.astype(np.float32), 4)
    rgb = dc.poser(rgb, ((db > 0) & (db <= 3)).astype(np.float32), (12, 10, 12), 1)
    rgb = dc.poser(rgb, bords(m).astype(np.float32), (6, 6, 6), 0.8)
    return dc.vers_image(rgb, m.astype(np.float32))


def bijoux(a):
    """_20, _21 : perles en sphères, fleurs blanches, chaîne dorée."""
    hh, w = a.shape[:2]
    m = dc.contour_lisse((a[:, :, 3] > 0.3).astype(np.float32), 0.6) > 0.5
    blanc, dore, rose_, lie, noir = classes(a, m)
    rgb = np.ones((hh, w, 3), np.float32) * h(OR)
    rgb *= (0.8 + 0.25 * np.clip(np.sin((np.mgrid[0:hh, 0:w][1]) / 1.5), 0, 1))[:, :, None]
    cal = calque(w, hh)
    d = ImageDraw.Draw(cal)
    grappe(d, blanc, fleurs=True)
    for cx, cy, r, n in centres(lisser_zone(rose_, 1), 20):
        rose(d, cx, cy, max(r, 3))
    rgb = poser(rgb, cal)
    c = np.array(cal.resize((w, hh), Image.LANCZOS))[:, :, 3] > 40
    return dc.vers_image(rgb, (m | c).astype(np.float32))


def vernis(a):
    """_14 : escarpins et lanières en cuir verni noir."""
    hh, w = a.shape[:2]
    m = dc.contour_lisse((a[:, :, 3] > 0.5).astype(np.float32), 1) > 0.5
    rgb = satin(m, (30, 28, 32), hh, w)
    rgb = dc.poser(rgb, bords(m).astype(np.float32), (6, 6, 6), 0.9)
    return dc.vers_image(rgb, m.astype(np.float32))


def rubans(a):
    hh, w = a.shape[:2]
    m = dc.contour_lisse((a[:, :, 3] > 0.5).astype(np.float32), 0.8) > 0.5
    rgb = satin(m, (34, 30, 34), hh, w)
    rgb = dc.poser(rgb, bords(m).astype(np.float32), (6, 6, 6), 0.9)
    return dc.vers_image(rgb, m.astype(np.float32))


PIECES = {
    'reveillon-tops.vrm': {'_13': robe, '_16': jupon, '_18': noeuds},
    'reveillon-tops-2.vrm': {'_17': noeuds},
    'reveillon-onepiece.vrm': {'_15': dentelle, '_20': bijoux, '_21': bijoux},
    'reveillon-shoes.vrm': {'_14': vernis, '_19': rubans},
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
