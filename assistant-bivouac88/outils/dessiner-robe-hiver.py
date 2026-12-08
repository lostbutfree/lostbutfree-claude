#!/usr/bin/env python3
"""Robe d'hiver de Niamh : la robe longue de druide, bleu nuit, brodée de
givre au lieu des lianes de feuilles. Dessin original.

- ourlet : fougères de givre qui montent du bas, comme sur une vitre gelée
- devant : un fil de givre du col à l'ourlet, ponctué de petits cristaux
- poignets : deux filets argentés et de petites fougères de givre

Gardé de la pièce d'origine : seulement l'endroit où le tissu est visible.
Usage : python3 dessiner-robe-hiver.py robe-longue-robe.vrm robe-longue-robe-hiver.vrm [apercu.png]
"""
import io, sys, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from importlib.machinery import SourceFileLoader
from pathlib import Path

ICI = Path(__file__).parent
rp = SourceFileLoader('rp', str(ICI / 'recolorer-piece.py')).load_module()
dc = SourceFileLoader('dc', str(ICI / 'dessiner-robe-capuche.py')).load_module()
dr = SourceFileLoader('dr', str(ICI / 'dessiner-robe-druide.py')).load_module()

NUIT = (44, 63, 99)            # bleu nuit 2C3F63
GIVRE = (226, 236, 244, 255)   # argent glacé
GIVRE_BLEU = (160, 196, 222, 255)
S = 4                          # suréchantillonnage
SX = 0.67                      # 1 px horizontal ≈ 1,5 px vertical sur la robe


class Dessin:
    def __init__(self):
        self.calque = Image.new('RGBA', (1024 * S, 1024 * S), (0, 0, 0, 0))
        self.halo = Image.new('RGBA', (1024 * S, 1024 * S), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.calque)
        self.h = ImageDraw.Draw(self.halo)

    def trait(self, a, b, ep, couleur=GIVRE):
        pa, pb = (a[0] * S, a[1] * S), (b[0] * S, b[1] * S)
        self.h.line([pa, pb], fill=GIVRE_BLEU, width=max(1, int((ep + 2.2) * S)))
        self.d.line([pa, pb], fill=couleur, width=max(1, int(ep * S)))

    def fougere(self, x, y, angle, long, ep, prof, rng):
        """Plume de givre : une tige qui se courbe un peu, des barbes
        serrées des deux côtés à ~60°, elles-mêmes barbelées (prof = niveaux),
        de plus en plus courtes vers la pointe."""
        pas = 2.2 if prof >= 2 else 1.8
        n = max(3, int(long / pas))
        courbe = rng.uniform(-0.3, 0.3)
        px, py = x, y
        for k in range(1, n + 1):
            t = k / n
            a = angle + courbe * t
            nx = x + math.cos(a) * long * t * SX
            ny = y + math.sin(a) * long * t
            self.trait((px, py), (nx, ny), ep * (1 - 0.55 * t))
            if prof > 0 and t > 0.08 and k % 2 == 0:
                lb = long * (0.30 if prof >= 2 else 0.36) * (1 - t) ** 0.7
                if lb > 2.2:
                    for cote in (-1, 1):
                        self.fougere(nx, ny, a + cote * rng.uniform(0.9, 1.15), lb * rng.uniform(0.8, 1.0), ep * 0.55, prof - 1, rng)
            px, py = nx, ny

    def cristal(self, x, y, r, ep=1.0):
        """Petit cristal à six branches fines, chacune avec deux barbes."""
        for i in range(6):
            a = -math.pi / 2 + i * math.pi / 3
            bx, by = x + math.cos(a) * r * SX, y + math.sin(a) * r
            self.trait((x, y), (bx, by), ep)
            for f in (0.55,):
                mx, my = x + math.cos(a) * r * f * SX, y + math.sin(a) * r * f
                for s in (-1, 1):
                    aa = a + s * 0.9
                    self.trait((mx, my), (mx + math.cos(aa) * r * 0.32 * SX, my + math.sin(aa) * r * 0.32), ep * 0.8)

    def ligne_h(self, y, x0, x1, ep):
        self.trait((x0, y), (x1, y), ep)

    def ligne_v(self, x, y0, y1, ep):
        self.trait((x, y0), (x, y1), ep)

    def calque_final(self):
        c = self.calque.resize((1024, 1024), Image.LANCZOS)
        h = self.halo.resize((1024, 1024), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.6))
        ha = np.asarray(h).astype(np.float32); ha[..., 3] *= 0.35
        return np.asarray(c).astype(np.float32), ha


