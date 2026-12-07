#!/usr/bin/env python3
"""Tenue 8 « robe de fée » : tout redessiné à 100 %, dans les couleurs de
l'elfe des bois (Tito ajuste ensuite les teintes avec le nuancier).
- corsage vert mousse, liseré doré et liane brodée ;
- jupons en voile sauge (plis maison, ourlet parchemin), nœuds crème ;
- bijoux en bandes dorées, ruban vert à petites feuilles ;
- chapeau de paille tressé maison, ruban mousse ;
- sandales de cuir brun.
Textures ramenées à 1024 px max, palette 256 couleurs.

Usage : python3 dessiner-fee.py dossier   (réécrit fee-*.vrm)
"""
import io, sys, math
import numpy as np
from PIL import Image, ImageDraw
from importlib.machinery import SourceFileLoader
from pathlib import Path

ICI = Path(__file__).parent
rp = SourceFileLoader('rp', str(ICI / 'recolorer-piece.py')).load_module()
dc = SourceFileLoader('dc', str(ICI / 'dessiner-robe-capuche.py')).load_module()

TAILLE = 1024
OR = (196, 156, 72)
rng = np.random.default_rng(8)


def ouvrir(img):
    img = img.convert('RGBA')
    if max(img.size) > TAILLE:
        s = TAILLE / max(img.size)
        img = img.resize((int(img.size[0] * s), int(img.size[1] * s)), Image.LANCZOS)
    a = np.array(img).astype(np.float32) / 255
    return a


def bord(rgb, m, couleur=OR, largeur=4, sombre=0.3):
    d = dc.distance_bord(m, largeur + 4)
    rgb = rgb * (1 - sombre * ((d > 0) & (d <= 1.3)))[:, :, None]
    return dc.poser(rgb, ((d > 1.3) & (d <= largeur)).astype(np.float32), couleur, 0.9)


