#!/usr/bin/env python3
"""Redessine entièrement la tenue « aventurière », pour qu'elle soit 100 %
à nous, en gardant l'esprit voulu par Tito : dégradé du clair au sombre,
jean déchiré, veste matelassée avec poches, bottes lacées.

Gardé des anciens fichiers : seulement où le tissu est visible (contour
lissé) et l'emplacement des poches (zones de la veste où VRoid les pose).
Tout le dessin est fait ici. Le bandana n'est plus dans la tenue.

Usage : python3 dessiner-aventuriere.py dossier_garde_robe [dossier_apercus]
"""
import io, sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from importlib.machinery import SourceFileLoader
from pathlib import Path

ICI = Path(__file__).parent
rp = SourceFileLoader('rp', str(ICI / 'recolorer-piece.py')).load_module()
dc = SourceFileLoader('dc', str(ICI / 'dessiner-robe-capuche.py')).load_module()

rng = np.random.default_rng(1404)

JEAN_HAUT, JEAN_BAS = (104, 128, 98), (26, 34, 28)
VESTE_HAUT, VESTE_BAS = (100, 128, 102), (38, 52, 42)
HAUT_COURT, HAUT_COURT_BAS = (106, 102, 76), (56, 53, 36)
POCHE = (124, 134, 122)
CUIR = (92, 64, 44)
CUIR_SOMBRE = (52, 36, 26)
BOTTE, BOTTE_BAS = (96, 90, 66), (70, 64, 48)
SEMELLE = (52, 44, 40)
FIL = (196, 156, 72)


def f(c):
    return np.array(c, np.float32) / 255


def degrade_vertical(masque, haut, bas, y0=None, y1=None):
    h, w = masque.shape
    ys = np.nonzero(masque.any(axis=1))[0]
    y0 = ys.min() if y0 is None else y0
    y1 = ys.max() if y1 is None else y1
    t = np.clip((np.arange(h) - y0) / max(1, y1 - y0), 0, 1)[:, None, None]
    return f(haut)[None, None, :] * (1 - t) + f(bas)[None, None, :] * t


def mouchetures(h, w, densite, couleur, force, bas_plus=True):
    """Petites taches claires de denim, plus nombreuses vers le bas."""
    p = rng.random((h, w))
    seuil = densite * (np.linspace(0.3, 1.6, h)[:, None] if bas_plus else 1)
    return (p < seuil).astype(np.float32) * force, couleur