def givre():
    D = Dessin()
    rng = random.Random(7)
    # ourlet : filet argenté au bord, fougères qui montent (u 200 à 825)
    X0, X1 = 200, 826
    D.ligne_h(998, X0, X1, 2.2)
    x = X0 + 10
    while x < X1 - 10:
        haut = rng.uniform(45, 95) * (1.3 if abs(x - 515) < 40 else 1)
        D.fougere(x, 996, -math.pi / 2 + rng.uniform(-0.55, 0.55), haut, 1.8, 2, rng)
        x += rng.uniform(26, 40)
    # devant : fil de givre du col à l'ourlet, cristaux de plus en plus serrés vers le bas
    # devant : un fil de givre du col à l'ourlet, barbelé de courtes plumes
    # qui s'allongent vers le bas, et quelques cristaux de part et d'autre
    D.ligne_v(515, 300, 905, 1.3)
    y = 312
    while y < 900:
        t = (y - 300) / 600
        lb = 7 + 9 * t
        for cote in (-1, 1):
            D.fougere(515, y, math.pi / 2 + cote * rng.uniform(0.95, 1.15), lb * rng.uniform(0.85, 1.0), 1.0, 1, rng)
        y += 9
    for i, y in enumerate([420, 560, 690, 800]):
        D.cristal(515 + (-1) ** i * 38, y, 7 + i, 1.0)
    # poignets
    for xa, sens in [(46, 1), (978, -1)]:
        D.ligne_v(xa, 4, 212, 1.8)
        D.ligne_v(xa + sens * 30, 4, 212, 1.2)
        yy = 14
        while yy < 206:
            D.fougere(xa + sens * 2, yy, 0 if sens > 0 else math.pi, 24, 1.2, 1, rng)
            yy += 22
    return D.calque_final()


def robe(img):
    a = np.array(img.convert('RGBA')).astype(np.float32) / 255
    m = dc.contour_lisse(a[:, :, 3], 1.5)
    h, w = m.shape
    rgb = dc.remplir(m, NUIT, 0.03) * dr.plis(h, w)[:, :, None]
    base = np.asarray(dc.vers_image(rgb, m)).astype(np.float32)
    cal, halo = givre()
    lum = base[..., :3].mean(-1)
    ref = np.percentile(lum[lum > 10], 90)
    mod = np.clip(lum / ref, 0.7, 1.1)[..., None]
    out = base[..., :3]
    ah = halo[..., 3:4] / 255
    out = out * (1 - ah) + halo[..., :3] * ah
    ac = cal[..., 3:4] / 255
    out = out * (1 - ac) + cal[..., :3] * mod * ac
    res = np.concatenate([np.clip(out, 0, 255), base[..., 3:4]], -1).astype(np.uint8)
    return Image.fromarray(res, 'RGBA').quantize(256, method=Image.Quantize.FASTOCTREE).convert('RGBA')


if __name__ == '__main__':
    j, B = rp.lire(sys.argv[1])
    vues = [B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in j['bufferViews']]
    for img in j['images']:
        if img.get('name') != '_16':
            continue
        neuf = robe(Image.open(io.BytesIO(vues[img['bufferView']])))
        t = io.BytesIO(); neuf.save(t, 'PNG', optimize=True)
        vues[img['bufferView']] = t.getvalue(); img['mimeType'] = 'image/png'
        if len(sys.argv) > 3:
            neuf.save(sys.argv[3])
    rp.ecrire(sys.argv[2], j, vues)
    print(sys.argv[2], 'dessinée')
