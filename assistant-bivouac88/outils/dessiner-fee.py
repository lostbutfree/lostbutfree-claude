#!/usr/bin/env python3
"""Tenue 8 « robe de fée » : tout redessiné à 100 %, dans les couleurs de
l'elfe des bois (Tito ajuste ensuite les teintes avec le nuancier).
- corsage vert mousse, liseré doré et liane brodée ;
- jupons en voile sauge (plis maison, ourlet parchemin), nœuds crème ;
- bijoux en bandes dorées, ruban vert à petites feuilles ;
- chapeau de paille façon manga (clin d'œil Mugiwara), ruban rouge ;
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


def cartes_3d(j, B, w, h):
    """Rastérise le maillage dans l'espace UV : pour chaque texel, hauteur y,
    rayon r et angle autour de l'axe du chapeau (interpolés comme le fera le
    GPU, donc des bords parfaitement droits une fois posés)."""
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]
        n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
        dt = {5126: np.float32, 5123: np.uint16, 5125: np.uint32, 5121: np.uint8}[a['componentType']]
        o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        r = np.frombuffer(B, dt, a['count'] * n, o)
        return r.reshape(-1, n) if n > 1 else r
    p = j['meshes'][0]['primitives'][0]
    P = acc(p['attributes']['POSITION']).astype(np.float64)
    UV = acc(p['attributes']['TEXCOORD_0']).astype(np.float64) * [w, h]
    I = acc(p['indices']).reshape(-1, 3)
    c = P[:, [0, 2]].mean(0)
    att = np.stack([P[:, 1], np.hypot(P[:, 0] - c[0], P[:, 2] - c[1]),
                    np.cos(np.arctan2(P[:, 2] - c[1], P[:, 0] - c[0])),
                    np.sin(np.arctan2(P[:, 2] - c[1], P[:, 0] - c[0]))], 1)
    out = np.full((h, w, 4), np.nan)
    for t in I:
        q = UV[t]
        x0, y0 = np.floor(q.min(0)).astype(int) - 1
        x1, y1 = np.ceil(q.max(0)).astype(int) + 1
        x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, w - 1), min(y1, h - 1)
        if x1 < x0 or y1 < y0:
            continue
        yy, xx = np.mgrid[y0:y1 + 1, x0:x1 + 1] + 0.5
        (ax, ay), (bx, by), (cx, cy) = q
        d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
        if abs(d) < 1e-9:
            continue
        l1 = ((by - cy) * (xx - cx) + (cx - bx) * (yy - cy)) / d
        l2 = ((cy - ay) * (xx - cx) + (ax - cx) * (yy - cy)) / d
        l3 = 1 - l1 - l2
        dedans = (l1 >= -0.02) & (l2 >= -0.02) & (l3 >= -0.02)
        val = l1[..., None] * att[t[0]] + l2[..., None] * att[t[1]] + l3[..., None] * att[t[2]]
        zone = out[y0:y1 + 1, x0:x1 + 1]
        zone[dedans] = val[dedans]
    # bouche les marges (quelques texels) avec les voisins
    for _ in range(12):
        vide = np.isnan(out[..., 0])
        if not vide.any():
            break
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            v = np.roll(out, (dy, dx), (0, 1))
            m = vide & ~np.isnan(v[..., 0])
            out[m] = v[m]
            vide = np.isnan(out[..., 0])
    out[np.isnan(out)] = 0
    return out


MAILLAGE = {}


def paille(a):
    """Chapeau de paille façon manga (clin d'œil Mugiwara), dessiné au propre
    à partir de la forme 3D réelle du chapeau (texels → hauteur/rayon) :
    paille jaune franc, rangs de tresse en cercles nets, petits traits
    décalés, pli calotte/bord, bord cerné, ruban rouge bien droit sur le bas
    de la calotte. 1024 × 2048 pour des traits nets."""
    S = 2
    h, w = 1024 * S, 512 * S
    att = cartes_3d(MAILLAGE['j'], MAILLAGE['B'], w, h)
    y3, r3 = att[..., 0], att[..., 1]
    th = np.arctan2(att[..., 3], att[..., 2])
    ytop = np.nanmax(y3)
    # coordonnée de profil (m) : du sommet, on descend la calotte puis on file sur le bord
    prof = r3 + (ytop - y3)
    PAILLE = np.array((240, 200, 100), np.float32)
    TRAIT = np.array((150, 102, 40), np.float32)
    ROUGE = np.array((196, 40, 36), np.float32)
    SOMBRE = np.array((90, 18, 18), np.float32)
    px = 1 / (0.31 / 250 / S)          # texels par mètre, à peu près

    def trait(dist_m, epais_px):
        return np.clip(epais_px - np.abs(dist_m) * px, 0, 1)[..., None]

    rgb = np.ones((h, w, 3), np.float32) * PAILLE
    dessous = (np.mgrid[0:h, 0:w][0] > 555 * S)
    rgb *= np.where(dessous, 0.86, 1.0)[..., None]
    rgb *= (1.03 - 0.05 * np.clip(prof / 0.15, 0, 1))[..., None]
    pas = 0.0105
    rang = np.floor(prof / pas)
    f = prof / pas - rang
    rgb = rgb * (1 - 0.5 * trait(np.minimum(f, 1 - f) * pas, 1.1)) + TRAIT * 0.5 * trait(np.minimum(f, 1 - f) * pas, 1.1)
    lg = 0.016
    arc = r3 * th / lg + 0.5 * (rang % 2)
    g = arc - np.floor(arc)
    tic = trait(np.minimum(g, 1 - g) * lg, 0.9) * 0.18 * ((f > 0.25) & (f < 0.75) & (r3 > 0.015))[..., None]
    rgb = rgb * (1 - tic) + TRAIT * tic
    # pli calotte / bord (là où le rayon cesse de croître : bas de calotte)
    y_pli = 1.632
    calotte = (y3 > y_pli) & (r3 < 0.135)
    pl = trait(y3 - y_pli, 2.2) * 0.8 * (r3 < 0.14)[..., None]
    rgb = rgb * (1 - pl) + TRAIT * 0.85 * pl
    # bord roulé + cerne
    rmax = np.nanmax(r3)
    rgb *= (1 - 0.16 * np.clip((r3 - (rmax - 0.014)) / 0.004, 0, 1))[..., None]
    ce = trait(r3 - (rmax - 0.002), 2.2) * 0.9
    rgb = rgb * (1 - ce) + TRAIT * 0.8 * ce
    # ruban rouge droit : bande en hauteur sur la calotte (dessus seulement)
    y_bas, y_haut = 1.640, 1.684
    ruban = (calotte & (y3 >= y_bas) & (y3 <= y_haut) & ~dessous)[..., None]
    rr = np.ones((h, w, 3), np.float32) * ROUGE
    rr *= (0.9 + 0.1 * np.clip((y3 - y_bas) / (y_haut - y_bas), 0, 1))[..., None]
    for b in (y_bas + 0.0012, y_haut - 0.0012):
        c = trait(y3 - b, 2.0) * 0.85
        rr = rr * (1 - c) + SOMBRE * c
    rgb = np.where(ruban, rr, rgb)
    # la bande cachée d'origine (en haut de l'image) : rouge aussi
    rgb[: 46 * S] = ROUGE
    return Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8), 'RGB').convert('RGBA')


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
        MAILLAGE.update(j=j, B=B)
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
