#!/usr/bin/env python3
"""Redessine entièrement les textures de la tenue « robe longue de druide »,
pour qu'elle soit 100 % à nous.

Gardé de l'ancien fichier : seulement l'endroit où le tissu est visible
(contour lissé). Dessiné ici : la couleur, le grain, des plis doux, la
broderie (broder-robe-druide.py), la capuche, la broche et les bracelets.

Usage : python3 dessiner-robe-druide.py dossier_garde_robe [dossier_apercus]
(réécrit robe-longue-*.vrm dans ce dossier)
"""
import io, sys, math, subprocess, tempfile
import numpy as np
from PIL import Image, ImageDraw
from importlib.machinery import SourceFileLoader
from pathlib import Path

ICI = Path(__file__).parent
rp = SourceFileLoader('rp', str(ICI / 'recolorer-piece.py')).load_module()
dc = SourceFileLoader('dc', str(ICI / 'dessiner-robe-capuche.py')).load_module()

ROBE = (74, 140, 92)        # mousse 4A8C5C (choisie par Tito)
CAPUCHE = (92, 68, 51)      # brun 5C4433 (choisi par Tito)


def plis(h, w, force=0.09):
    """Plis verticaux doux, plus marqués vers le bas (dessin maison)."""
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    onde = (np.sin(x / 23.0) * 0.6 + np.sin(x / 9.0 + 1.3) * 0.25 + np.sin(x / 51.0 + 0.4) * 0.4)
    profondeur = np.clip((y - 250) / 700, 0, 1)
    return 1 + onde * force * profondeur


def robe(img):
    a = np.array(img.convert('RGBA')).astype(np.float32) / 255
    m = dc.contour_lisse(a[:, :, 3], 1.5)
    h, w = m.shape
    rgb = dc.remplir(m, ROBE, 0.025) * plis(h, w)[:, :, None]
    base = dc.vers_image(rgb, m)
    with tempfile.TemporaryDirectory() as t:
        entree, sortie = Path(t) / 'base.png', Path(t) / 'brode.png'
        base.save(entree)
        subprocess.run([sys.executable, '-I', str(ICI / 'broder-robe-druide.py'), str(entree), str(sortie)], check=True)
        return Image.open(sortie).copy()


def capuche(img):
    a = np.array(img.convert('RGBA')).astype(np.float32) / 255
    m = dc.contour_lisse(a[:, :, 3], 1.5)
    rgb = dc.remplir(m, CAPUCHE, 0.05)
    d = dc.distance_bord(m, 30)
    # bords un peu plus sombres (épaisseur du tissu) et une couture dorée
    rgb = rgb * (0.82 + 0.18 * np.clip(d / 30, 0, 1))[:, :, None]
    h, w = m.shape
    y, x = np.mgrid[0:h, 0:w]
    couture = ((d > 9) & (d <= 11) & (((x + y) // 7) % 2 == 0)).astype(np.float32)
    rgb = dc.poser(rgb, couture, dc.OR_DOUX, 0.8)
    return dc.vers_image(rgb, m)


def bracelets(img):
    """Petites pièces (bracelets, ras-du-cou) : bandes dorées unies, bord sombre."""
    a = np.array(img.convert('RGBA')).astype(np.float32) / 255
    m = dc.contour_lisse(a[:, :, 3], 1)
    rgb = dc.remplir(m, dc.OR_DOUX, 0.04)
    d = dc.distance_bord(m, 4)
    rgb = dc.poser(rgb, ((d > 0) & (d <= 1.5)).astype(np.float32), dc.ECORCE_SOMBRE, 1)
    return dc.vers_image(rgb, m)


def broche(img):
    """Broche maison : médaillon rond orné d'une feuille, à la place de l'ancienne."""
    a = np.array(img.convert('RGBA'))[:, :, 3]
    ys, xs = np.nonzero(a > 127)
    out = Image.new('RGBA', img.size, (0, 0, 0, 0))
    if not len(xs):
        return out
    S = 8
    cx, cy = (xs.min() + xs.max() + 1) / 2, (ys.min() + ys.max() + 1) / 2
    r = max(xs.max() - xs.min(), ys.max() - ys.min()) / 2 + 1
    grand = Image.new('RGBA', (img.size[0] * S, img.size[1] * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(grand)
    X, Y, R = cx * S, cy * S, r * S
    d.ellipse([X - R, Y - R, X + R, Y + R], fill=dc.ECORCE_SOMBRE + (255,))
    d.ellipse([X - R * 0.82, Y - R * 0.82, X + R * 0.82, Y + R * 0.82], fill=dc.OR_DOUX + (255,))
    dc.feuille(d, X - R * 0.55, Y + R * 0.4, -0.75, R * 1.3, R * 0.42, (90, 150, 90, 255), nervure=dc.ECORCE_SOMBRE + (255,))
    return grand.resize(img.size, Image.LANCZOS)


def vide(img):
    return Image.new('RGBA', img.size, (0, 0, 0, 0))


PIECES = {
    'robe-longue-robe.vrm': {'_16': robe},
    'robe-longue-capuche.vrm': {'_15': capuche},
    'robe-longue-bijoux.vrm': {'_13': bracelets, '_14': vide, '_17': broche},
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
