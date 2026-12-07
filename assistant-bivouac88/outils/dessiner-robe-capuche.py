#!/usr/bin/env python3
"""Redessine entièrement les textures de la tenue « robe à capuche », pour
qu'elle soit 100 % à nous (plus aucun dessin d'un créateur Booth).

Ce qui est gardé de l'ancien fichier : seulement l'endroit où le tissu est
visible (contour, lissé : les festons et découpes d'origine disparaissent)
et la place de la taille (pour poser notre ceinture). Tout le reste est
dessiné ici : couleurs, grain du tissu, passepoils, frise de lianes, ceinture,
haut des bottes. Les formes 3D des vêtements sont celles de VRoid Studio.

Usage : python3 dessiner-robe-capuche.py dossier_garde_robe
(réécrit robe-capuche-*.vrm dans ce dossier)
"""
import io, sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from importlib.machinery import SourceFileLoader
from pathlib import Path

rp = SourceFileLoader('rp', str(Path(__file__).with_name('recolorer-piece.py'))).load_module()

# Palette du site
MOUSSE = (74, 140, 92)
MOUSSE_SOMBRE = (38, 74, 40)
ECORCE = (68, 57, 46)
ECORCE_SOMBRE = (44, 36, 28)
PARCHEMIN = (226, 214, 186)
ORANGE = (229, 142, 38)
OR_DOUX = (196, 156, 72)
CAPE = (92, 68, 51)  # brun chaud de la cape

rng = np.random.default_rng(88)


def hexa(c):
    return np.array(c, dtype=np.float32) / 255


