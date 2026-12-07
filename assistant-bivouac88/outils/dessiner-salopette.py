#!/usr/bin/env python3
"""Redessine la salopette (tenues 4 et 5), le t-shirt et la ceinture
utilitaire, pour qu'ils soient 100 % à nous. Les textures sont ramenées à
1024 px (comme le reste de la garde-robe).

Gardé des anciens fichiers : où le tissu est visible (contour lissé), la
zone claire du revers des jambes, et l'emplacement des boutons de bretelles.

Usage : python3 dessiner-salopette.py piece.vrm [piece2.vrm ...] [--apercus dossier]
(réécrit les fichiers donnés ; reconnaît chaque texture à son contenu)
"""
import io, sys
import numpy as np
from PIL import Image, ImageDraw
from importlib.machinery import SourceFileLoader
from pathlib import Path

ICI = Path(__file__).parent
rp = SourceFileLoader('rp', str(ICI / 'recolorer-piece.py')).load_module()
dc = SourceFileLoader('dc', str(ICI / 'dessiner-robe-capuche.py')).load_module()

TAILLE = 1024
FIL = (214, 170, 84)
DENIM = (52, 84, 64)
rng = np.random.default_rng(55)


def charger(img):
    img = img.convert('RGBA')
    if img.size[0] > TAILLE:
        img = img.resize((TAILLE, TAILLE), Image.LANCZOS)
    a = np.array(img).astype(np.float32) / 255
    return a, a[:, :, 3] > 0.5


