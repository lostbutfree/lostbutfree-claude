"""Brode des motifs de feuilles sur la texture de la robe de druide
(liane dorée devant, frise d'ourlet, poignets). Dessin original.

Usage : python3 broder-robe-druide.py base.png sortie.png
"""
import math, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

S = 4  # suréchantillonnage
src = Image.open(sys.argv[1]).convert('RGBA')
W = 1024 * S
calque = Image.new('RGBA', (W, W), (0, 0, 0, 0))
d = ImageDraw.Draw(calque)

OR = (214, 170, 84, 255)      # fil doré
SOMBRE = (70, 52, 38, 255)     # écorce, contour
SX = 0.67                      # la texture est étirée : 1 px horizontal ≈ 1,5 px vertical sur la robe


def p(x, y):
    return (x * S, y * S)


def feuille(cx, cy, long, angle, larg=0.38, couleur=OR):
    """Feuille en amande, angle en radians (0 = vers la droite), compensée en largeur."""
    pts = []
    for k in range(0, 41):
        t = k / 40
        r = math.sin(math.pi * t) ** 0.9 * larg * long
        pts.append((t * long, r))
    pts += [(x, -y) for x, y in reversed(pts)]
    ca, sa = math.cos(angle), math.sin(angle)
    def tr(x, y):
        X = x * ca - y * sa
        Y = x * sa + y * ca
        return p(cx + X * SX, cy + Y)
    poly = [tr(x, y) for x, y in pts]
    d.polygon(poly, fill=couleur, outline=SOMBRE, width=int(0.9 * S))
    d.line([tr(0, 0), tr(long * 0.85, 0)], fill=SOMBRE, width=int(0.8 * S))


def ligne_h(y, x0, x1, ep=2.2, couleur=OR):
    d.line([p(x0, y), p(x1, y)], fill=SOMBRE, width=int((ep + 1.4) * S))
    d.line([p(x0, y), p(x1, y)], fill=couleur, width=int(ep * S))


def ligne_v(x, y0, y1, ep=2.2, couleur=OR):
    d.line([p(x, y0), p(x, y1)], fill=SOMBRE, width=int((ep + 1.4) * S))
    d.line([p(x, y0), p(x, y1)], fill=couleur, width=int(ep * S))


def tige_ondulee_h(y, x0, x1, amp, periode, feuilles=True):
    """Liane horizontale ondulée avec une feuille à chaque bosse."""
    pts = [(x, y + amp * math.sin((x - x0) / periode * 2 * math.pi)) for x in np.arange(x0, x1, 0.5)]
    d.line([p(*q) for q in pts], fill=SOMBRE, width=int(3.0 * S))
    d.line([p(*q) for q in pts], fill=OR, width=int(1.8 * S))
    if feuilles:
        n = int((x1 - x0) / (periode / 2))
        for i in range(n):
            x = x0 + periode / 4 + i * periode / 2
            haut = i % 2 == 0
            yy = y + amp * math.sin((x - x0) / periode * 2 * math.pi)
            feuille(x, yy, 22, -math.pi / 2 - 0.5 if haut else math.pi / 2 + 0.5)


def tige_ondulee_v(x, y0, y1, amp, periode, taille=20):
    pts = [(x + amp * math.sin((y - y0) / periode * 2 * math.pi), y) for y in np.arange(y0, y1, 0.5)]
    d.line([p(*q) for q in pts], fill=SOMBRE, width=int(3.0 * S))
    d.line([p(*q) for q in pts], fill=OR, width=int(1.8 * S))
    n = int((y1 - y0) / (periode / 2))
    for i in range(n):
        y = y0 + periode / 4 + i * periode / 2
        xx = x + amp * math.sin((y - y0) / periode * 2 * math.pi)
        droite = i % 2 == 0
        # feuilles qui montent en s'écartant de la tige
        feuille(xx, y, taille, (-0.55 if droite else math.pi + 0.55))


# --- Ourlet : deux filets + liane de feuilles (tout le tour, u 200 à 825) ---
X0, X1 = 200, 826
ligne_h(996, X0, X1, 2.6)
ligne_h(936, X0, X1, 1.8)
tige_ondulee_h(966, X0, X1, 9, 62)

# --- Poignets (les manches vont vers le bord gauche et le bord droit) ---
for xa, xb, sens in [(46, 30, 1), (978, 994, -1)]:
    ligne_v(xa, 4, 212, 2.2)
    ligne_v(xa + sens * 30, 4, 212, 1.6)
    for k in range(6):
        y = 20 + k * 34
        feuille(xa + sens * 15, y, 18, -math.pi / 2)

# --- Devant : liane qui descend du col jusqu'à l'ourlet ---
tige_ondulee_v(515, 300, 925, 7, 70, 20)

calque = calque.resize((1024, 1024), Image.LANCZOS)

# Le motif garde le relief du tissu (plis, ombres) : on le module par la luminance d'origine
base = np.asarray(src).astype(np.float32)
lum = base[..., :3].mean(-1)
ref = np.percentile(lum[lum > 20], 90)
mod = np.clip(lum / ref, 0.55, 1.08)[..., None]
cal = np.asarray(calque).astype(np.float32)
a = cal[..., 3:4] / 255
rgb = base[..., :3] * (1 - a) + cal[..., :3] * mod * a
out = np.concatenate([np.clip(rgb, 0, 255), base[..., 3:4]], -1).astype(np.uint8)
Image.fromarray(out, 'RGBA').save(sys.argv[2])
