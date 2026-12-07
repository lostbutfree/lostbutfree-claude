#!/usr/bin/env python3
"""Tenue 7 « chapeau pointu » : chapeau et lunettes (Booth) redessinés à
100 %, robe et sandales (vêtements de VRoid) teintées aux couleurs de l'elfe
des bois. Textures ramenées à 1024 px max, palette 256 couleurs.

Usage : python3 dessiner-sorciere.py dossier   (réécrit sorciere-*.vrm)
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
rng = np.random.default_rng(77)


def ouvrir(img):
    img = img.convert('RGBA')
    if max(img.size) > TAILLE:
        s = TAILLE / max(img.size)
        img = img.resize((int(img.size[0] * s), int(img.size[1] * s)), Image.LANCZOS)
    return img


def chapeau(img):
    """Chapeau pointu vert forêt, semé de petites feuilles dorées, bord piqué."""
    a = np.array(img).astype(np.float32) / 255
    m = dc.contour_lisse((a[:, :, 3] > 0.5).astype(np.float32), 1.5)
    h, w = m.shape
    rgb = dc.remplir(m, (40, 84, 58), 0.06)
    S = 3
    calque = Image.new('RGBA', (w * S, h * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(calque)
    for _ in range(int(w * h / 9000)):
        x, y = rng.uniform(0, w), rng.uniform(0, h)
        dc.feuille(d, x * S, y * S, rng.uniform(0, 2 * math.pi), 14 * S, 4.5 * S,
                   (196, 156, 72, 255) if rng.random() < 0.7 else (150, 204, 120, 255))
    c = np.array(calque.resize((w, h), Image.LANCZOS)).astype(np.float32) / 255
    rgb = rgb * (1 - c[:, :, 3:4] * m[:, :, None]) + c[:, :, :3] * (c[:, :, 3:4] * m[:, :, None])
    d2 = dc.distance_bord(m, 8)
    rgb = rgb * (1 - 0.3 * ((d2 > 0) & (d2 <= 1.3)))[:, :, None]
    yy, xx = np.mgrid[0:h, 0:w]
    rgb = dc.poser(rgb, ((d2 > 4) & (d2 <= 5) & (((xx + yy) // 5) % 2 == 0)).astype(np.float32), (196, 156, 72), 0.7)
    return dc.vers_image(rgb, m)


def verres(img):
    """Verres des lunettes : teinte ambre très légère, même transparence."""
    a = np.array(img).astype(np.float32) / 255
    m = dc.contour_lisse((a[:, :, 3] > 0.02).astype(np.float32), 1)
    alpha = np.where(m > 0, np.clip(a[:, :, 3], 0.08, 0.35), 0)
    rgb = dc.remplir(np.ones_like(m), (236, 206, 150), 0.0)
    return dc.vers_image(rgb, alpha)


def teinter(img, couleur):
    """Vêtement de VRoid : on garde ses plis, on le passe dans notre couleur."""
    a = np.array(img).astype(np.float32) / 255
    lum = a[:, :, :3].mean(axis=2, keepdims=True)
    c = np.array(couleur, np.float32)[None, None, :] / 255
    rgb = np.clip(lum * c * 1.08, 0, 1)
    # liseré rose d'origine (bas de robe) : passé en doré
    rose = (a[:, :, 0] - a[:, :, 1] > 0.12)[:, :, None]
    rgb = np.where(rose, np.array([196, 156, 72], np.float32) / 255, rgb)
    return dc.vers_image(rgb, a[:, :, 3])


def monture(img):
    """Monture des lunettes : bois brun doré, même forme."""
    a = np.array(img).astype(np.float32) / 255
    m = dc.contour_lisse((a[:, :, 3] > 0.5).astype(np.float32), 0.8)
    return dc.vers_image(dc.remplir(np.ones_like(m), (140, 100, 56), 0.05), m)


def robe(img):
    return teinter(img, (214, 228, 196))  # sauge très clair, comme une feuille au soleil


PIECES = {
    'sorciere-witchhat.vrm': lambda nom, img: chapeau(img),
    'sorciere-glasses.vrm': lambda nom, img: monture(img) if nom == '_14' else verres(img) if nom == '_16' else img,  # _15, _17 : reflets standard de VRoid
    'sorciere-tops.vrm': lambda nom, img: robe(img),
    'sorciere-shoes.vrm': lambda nom, img: img,       # sandales à lianes de VRoid : déjà dans nos tons
    'sorciere-onepiece.vrm': lambda nom, img: img,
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
            neuf = dessin(img.get('name'), ouvrir(Image.open(io.BytesIO(vue))))
            t = io.BytesIO()
            neuf.quantize(256, method=Image.Quantize.FASTOCTREE).save(t, 'PNG', optimize=True)
            vues[img['bufferView']] = t.getvalue()
            img['mimeType'] = 'image/png'
        rp.ecrire(str(chemin), j, vues)
        print(fichier, 'fait')