def piqure(d, a0, a1, pas=5):
    h, w = d.shape
    y, x = np.mgrid[0:h, 0:w]
    return ((d > a0) & (d <= a1) & (((x + y) // pas) % 2 == 0)).astype(np.float32)


def salopette(a, vis):
    h, w = vis.shape
    m = dc.contour_lisse(vis.astype(np.float32), 1.2)
    px = a[:, :, :3][vis]
    lum = a[:, :, :3].mean(axis=2)
    base = DENIM  # denim vert des bois (palette du site) au lieu du bleu
    y, x = np.mgrid[0:h, 0:w]
    sergé = 1 + 0.05 * np.sin((x + y) / 1.6)  # diagonale du denim
    rgb = dc.remplir(m, base, 0.05) * sergé[:, :, None]
    p = (rng.random((h, w)) < 0.01).astype(np.float32) * 0.35
    rgb = dc.poser(rgb, p, (150, 186, 156), 1)
    # revers clair des jambes (zone nettement plus claire de l'original)
    clair = dc.contour_lisse(((lum > np.median(lum[vis]) + 0.18) & vis).astype(np.float32), 2)
    rgb = dc.poser(rgb, clair, tuple(min(255, int(c * 1.45 + 30)) for c in base), 1)
    d = dc.distance_bord(m, 10)
    rgb = rgb * (1 - 0.35 * ((d > 0) & (d <= 1.3)))[:, :, None]
    rgb = dc.poser(rgb, piqure(d, 3.5, 4.6), FIL, 0.7)
    # boutons des bretelles : là où l'original avait ses boutons jaunes
    jaune = (a[:, :, 0] > 0.55) & (a[:, :, 2] < 0.35) & vis
    S = 4
    calque = Image.new('RGBA', (w * S, h * S), (0, 0, 0, 0))
    dr = ImageDraw.Draw(calque)
    centres = []
    if jaune.any():
        ys, xs = np.nonzero(jaune)
        for cote in (xs < w / 2, xs >= w / 2):
            if cote.any():
                centres.append((xs[cote].mean(), ys[cote].mean()))
    for cx, cy in centres:
        r = 5
        dr.ellipse([(cx - r) * S, (cy - r) * S, (cx + r) * S, (cy + r) * S], fill=FIL + (255,), outline=(90, 70, 40, 255), width=S)
        dr.ellipse([(cx - 1.5) * S, (cy - 1.5) * S, (cx + 1.5) * S, (cy + 1.5) * S], fill=(120, 90, 40, 255))
    # poche de bavette maison, sous les boutons, avec une feuille brodée
    if len(centres) == 2:
        cx = (centres[0][0] + centres[1][0]) / 2
        cy = max(centres[0][1], centres[1][1]) + 46
        L, H = 46, 40
        dr.rounded_rectangle([(cx - L / 2) * S, (cy - H / 2) * S, (cx + L / 2) * S, (cy + H / 2) * S], radius=4 * S,
                             outline=FIL + (230,), width=int(1.4 * S))
        dc.feuille(dr, (cx - 9) * S, (cy + 4) * S, -0.6, 22 * S, 7 * S, (150, 204, 120, 255), nervure=(70, 90, 60, 255))
    calque = np.array(calque.resize((w, h), Image.LANCZOS)).astype(np.float32) / 255
    rgb = rgb * (1 - calque[:, :, 3:4]) + calque[:, :, :3] * calque[:, :, 3:4]
    return dc.vers_image(rgb, m)


def tshirt(a, vis):
    m = dc.contour_lisse(vis.astype(np.float32), 1.5)
    rgb = dc.remplir(m, (236, 226, 204), 0.025)  # parchemin
    d = dc.distance_bord(m, 8)
    rgb = rgb * (1 - 0.12 * ((d > 0) & (d <= 1.3)))[:, :, None]
    rgb = dc.poser(rgb, piqure(d, 3.5, 4.4, 4), (190, 184, 168), 0.8)
    return dc.vers_image(rgb, m)


def ceinture(a, vis):
    m = dc.contour_lisse(vis.astype(np.float32), 1)
    rgb = dc.remplir(m, (68, 48, 34), 0.06)  # cuir brun
    d = dc.distance_bord(m, 14)
    # les parties épaisses (pochettes) un peu plus claires
    epais = dc.contour_lisse((d > 7).astype(np.float32), 2)
    rgb = dc.poser(rgb, epais, (96, 68, 46), 1)
    rgb = rgb * (1 - 0.4 * ((d > 0) & (d <= 1.3)))[:, :, None]
    rgb = dc.poser(rgb, piqure(d, 3, 4, 4), FIL, 0.6)
    return dc.vers_image(rgb, m)


def vide(a, vis):
    return Image.new('RGBA', (vis.shape[1], vis.shape[0]), (0, 0, 0, 0))


def choisir(a, vis):
    """Reconnaît la texture à son contenu."""
    if vis.sum() < 4000:
        return vide
    c = a[:, :, :3][vis]
    moy = c.mean(axis=0)
    if moy.mean() > 0.8:
        return tshirt
    if moy[2] > moy[0] + 0.1:
        return salopette
    return ceinture


def main():
    args = sys.argv[1:]
    apercus = None
    if '--apercus' in args:
        i = args.index('--apercus'); apercus = Path(args[i + 1]); del args[i:i + 2]
    for chemin in args:
        j, B = rp.lire(chemin)
        vues = [B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in j['bufferViews']]
        for img in j['images']:
            vue = vues[img['bufferView']]
            if len(vue) < 1000:
                continue
            a, vis = charger(Image.open(io.BytesIO(vue)))
            dessin = choisir(a, vis)
            neuf = dessin(a, vis)
            t = io.BytesIO()
            # palette de 256 couleurs : 10 à 20 fois plus léger, invisible à l'écran
            neuf.quantize(256, method=Image.Quantize.FASTOCTREE).save(t, 'PNG', optimize=True)
            vues[img['bufferView']] = t.getvalue()
            img['mimeType'] = 'image/png'
            print(' ', Path(chemin).name, img.get('name'), '→', dessin.__name__)
            if apercus:
                neuf.save(apercus / f"{Path(chemin).stem}-{img.get('name')}.png")
        rp.ecrire(chemin, j, vues)


if __name__ == '__main__':
    main()