def corsage_et_voiles(a):
    """Texture du haut : zones vertes/dorées = corsage, zones roses = voile,
    zones blanches = nœuds. Chaque zone est redessinée à notre façon."""
    h, w = a.shape[:2]
    vis = a[:, :, 3] > 0.04
    m = dc.contour_lisse(vis.astype(np.float32), 5)
    c = a[:, :, :3]
    rose = (c[:, :, 0] > c[:, :, 1] + 0.06) & vis
    blanc = (c.min(axis=2) > 0.85) & vis & ~rose
    voile = dc.contour_lisse(rose.astype(np.float32), 5) * m
    noeud = dc.contour_lisse(blanc.astype(np.float32), 3) * m * (1 - voile)
    corsage = np.clip(m - voile - noeud, 0, 1)
    # corsage
    rgb = dc.remplir(m, (74, 140, 92), 0.04)
    # voile sauge : plis verticaux doux, plus clair vers l'ourlet
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    plis = 1 + 0.08 * np.sin(x / 11) + 0.04 * np.sin(x / 4.3 + 1)
    v = dc.remplir(np.ones((h, w), np.float32), (186, 214, 176), 0.02) * plis[:, :, None]
    rgb = rgb * (1 - voile[:, :, None]) + v * voile[:, :, None]
    rgb = dc.poser(rgb, noeud, (240, 232, 210), 1)
    rgb = bord(rgb, (corsage > 0.5).astype(np.float32), OR, 4)
    # ourlet parchemin des voiles
    dv = dc.distance_bord(voile, 8)
    rgb = dc.poser(rgb, ((dv > 0) & (dv <= 4)).astype(np.float32) * voile, (236, 226, 204), 0.9)
    # liane brodée sur le corsage (au milieu de chaque grande zone de corsage)
    S = 3
    cal = Image.new('RGBA', (w * S, h * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(cal)
    cols = np.nonzero((corsage > 0.5).sum(axis=0) > 40)[0]
    if len(cols):
        for x0, x1 in dc.plages(np.isin(np.arange(w), cols)):
            if x1 - x0 < 60:
                continue
            ys = np.nonzero((corsage[:, x0:x1] > 0.5).any(axis=1))[0]
            cx, y0, y1 = (x0 + x1) / 2, ys.min() + 14, ys.max() - 10
            pts = [((cx + 5 * math.sin((t - y0) / 18)) * S, t * S) for t in np.arange(y0, y1, 1.0)]
            if len(pts) > 2:
                d.line(pts, fill=OR + (255,), width=2 * S)
                for k, t in enumerate(np.arange(y0 + 8, y1, 16)):
                    s = 1 if k % 2 else -1
                    dc.feuille(d, (cx + 5 * math.sin((t - y0) / 18)) * S, t * S, s * 0.6 + (math.pi if s < 0 else 0),
                               10 * S, 3.5 * S, (150, 204, 120, 255))
    cal = np.array(cal.resize((w, h), Image.LANCZOS)).astype(np.float32) / 255
    k = cal[:, :, 3:4] * corsage[:, :, None]
    rgb = rgb * (1 - k) + cal[:, :, :3] * k
    alpha = np.maximum(corsage, np.maximum(noeud, voile * 0.82))
    return dc.vers_image(rgb, alpha)


def bijoux_ruban(a):
    """Bandes dorées (bijoux) et ruban : redessinés sans leurs ornements."""
    h, w = a.shape[:2]
    vis = a[:, :, 3] > 0.5
    c = a[:, :, :3]
    violet = (c[:, :, 2] > c[:, :, 1] + 0.08) & vis
    ruban = dc.contour_lisse(violet.astype(np.float32), 2)
    m = dc.contour_lisse(vis.astype(np.float32), 1.5)
    rgb = dc.remplir(m, OR, 0.04)
    rgb = bord(rgb, m, (120, 90, 40), 2, 0.4)
    r = dc.remplir(np.ones_like(m), (74, 140, 92), 0.04)
    rgb = rgb * (1 - ruban[:, :, None]) + r * ruban[:, :, None]
    S = 3
    cal = Image.new('RGBA', (w * S, h * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(cal)
    ys, xs = np.nonzero(ruban > 0.5)
    for _ in range(int(len(xs) / 900)):
        i = rng.integers(len(xs))
        dc.feuille(d, xs[i] * S, ys[i] * S, rng.uniform(0, 6.28), 9 * S, 3 * S, (196, 156, 72, 255))
    cal = np.array(cal.resize((w, h), Image.LANCZOS)).astype(np.float32) / 255
    k = cal[:, :, 3:4] * ruban[:, :, None]
    rgb = rgb * (1 - k) + cal[:, :, :3] * k
    return dc.vers_image(rgb, np.maximum(m, ruban))


def paille(a):
    """Chapeau de paille tressé (motif maison), ruban mousse là où le
    chapeau d'origine avait sa bande (zone colorée sombre)."""
    h, w = a.shape[:2]
    m = dc.contour_lisse((a[:, :, 3] > 0.5).astype(np.float32), 1)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    tresse = 0.9 + 0.1 * np.sign(np.sin(x / 5)) * np.sign(np.sin(y / 5)) + 0.05 * np.sin((x + y) / 2.5)
    rgb = dc.remplir(m, (222, 196, 140), 0.05) * tresse[:, :, None]
    lum = a[:, :, :3].mean(axis=2)
    bande = dc.contour_lisse(((lum < np.median(lum[m > 0.5]) - 0.15) & (m > 0.5)).astype(np.float32), 3)
    rgb = dc.poser(rgb, bande, (74, 140, 92), 1)
    return dc.vers_image(rgb, m)


def cuir(a, couleur=(84, 58, 40)):
    m = dc.contour_lisse((a[:, :, 3] > 0.5).astype(np.float32), 1)
    rgb = dc.remplir(m, couleur, 0.06)
    lum = a[:, :, :3].mean(axis=2)
    # semelle (zones les plus claires de l'original) un peu plus claire
    rgb = rgb * (0.85 + 0.35 * np.clip(lum - lum[m > 0.5].mean(), 0, 0.5))[:, :, None]
    d = dc.distance_bord(m, 6)
    y, x = np.mgrid[0:m.shape[0], 0:m.shape[1]]
    rgb = dc.poser(rgb, ((d > 3) & (d <= 4) & (((x + y) // 4) % 2 == 0)).astype(np.float32), OR, 0.6)
    return dc.vers_image(rgb, m)


def semelle(a):
    m = dc.contour_lisse((a[:, :, 3] > 0.5).astype(np.float32), 1)
    rgb = dc.remplir(m, (200, 176, 140), 0.05)
    return dc.vers_image(bord(rgb, m, (120, 96, 70), 3), m)


PIECES = {
    'fee-tops.vrm': corsage_et_voiles,
    'fee-onepiece.vrm': bijoux_ruban,
    'fee-strawhat.vrm': paille,
    'fee-shoes.vrm': cuir,
    'fee-shoes-2.vrm': semelle,
}

if __name__ == '__main__':
    dossier = Path(sys.argv[1])
    for fichier, dessin in PIECES.items():
        chemin = dossier / fichier
        j, B = rp.lire(str(chemin))
        vues = [B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in j['bufferViews']]
        for img in j['images']:
            vue = vues[img['bufferView']]
            if len(vue) < 1000:
                continue
            neuf = dessin(ouvrir(Image.open(io.BytesIO(vue))))
            t = io.BytesIO()
            neuf.quantize(256, method=Image.Quantize.FASTOCTREE).save(t, 'PNG', optimize=True)
            vues[img['bufferView']] = t.getvalue()
            img['mimeType'] = 'image/png'
            if len(sys.argv) > 2:
                neuf.save(Path(sys.argv[2]) / f"{chemin.stem}-{img['name']}.png")
        rp.ecrire(str(chemin), j, vues)
        print(fichier, 'redessiné')