def grain(h, w, force=0.05):
    """Grain de tissu : bruit doux + fine trame croisée."""
    bruit = rng.normal(0, 1, (h // 4 + 1, w // 4 + 1)).astype(np.float32)
    bruit = np.array(Image.fromarray(bruit).resize((w, h), Image.BICUBIC))
    y, x = np.mgrid[0:h, 0:w]
    trame = (np.sin(x * 1.3) * np.sin(y * 1.3)) * 0.25
    return 1 + (bruit * 0.6 + trame) * force


def contour_lisse(alpha, rayon):
    """Garde la zone visible mais lisse son bord (plus de festons)."""
    m = Image.fromarray(((alpha > 0.5) * 255).astype(np.uint8))
    m = m.filter(ImageFilter.GaussianBlur(rayon))
    return (np.array(m) > 127).astype(np.float32)


def distance_bord(masque, maxd=40):
    """Distance (en pixels, approximative) au bord de la zone visible."""
    d = np.zeros_like(masque)
    cur = masque.copy()
    for i in range(maxd):
        img = Image.fromarray((cur * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3))
        cur = np.array(img) / 255.0
        d += cur
    return d


def remplir(masque, couleur, force=0.05):
    h, w = masque.shape
    rgb = hexa(couleur)[None, None, :] * grain(h, w, force)[:, :, None]
    return np.clip(rgb, 0, 1)


def poser(rgb, masque_zone, couleur, opacite=1.0):
    c = hexa(couleur)[None, None, :]
    a = masque_zone[:, :, None] * opacite
    return rgb * (1 - a) + c * a


def feuille(draw, cx, cy, angle, longueur, largeur, couleur, nervure=None):
    pts = []
    for t in np.linspace(0, 1, 14):
        r = math.sin(t * math.pi) * largeur
        pts.append((t * longueur, r))
    for t in np.linspace(1, 0, 14):
        r = -math.sin(t * math.pi) * largeur
        pts.append((t * longueur, r))
    ca, sa = math.cos(angle), math.sin(angle)
    poly = [(cx + x * ca - y * sa, cy + x * sa + y * ca) for x, y in pts]
    draw.polygon(poly, fill=couleur)
    if nervure:
        draw.line([(cx, cy), (cx + longueur * 0.85 * ca, cy + longueur * 0.85 * sa)], fill=nervure, width=1)


def frise_lianes(w, h, ligne_y, couleur_tige, couleur_feuille, pas=46, amplitude=7, epaisseur=3, taille=13, echelle=4):
    """Liane ondulante avec feuilles alternées, le long d'une courbe y(x)."""
    W, H = w * echelle, h * echelle
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    pts = []
    for X in range(0, W, 2):
        x = X / echelle
        y = ligne_y(x) + amplitude * math.sin(x / pas * 2 * math.pi)
        pts.append((X, y * echelle))
    d.line(pts, fill=couleur_tige, width=epaisseur * echelle, joint='curve')
    n = 0
    x = pas * 0.25
    while x < w:
        y = ligne_y(x) + amplitude * math.sin(x / pas * 2 * math.pi)
        pente = amplitude * 2 * math.pi / pas * math.cos(x / pas * 2 * math.pi)
        base = math.atan2(pente, 1)
        cote = -1 if n % 2 == 0 else 1
        feuille(d, x * echelle, y * echelle, base + cote * 0.9, taille * echelle, taille * 0.38 * echelle,
                couleur_feuille, nervure=couleur_tige)
        # petite baie entre deux feuilles
        if n % 3 == 1:
            r = 2.2 * echelle
            by = (y - cote * 7) * echelle
            d.ellipse([x * echelle - r, by - r, x * echelle + r, by + r], fill=ORANGE + (255,))
        x += pas / 2
        n += 1
    img = img.resize((w, h), Image.LANCZOS)
    a = np.array(img).astype(np.float32) / 255
    return a[:, :, :3], a[:, :, 3]


def composer(rgb, calque):
    couleur, alpha = calque
    return rgb * (1 - alpha[:, :, None]) + couleur * alpha[:, :, None]


def vers_image(rgb, masque):
    out = np.dstack([np.clip(rgb, 0, 1), masque]) * 255
    return Image.fromarray(out.astype(np.uint8), 'RGBA')


def plages(drapeaux):
    """Suites de colonnes consécutives où drapeaux est vrai : [(début, fin)]."""
    res, debut = [], None
    for i, v in enumerate(list(drapeaux) + [False]):
        if v and debut is None:
            debut = i
        elif not v and debut is not None:
            res.append((debut, i)); debut = None
    return res


def bas_par_colonne(masque):
    h, w = masque.shape
    ys = np.full(w, -1.0)
    for x in range(w):
        col = np.nonzero(masque[:, x] > 0.5)[0]
        if len(col):
            ys[x] = col.max()
    ok = ys >= 0
    if ok.any():
        ys[~ok] = np.interp(np.nonzero(~ok)[0], np.nonzero(ok)[0], ys[ok])
    return ys


# --- Les pièces ---

def cape(img):
    a = np.array(img.convert('RGBA')).astype(np.float32) / 255
    m = contour_lisse(a[:, :, 3], 2.5)
    rgb = remplir(m, CAPE, 0.07)
    d = distance_bord(m, 22)
    # passepoil clair tout autour, puis une couture en pointillés
    rgb = poser(rgb, ((d > 0) & (d <= 5)).astype(np.float32), PARCHEMIN, 0.9)
    h, w = m.shape
    y, x = np.mgrid[0:h, 0:w]
    pointilles = ((d > 11) & (d <= 13) & (((x + y) // 7) % 2 == 0)).astype(np.float32)
    rgb = poser(rgb, pointilles, OR_DOUX, 0.8)
    return vers_image(rgb, m)


def jupe(img):
    a = np.array(img.convert('RGBA')).astype(np.float32) / 255
    m = contour_lisse(a[:, :, 3], 2)
    h, w = m.shape
    rgb = remplir(m, MOUSSE_SOMBRE, 0.06)
    bas = bas_par_colonne(m)
    # large bande d'écorce en bas de jupe, bordée de parchemin, avec la frise de lianes
    y = np.mgrid[0:h, 0:w][0]
    haut_bande, bas_bande = bas[None, :] - 86, bas[None, :] - 10
    rgb = poser(rgb, ((y > haut_bande) & (y <= bas_bande)).astype(np.float32), CAPE, 1)
    rgb = poser(rgb, ((y > haut_bande - 7) & (y <= haut_bande)).astype(np.float32), PARCHEMIN, 0.95)
    rgb = poser(rgb, ((y > bas_bande) & (y <= bas_bande + 6)).astype(np.float32), PARCHEMIN, 0.95)
    rgb = composer(rgb, frise_lianes(w, h, lambda x: bas[min(int(x), w - 1)] - 48,
                                     OR_DOUX + (255,), (150, 204, 120, 255),
                                     pas=74, amplitude=10, epaisseur=4, taille=22))
    return vers_image(rgb, m)


def corsage(img):
    a = np.array(img.convert('RGBA')).astype(np.float32) / 255
    m = contour_lisse(a[:, :, 3], 4)
    h, w = m.shape
    # haut du corsage : on remplace les festons par une courbe douce
    for x0, x1 in plages(m.any(axis=0)):
        haut = np.array([np.nonzero(m[:, x] > 0.5)[0].min() for x in range(x0, x1)], np.float32)
        doux = np.convolve(np.pad(haut, 60, mode='edge'), np.ones(121) / 121, mode='valid') + 6
        for i, x in enumerate(range(x0, x1)):
            m[: int(doux[i]), x] = 0
    rgb = remplir(m, MOUSSE_SOMBRE, 0.06)
    # place de la taille : la ligne sombre de l'ancienne ceinture
    lum = a[:, :, :3].mean(axis=2)
    sombre = (lum < 0.12) & (a[:, :, 3] > 0.5)
    xs = np.nonzero(sombre.any(axis=0))[0]
    if len(xs):
        # centre de l'ancienne ceinture, colonne par colonne, puis une courbe douce
        # (parabole) : on ne garde que les colonnes où la ligne sombre est fine
        cols, centres = [], []
        for x in xs:
            r = np.nonzero(sombre[:, x])[0]
            if len(r) < 20:
                cols.append(x); centres.append(np.median(r))
        coef = np.polyfit(cols, centres, 2)
        cy = np.polyval(coef, np.arange(w))
        y = np.mgrid[0:h, 0:w][0]
        ceinture = (np.abs(y - cy[None, :]) <= 7) & (m > 0.5)
        rgb = poser(rgb, ceinture.astype(np.float32), ECORCE, 1)
        bord = (np.abs(np.abs(y - cy[None, :]) - 7) < 1.2) & (m > 0.5)
        rgb = poser(rgb, bord.astype(np.float32), ECORCE_SOMBRE, 1)
        # boucle orange ronde, au milieu de la ceinture
        cx = int((xs.min() + xs.max()) / 2)
        boucle = Image.new('L', (w, h), 0)
        db = ImageDraw.Draw(boucle)
        r, yc = 10, cy[cx]
        db.ellipse([cx - r, yc - r, cx + r, yc + r], outline=255, width=4)
        rgb = poser(rgb, np.array(boucle) / 255.0, ORANGE, 1)
    d = distance_bord(m, 8)
    rgb = poser(rgb, ((d > 0) & (d <= 3)).astype(np.float32), OR_DOUX, 0.8)
    return vers_image(rgb, m)


def vide(img):
    """Petits bijoux de l'ancienne tenue : retirés."""
    return Image.new('RGBA', img.size, (0, 0, 0, 0))


def bottes(img):
    a = np.array(img.convert('RGBA')).astype(np.float32) / 255
    h, w = a.shape[:2]
    lum = a[:, :, :3].mean(axis=2)
    semelle = contour_lisse((lum > 0.45).astype(np.float32), 3)
    semelle[: int(h * 0.12)] = 0  # le haut clair d'origine = revers, redessiné plus bas
    m = np.ones((h, w), np.float32)
    rgb = remplir(m, ECORCE_SOMBRE, 0.08)
    rgb = poser(rgb, semelle, (120, 100, 78), 1)
    # revers en haut de la botte : cuir plus clair, liseré et petites feuilles
    haut = int(h * 0.15)
    y = np.mgrid[0:h, 0:w][0]
    rgb = poser(rgb, (y < haut).astype(np.float32), CAPE, 1)
    rgb = poser(rgb, ((y >= haut) & (y < haut + 3)).astype(np.float32), OR_DOUX, 1)
    rgb = composer(rgb, frise_lianes(w, h, lambda x: haut * 0.5, OR_DOUX + (255,), (150, 204, 120, 255),
                                     pas=56, amplitude=6, epaisseur=3, taille=17))
    return vers_image(rgb, m)


PIECES = {
    'robe-capuche-tops.vrm': {'_13': cape},
    'robe-capuche-tops-2.vrm': {'_15': jupe},
    'robe-capuche-onepiece.vrm': {'_14': corsage, '_17': vide, '_18': vide},
    'robe-capuche-shoes.vrm': {'_16': bottes},
}


def main():
    dossier = Path(sys.argv[1])
    for fichier, dessins in PIECES.items():
        chemin = dossier / fichier
        j, B = rp.lire(str(chemin))
        vues = [B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in j['bufferViews']]
        for img in j['images']:
            if img.get('name') not in dessins:
                continue
            vieux = Image.open(io.BytesIO(vues[img['bufferView']]))
            neuf = dessins[img['name']](vieux)
            t = io.BytesIO()
            neuf.save(t, 'PNG', optimize=True)
            vues[img['bufferView']] = t.getvalue()
            img['mimeType'] = 'image/png'
            if len(sys.argv) > 2:
                neuf.save(Path(sys.argv[2]) / f"{chemin.stem}-{img['name']}.png")
        rp.ecrire(str(chemin), j, vues)
        print(fichier, 'redessiné')


if __name__ == '__main__':
    main()