def points_couture(masque_ligne, pas):
    h, w = masque_ligne.shape
    y, x = np.mgrid[0:h, 0:w]
    return masque_ligne & (((x + y) // pas) % 2 == 0)


def composantes(masque, mini=20):
    """Boîtes englobantes des morceaux séparés d'un masque (remplissage par vagues)."""
    m = masque.copy()
    h, w = m.shape
    boites = []
    while m.any():
        ys, xs = np.nonzero(m)
        graine = np.zeros_like(m)
        graine[ys[0], xs[0]] = True
        zone = graine
        while True:
            img = Image.fromarray((zone * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))
            nouvelle = (np.array(img) > 0) & m
            if (nouvelle == zone).all():
                break
            zone = nouvelle
        m &= ~zone
        zy, zx = np.nonzero(zone)
        if len(zy) >= mini:
            boites.append((zx.min(), zy.min(), zx.max(), zy.max(), zone))
    return boites


def charger(img):
    a = np.array(img.convert('RGBA')).astype(np.float32) / 255
    return a, a[:, :, 3] > 0.5


# --- Jean déchiré ---

def dechirure(d, cx, cy, longueur, hauteur, S):
    """Une déchirure : trou en amande, fils blancs en travers, bord effiloché."""
    pts = []
    for t in np.linspace(0, 2 * math.pi, 60):
        r = 1 + 0.12 * math.sin(t * 7 + cx)
        pts.append(((cx + math.cos(t) * longueur / 2 * r) * S, (cy + math.sin(t) * hauteur / 2 * r) * S))
    return pts


def jean(img):
    a, vis = charger(img)
    m = dc.lisser_masque(vis, 4) if hasattr(dc, 'lisser_masque') else dc.contour_lisse(vis.astype(np.float32), 2)
    h, w = m.shape
    rgb = degrade_vertical(m > 0.5, JEAN_HAUT, JEAN_BAS) * dc.grain(h, w, 0.04)[:, :, None]
    # mouchetures claires de denim
    p, c = mouchetures(h, w, 0.012, (150, 170, 150), 0.5)
    rgb = dc.poser(rgb, p, c, 1)
    d = dc.distance_bord(m, 10)
    # coutures : bord sombre + piqûre dorée
    rgb = rgb * (1 - 0.35 * ((d > 0) & (d <= 1.5)))[:, :, None]
    rgb = dc.poser(rgb, points_couture((d > 4) & (d <= 5.2), 5).astype(np.float32), FIL, 0.55)
    # ceinture du pantalon (haut) : bande avec piqûre et passants
    ys = np.nonzero((m > 0.5).any(axis=1))[0]
    haut = ys.min()
    y = np.mgrid[0:h, 0:w][0]
    bande = (y >= haut) & (y < haut + 20) & (m > 0.5)
    rgb = rgb * (1 - 0.12 * bande)[:, :, None]
    rgb = dc.poser(rgb, points_couture((y == haut + 20) & (m > 0.5), 5).astype(np.float32), FIL, 0.7)
    # déchirures sur le devant des cuisses (dessin maison, positions choisies ici)
    S = 4
    trous = Image.new('L', (w * S, h * S), 0)
    fils = Image.new('L', (w * S, h * S), 0)
    franges = Image.new('L', (w * S, h * S), 0)
    dt, df, dfr = ImageDraw.Draw(trous), ImageDraw.Draw(fils), ImageDraw.Draw(franges)
    for cx, cy, lo, ha in [(0.40, 0.58, 46, 7), (0.43, 0.66, 36, 6), (0.41, 0.74, 24, 4),
                           (0.62, 0.55, 30, 5), (0.60, 0.63, 52, 10), (0.63, 0.72, 34, 6), (0.61, 0.80, 22, 4)]:
        X, Y = cx * w, cy * h
        poly = dechirure(dt, X, Y, lo, ha, S)
        dfr.polygon([(px + rng.normal(0, 2) * S, py + rng.normal(0, 1.5) * S) for px, py in dechirure(dt, X, Y, lo + 8, ha + 5, S)], fill=255)
        dt.polygon(poly, fill=255)
        for k in range(int(ha / 1.6)):
            yy = (Y - ha / 2 + 1 + k * 1.6 + rng.normal(0, 0.3)) * S
            df.line([((X - lo / 2) * S, yy), ((X + lo / 2) * S, yy + rng.normal(0, 1) * S)], fill=255, width=S)
        # fils effilochés qui pendent sous la déchirure
        for k in range(5):
            x0 = (X + rng.uniform(-lo / 2.5, lo / 2.5)) * S
            dfr.line([(x0, (Y + ha / 2) * S), (x0 + rng.normal(0, 1) * S, (Y + ha / 2 + rng.uniform(2, 6)) * S)], fill=255, width=S)
    def petit(i):
        return np.array(i.resize((w, h), Image.LANCZOS)) / 255.0
    tr, fi, fr = petit(trous), petit(fils), petit(franges)
    rgb = dc.poser(rgb, np.clip(fr - tr, 0, 1), (176, 182, 168), 0.9)
    alpha = m * (1 - tr) + tr * fi
    rgb = dc.poser(rgb, fi * tr, (226, 222, 206), 1)
    # poches arrière (coins du haut) : forme maison, piqûre dorée et petite feuille brodée
    poches = Image.new('L', (w * S, h * S), 0)
    dp = ImageDraw.Draw(poches)
    for cx in (0.165, 0.835):
        X, Y, L, H = cx * w, haut + 0.14 * h, 0.085 * w, 0.11 * h
        dp.polygon([((X - L / 2) * S, (Y - H / 2) * S), ((X + L / 2) * S, (Y - H / 2) * S),
                    ((X + L / 2) * S, (Y + H * 0.3) * S), (X * S, (Y + H / 2) * S), ((X - L / 2) * S, (Y + H * 0.3) * S)],
                   outline=255, width=int(1.2 * S))
    rgb = dc.poser(rgb, petit(poches), FIL, 0.75)
    return dc.vers_image(rgb, alpha)


def revers_jean(img):
    """Bas de pantalon retroussé : denim clair, couture dorée."""
    a, vis = charger(img)
    m = dc.contour_lisse(vis.astype(np.float32), 1)
    rgb = dc.remplir(m, (118, 136, 116), 0.05)
    h, w = m.shape
    p, c = mouchetures(h, w, 0.01, (170, 186, 168), 0.5, bas_plus=False)
    rgb = dc.poser(rgb, p, c, 1)
    d = dc.distance_bord(m, 6)
    rgb = rgb * (1 - 0.3 * ((d > 0) & (d <= 1.5)))[:, :, None]
    rgb = dc.poser(rgb, points_couture((d > 3) & (d <= 4), 4).astype(np.float32), FIL, 0.6)
    return dc.vers_image(rgb, m)


def ceinture_cuir(img):
    a, vis = charger(img)
    m = dc.contour_lisse(vis.astype(np.float32), 1)
    h, w = m.shape
    rgb = dc.remplir(m, CUIR, 0.06)
    d = dc.distance_bord(m, 6)
    rgb = rgb * (1 - 0.3 * ((d > 0) & (d <= 1.5)))[:, :, None]
    rgb = dc.poser(rgb, points_couture((d > 3) & (d <= 4), 4).astype(np.float32), FIL, 0.6)
    return dc.vers_image(rgb, m)


# --- Haut court (côtelé) ---

def haut_court(img):
    a, vis = charger(img)
    m = dc.contour_lisse(vis.astype(np.float32), 2)
    h, w = m.shape
    ys = np.nonzero((m > 0.5)[:, : w // 1].any(axis=1))[0]
    rgb = degrade_vertical(m > 0.5, HAUT_COURT, HAUT_COURT_BAS, ys.min(), min(ys.max(), int(h * 0.27)))
    x = np.arange(w)[None, :]
    cotes = 1 + 0.06 * np.sin(x / 3.2)  # mailles côtelées verticales
    rgb = rgb * cotes[:, :, None] * dc.grain(h, w, 0.03)[:, :, None]
    d = dc.distance_bord(m, 8)
    rgb = rgb * (1 - 0.3 * ((d > 0) & (d <= 1.5)))[:, :, None]
    return dc.vers_image(rgb, m)


def vide(img):
    return Image.new('RGBA', img.size, (0, 0, 0, 0))


# --- Veste matelassée ---

def veste(img):
    a, vis = charger(img)
    m = dc.contour_lisse(vis.astype(np.float32), 6)  # les fentes d'origine se referment
    h, w = m.shape
    rgb = degrade_vertical(m > 0.5, VESTE_HAUT, VESTE_BAS)
    d = dc.distance_bord(m, 60)
    rgb = rgb * (0.72 + 0.28 * np.clip(d / 60, 0, 1))[:, :, None]  # bords plus sombres : volume
    rgb = rgb * dc.grain(h, w, 0.04)[:, :, None]
    p, c = mouchetures(h, w, 0.006, (150, 172, 150), 0.4, bas_plus=False)
    rgb = dc.poser(rgb, p, c, 1)
    # matelassage : coutures horizontales ondulées tous les 48 px
    y, x = np.mgrid[0:h, 0:w]
    onde = y + 3 * np.sin(x / 40)
    lignes = (np.abs((onde % 48) - 24) < 0.9) & (m > 0.5) & (d > 6)
    rgb = rgb * (1 - 0.25 * lignes)[:, :, None]
    rgb = dc.poser(rgb, points_couture((np.abs((onde % 48) - 26) < 0.7) & (m > 0.5) & (d > 6), 6).astype(np.float32), FIL, 0.35)
    rgb = rgb * (1 - 0.35 * ((d > 0) & (d <= 1.5)))[:, :, None]
    rgb = dc.poser(rgb, points_couture((d > 5) & (d <= 6.2), 6).astype(np.float32), FIL, 0.55)
    return dc.vers_image(rgb, m)


def poches(img):
    """Poches, rabats et écusson de la veste : redessinés dans chaque zone."""
    a, vis = charger(img)
    h, w = vis.shape
    S = 4
    out = Image.new('RGBA', (w * S, h * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(out)
    for x0, y0, x1, y1, zone in composantes(vis, 60):
        lo, ha = x1 - x0, y1 - y0
        sombre = a[:, :, :3][zone].mean() < 0.25
        if sombre and lo > ha:  # l'écusson : médaillon à feuille
            cx, cy, r = (x0 + x1) / 2, (y0 + y1) / 2, ha / 2 + 1
            d.ellipse([(cx - lo / 2) * S, (cy - r) * S, (cx + lo / 2) * S, (cy + r) * S], fill=(44, 36, 28, 255), outline=FIL + (255,), width=S)
            dc.feuille(d, (cx - lo * 0.25) * S, cy * S, 0, lo * 0.5 * S, r * 0.5 * S, (120, 180, 110, 255))
            continue
        if ha > lo * 1.6:  # pièce fine et haute (lien) : on l'oublie
            continue
        boite = [x0 * S, y0 * S, x1 * S, y1 * S]
        d.rounded_rectangle(boite, radius=3 * S, fill=POCHE + (255,), outline=(70, 80, 70, 255), width=S)
        rabat = y0 + ha * (0.38 if ha > lo * 0.6 else 1)
        d.rounded_rectangle([x0 * S, y0 * S, x1 * S, rabat * S], radius=3 * S, fill=(108, 118, 106, 255), outline=(70, 80, 70, 255), width=S)
        for k in range(0, int(lo) - 4, 4):  # piqûre dorée sous le bord
            d.line([((x0 + 2 + k) * S, (y0 + 2.5) * S), ((x0 + 4 + k) * S, (y0 + 2.5) * S)], fill=FIL + (200,), width=S)
        bx, by, r = (x0 + x1) / 2, min(rabat, y1) - 4, 2.6
        d.ellipse([(bx - r) * S, (by - r) * S, (bx + r) * S, (by + r) * S], fill=(214, 170, 84, 255), outline=(90, 70, 40, 255), width=S // 2)
    return out.resize((w, h), Image.LANCZOS)


def sacoches(img):
    """Ceinture de la veste : les nœuds de foulard disparaissent, les sacoches
    deviennent des pochettes de cuir maison."""
    a, vis = charger(img)
    h, w = vis.shape
    S = 4
    out = Image.new('RGBA', (w * S, h * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(out)
    rgbm = a[:, :, :3]
    for x0, y0, x1, y1, zone in composantes(vis, 60):
        c = rgbm[zone].mean(axis=0)
        if c[0] > 0.45 and c[2] < 0.4:  # jaune : foulard, retiré
            continue
        lo, ha = x1 - x0, y1 - y0
        if lo < 6 or ha > lo * 2.2:  # sangle fine qui pendait : retirée
            continue
        d.rounded_rectangle([x0 * S, y0 * S, x1 * S, y1 * S], radius=3 * S, fill=CUIR + (255,), outline=CUIR_SOMBRE + (255,), width=S)
        d.rounded_rectangle([x0 * S, y0 * S, x1 * S, (y0 + ha * 0.35) * S], radius=3 * S, fill=CUIR_SOMBRE + (255,))
        bx, by, r = (x0 + x1) / 2, y0 + ha * 0.35, 2.2
        d.ellipse([(bx - r) * S, (by - r) * S, (bx + r) * S, (by + r) * S], fill=(214, 170, 84, 255))
    return out.resize((w, h), Image.LANCZOS)


# --- Bottes lacées ---

def botte(img):
    a, vis = charger(img)
    h, w = vis.shape
    lum = a[:, :, :3].mean(axis=2)
    m = dc.contour_lisse(vis.astype(np.float32), 2)
    rgb = degrade_vertical(m > 0.5, BOTTE, BOTTE_BAS) * dc.grain(h, w, 0.05)[:, :, None]
    # semelle et pied : la partie la plus sombre en bas (zone de la semelle sur la forme VRoid)
    sem = dc.contour_lisse(((lum < 0.24) & (np.arange(h)[:, None] > h * 0.5) & vis).astype(np.float32), 6)
    rgb = dc.poser(rgb, sem, SEMELLE, 1)
    # laçage maison sur le devant : œillets et lacets croisés
    ys = np.nonzero(m.any(axis=1))[0]
    S = 4
    calque = Image.new('RGBA', (w * S, h * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(calque)
    cx = w * 0.40
    ecart = w * 0.09
    y = ys.min() + 10
    y_fin = h * 0.58
    pas = 15
    while y + pas < y_fin:
        for sx in (-1, 1):
            ox, oy = (cx + sx * ecart) * S, y * S
            d.ellipse([ox - 2.6 * S, oy - 2.6 * S, ox + 2.6 * S, oy + 2.6 * S], fill=(200, 180, 120, 255), outline=(60, 50, 40, 255), width=S)
        d.line([((cx - ecart) * S, y * S), ((cx + ecart) * S, (y + pas) * S)], fill=(150, 110, 70, 255), width=int(2.2 * S))
        d.line([((cx + ecart) * S, y * S), ((cx - ecart) * S, (y + pas) * S)], fill=(170, 128, 82, 255), width=int(2.2 * S))
        y += pas
    calque = np.array(calque.resize((w, h), Image.LANCZOS)).astype(np.float32) / 255
    rgb = rgb * (1 - calque[:, :, 3:4]) + calque[:, :, :3] * calque[:, :, 3:4]
    dd = dc.distance_bord(m, 6)
    rgb = rgb * (1 - 0.3 * ((dd > 0) & (dd <= 1.5)))[:, :, None]
    return dc.vers_image(rgb, m)


def noeud(img):
    a, vis = charger(img)
    m = dc.contour_lisse(vis.astype(np.float32), 1)
    return dc.vers_image(dc.remplir(m, (150, 110, 70), 0.03), m)


PIECES = {
    'aventuriere-bottoms.vrm': {'_18': jean, '_19': revers_jean},
    'aventuriere-onepiece.vrm': {'_16': haut_court, '_14': vide},
    'aventuriere-tops-2.vrm': {'_15': veste, '_17': poches, '_20': sacoches, '_21': ceinture_cuir},
    'aventuriere-shoes.vrm': {'_22': botte, '_23': noeud},
}

if __name__ == '__main__':
    dossier = Path(sys.argv[1])
    for fichier, dessins in PIECES.items():
        chemin = dossier / fichier
        j, B = rp.lire(str(chemin))
        vues = [B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in j['bufferViews']]
        for img in j['images']:
            if img.get('name') not in dessins:
                continue
            neuf = dessins[img['name']](Image.open(io.BytesIO(vues[img['bufferView']])))
            t = io.BytesIO()
            neuf.save(t, 'PNG', optimize=True)
            vues[img['bufferView']] = t.getvalue()
            img['mimeType'] = 'image/png'
            if len(sys.argv) > 2:
                neuf.save(Path(sys.argv[2]) / f"{chemin.stem}-{img['name']}.png")
        rp.ecrire(str(chemin), j, vues)
        print(fichier, 'redessiné')
