#!/usr/bin/env python3
"""Tenue d'été « chemise à feuilles » (tenue 6) : l'esprit chemise de
vacances imprimée, mais avec NOTRE imprimé de feuilles des bois (chêne,
fougère, lierre) dans les couleurs du site. Chemise et short assortis,
collier retiré. Textures ramenées à 1024 px.

Gardé de l'ancien fichier : seulement où le tissu est visible (contour lissé).

Usage : python3 dessiner-chemise-feuilles.py piece.vrm [...] [--apercus dossier]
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
FOND = (214, 226, 196)                       # vert sauge très clair
FEUILLES = [(91, 163, 112), (74, 140, 92), (47, 107, 71), (120, 176, 120), (196, 156, 72), (229, 142, 38)]
POIDS = [0.26, 0.24, 0.2, 0.18, 0.08, 0.04]
FIL = (120, 100, 70)


def chene(d, x, y, taille, angle, c):
    """Feuille de chêne : lobes arrondis de chaque côté d'une nervure."""
    ca, sa = math.cos(angle), math.sin(angle)
    def p(u, v):
        return (x + u * ca - v * sa, y + u * sa + v * ca)
    pts = []
    n = 5
    for k in range(n * 8 + 1):
        t = k / (n * 8)
        u = t * taille
        lobe = (0.55 + 0.45 * abs(math.sin(t * n * math.pi))) * math.sin(t * math.pi) ** 0.7
        pts.append(p(u, lobe * taille * 0.32))
    for k in range(n * 8, -1, -1):
        t = k / (n * 8)
        u = t * taille
        lobe = (0.55 + 0.45 * abs(math.sin(t * n * math.pi + 0.6))) * math.sin(t * math.pi) ** 0.7
        pts.append(p(u, -lobe * taille * 0.32))
    d.polygon(pts, fill=c)
    d.line([p(-taille * 0.12, 0), p(taille * 0.9, 0)], fill=tuple(int(v * 0.7) for v in c[:3]) + (255,), width=max(1, int(taille / 28)))


def fougere(d, x, y, taille, angle, c):
    ca, sa = math.cos(angle), math.sin(angle)
    def p(u, v):
        return (x + u * ca - v * sa, y + u * sa + v * ca)
    d.line([p(0, 0), p(taille, 0)], fill=c, width=max(1, int(taille / 30)))
    for k in range(1, 12):
        t = k / 12
        l = taille * 0.28 * math.sin(t * math.pi) * (1 - t * 0.3)
        for s in (-1, 1):
            u = t * taille
            d.polygon([p(u - taille * 0.02, 0), p(u + l * 0.35, s * l), p(u + taille * 0.05, 0)], fill=c)


def lierre(d, x, y, taille, angle, c):
    ca, sa = math.cos(angle), math.sin(angle)
    def p(u, v):
        return (x + u * ca - v * sa, y + u * sa + v * ca)
    pts = []
    for k in range(61):
        t = k / 60 * 2 * math.pi
        r = taille * 0.5 * (0.75 + 0.25 * math.cos(3 * t)) * (0.85 + 0.15 * math.cos(t))
        pts.append(p(taille * 0.5 + r * math.cos(t), r * math.sin(t)))
    d.polygon(pts, fill=c)


def motif(taille=TAILLE, graine=7):
    """Imprimé de feuilles réparties au hasard, qui se raccorde sur les bords."""
    rng = np.random.default_rng(graine)
    S = 2
    T = 512
    tuile = Image.new('RGBA', (T * S, T * S), FOND + (255,))
    d = ImageDraw.Draw(tuile)
    formes = [chene, fougere, lierre]
    for _ in range(120):
        x, y = rng.uniform(0, T), rng.uniform(0, T)
        t = rng.uniform(26, 52)
        ang = rng.uniform(0, 2 * math.pi)
        c = FEUILLES[rng.choice(len(FEUILLES), p=POIDS)] + (255,)
        forme = formes[rng.choice(3, p=[0.45, 0.3, 0.25])]
        for dx in (-T, 0, T):
            for dy in (-T, 0, T):
                forme(d, (x + dx) * S, (y + dy) * S, t * S, ang, c)
    tuile = tuile.resize((T, T), Image.LANCZOS)
    grand = Image.new('RGBA', (taille, taille))
    for i in range(0, taille, T):
        for j in range(0, taille, T):
            grand.paste(tuile, (i, j))
    return np.array(grand).astype(np.float32)[:, :, :3] / 255


def imprime(img, graine):
    img = img.convert('RGBA')
    if img.size[0] > TAILLE:
        img = img.resize((TAILLE, TAILLE), Image.LANCZOS)
    a = np.array(img).astype(np.float32) / 255
    vis = a[:, :, 3] > 0.5
    if vis.sum() < 4000:  # petit bijou : retiré
        return Image.new('RGBA', img.size, (0, 0, 0, 0))
    m = dc.contour_lisse(vis.astype(np.float32), 1.5)
    h, w = m.shape
    rgb = motif(w, graine) * dc.grain(h, w, 0.025)[:, :, None]
    d = dc.distance_bord(m, 10)
    rgb = rgb * (1 - 0.3 * ((d > 0) & (d <= 1.3)))[:, :, None]
    y, x = np.mgrid[0:h, 0:w]
    rgb = dc.poser(rgb, ((d > 4) & (d <= 5) & (((x + y) // 5) % 2 == 0)).astype(np.float32), FIL, 0.6)
    return dc.vers_image(rgb, m)


def main():
    args = sys.argv[1:]
    apercus = None
    if '--apercus' in args:
        i = args.index('--apercus'); apercus = Path(args[i + 1]); del args[i:i + 2]
    for n, chemin in enumerate(args):
        j, B = rp.lire(chemin)
        vues = [B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in j['bufferViews']]
        for img in j['images']:
            vue = vues[img['bufferView']]
            if len(vue) < 1000:
                continue
            neuf = imprime(Image.open(io.BytesIO(vue)), 7)
            t = io.BytesIO()
            neuf.quantize(256, method=Image.Quantize.FASTOCTREE).save(t, 'PNG', optimize=True)
            vues[img['bufferView']] = t.getvalue()
            img['mimeType'] = 'image/png'
            if apercus:
                neuf.save(apercus / f"{Path(chemin).stem}-{img.get('name')}.png")
        rp.ecrire(chemin, j, vues)
        print(Path(chemin).name, 'redessiné')


if __name__ == '__main__':
    main()
