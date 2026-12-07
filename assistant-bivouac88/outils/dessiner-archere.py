#!/usr/bin/env python3
"""Tenue 9 « archère des bois (combat) » : tout redessiné à 100 %.
De l'original on ne garde que la forme visible et le découpage des pièces
(où sont les plaques, les sangles, les boucles) ; tout le reste est peint
ici, dans les tons de l'elfe des bois :
- combinaison en toile vert forêt, plaques en cuir brun repoussé, coutures
  dorées, rivets de laiton, feuille de chêne gravée sur la plaque de poitrine ;
- harnais et sacoches en cuir brun, boucles et anneaux en laiton, filets
  pleins percés de petits trous ;
- sandales de cuir, ruban vert mousse ;
- lunettes : monture bois brun doré, verres ambre.
Textures ramenées à 1024 px max, palette 256 couleurs.

Usage : python3 dessiner-archere.py dossier   (réécrit archere-*.vrm)
"""
import io, sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from importlib.machinery import SourceFileLoader
from pathlib import Path

ICI = Path(__file__).parent
rp = SourceFileLoader('rp', str(ICI / 'recolorer-piece.py')).load_module()
dc = SourceFileLoader('dc', str(ICI / 'dessiner-robe-capuche.py')).load_module()

TAILLE = 1024
rng = np.random.default_rng(99)
TOILE = (46, 62, 42)          # toile vert forêt
CUIR = (112, 76, 48)          # cuir brun des plaques
CUIR_SOMBRE = (72, 48, 32)
SANGLE = (92, 62, 40)
LAITON = (196, 156, 72)
LAITON_CLAIR = (236, 206, 140)
TRAIT = (30, 22, 16)


def ouvrir(img):
    img = img.convert('RGBA')
    if max(img.size) > TAILLE:
        s = TAILLE / max(img.size)
        img = img.resize((int(img.size[0] * s), int(img.size[1] * s)), Image.LANCZOS)
    return np.array(img).astype(np.float32) / 255


def flou(x, r):
    return np.array(Image.fromarray(x.astype(np.float32)).filter(ImageFilter.BoxBlur(r))) if False else \
        np.array(Image.fromarray((np.clip(x, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32) / 255


def lisser_zone(z, r=2.0):
    return (flou(z.astype(np.float32), r) > 0.5)


def bords(zone):
    """Pixels de la zone qui touchent une autre zone (trait de découpe)."""
    z = zone.astype(np.uint8) * 255
    mini = np.array(Image.fromarray(z).filter(ImageFilter.MinFilter(3))) > 0
    return zone & ~mini


def interieur(zone, k):
    z = Image.fromarray(zone.astype(np.uint8) * 255)
    for _ in range(k):
        z = z.filter(ImageFilter.MinFilter(3))
    return np.array(z) > 0


def couture(zone, recul, pas=6):
    """Pointillé doré à `recul` px à l'intérieur du bord de la zone."""
    a = interieur(zone, recul)
    ligne = a & ~interieur(a, 1)
    h, w = zone.shape
    y, x = np.mgrid[0:h, 0:w]
    return ligne & (((x + y) // (pas // 2)) % 2 == 0)


def rivets(zone, recul, pas, calque, rayon=2.6):
    """Rivets de laiton posés régulièrement le long du bord intérieur."""
    a = interieur(zone, recul)
    ligne = a & ~interieur(a, 1)
    ys, xs = np.nonzero(ligne)
    if not len(xs):
        return
    d = ImageDraw.Draw(calque)
    pris = []
    ordre = rng.permutation(len(xs))
    for i in ordre:
        x, y = xs[i], ys[i]
        if any((x - px) ** 2 + (y - py) ** 2 < pas * pas for px, py in pris):
            continue
        pris.append((x, y))
        if len(pris) > 400:
            break
    S = 3
    for x, y in pris:
        d.ellipse([(x - rayon) * S, (y - rayon) * S, (x + rayon) * S, (y + rayon) * S], fill=LAITON + (255,))
        d.ellipse([(x - rayon * 0.4 - 0.6) * S, (y - rayon * 0.4 - 0.6) * S, (x - 0.3) * S, (y - 0.3) * S], fill=LAITON_CLAIR + (255,))


def composants(zone, mini=40):
    """Morceaux séparés d'une zone (étiquetage simple, 4-voisins)."""
    h, w = zone.shape
    lab = np.zeros((h, w), np.int32)
    n = 0
    sizes = []
    for y0, x0 in zip(*np.nonzero(zone)):
        if lab[y0, x0]:
            continue
        n += 1
        pile = [(y0, x0)]
        lab[y0, x0] = n
        k = 0
        while pile:
            y, x = pile.pop()
            k += 1
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                yy, xx = y + dy, x + dx
                if 0 <= yy < h and 0 <= xx < w and zone[yy, xx] and not lab[yy, xx]:
                    lab[yy, xx] = n
                    pile.append((yy, xx))
        sizes.append(k)
    return lab, sizes


def sans_miettes(zone, mini):
    """Retire les petits morceaux d'une zone et bouche ses petits trous."""
    lab, t = composants(zone)
    garde = np.zeros(len(t) + 1, bool)
    garde[1:] = np.array(t) >= mini
    zone = garde[lab] & zone
    lab, t = composants(~zone)
    trou = np.zeros(len(t) + 1, bool)
    trou[1:] = np.array(t) < mini
    return zone | (trou[lab] & ~zone)


def cuir_repousse(h, w, base, force=0.07):
    """Cuir : grain fin + marbrure lente."""
    g = dc.grain(h, w, force)
    lent = rng.normal(0, 1, (h // 48 + 2, w // 48 + 2)).astype(np.float32)
    lent = np.array(Image.fromarray(lent).resize((w, h), Image.BICUBIC))
    return np.clip(dc.hexa(base)[None, None, :] * (g * (1 + 0.025 * lent))[:, :, None], 0, 1)


def feuille_chene(calque, cx, cy, taille, angle, couleur, nervure):
    """Feuille de chêne gravée (lobes arrondis), en surimpression."""
    d = ImageDraw.Draw(calque)
    pts = []
    for t in np.linspace(0, 1, 120):
        lobe = 0.62 + 0.38 * abs(math.sin(t * math.pi * 4.5))
        r = math.sin(t * math.pi) ** 0.8 * taille * 0.36 * lobe
        pts.append((t * taille - taille / 2, r))
    pts += [(x, -y) for x, y in reversed(pts)]
    ca, sa = math.cos(angle), math.sin(angle)
    poly = [(cx + x * ca - y * sa, cy + x * sa + y * ca) for x, y in pts]
    d.polygon(poly, fill=couleur)
    a0 = (cx - taille * 0.62 * ca, cy - taille * 0.62 * sa)
    a1 = (cx + taille * 0.45 * ca, cy + taille * 0.45 * sa)
    d.line([a0, a1], fill=nervure, width=max(2, int(taille / 40)))
    for k in range(1, 5):
        t = -0.35 + k * 0.17
        px, py = cx + t * taille * ca, cy + t * taille * sa
        for s in (1, -1):
            qx = px + (0.18 * taille) * (ca * 0.6 - s * sa * 0.8)
            qy = py + (0.18 * taille) * (sa * 0.6 + s * ca * 0.8)
            d.line([(px, py), (qx, qy)], fill=nervure, width=max(1, int(taille / 70)))


def poser_calque(rgb, calque, m=None):
    c = np.array(calque.resize((rgb.shape[1], rgb.shape[0]), Image.LANCZOS)).astype(np.float32) / 255
    a = c[:, :, 3:4] if m is None else c[:, :, 3:4] * m[:, :, None]
    return rgb * (1 - a) + c[:, :, :3] * a


def armure(a):
    """Combinaison : toile vert forêt + plaques de cuir (repérées là où
    l'original avait ses plaques plus claires)."""
    h, w = a.shape[:2]
    m = dc.contour_lisse((a[:, :, 3] > 0.5).astype(np.float32), 1.2) > 0.5
    L = flou(a[:, :, :3].mean(axis=2), 3)
    plaque = lisser_zone(flou(((L > 0.185) & m).astype(np.float32), 4) > 0.5, 5) & m
    plaque = sans_miettes(plaque, 500)
    plaque = lisser_zone(plaque, 3) & m
    rgb = dc.remplir(m.astype(np.float32), TOILE, 0.07)
    cuir = cuir_repousse(h, w, CUIR)
    # ombré doux vers les bords de chaque plaque (cuir bombé)
    dp = dc.distance_bord(plaque.astype(np.float32), 10)
    bombe = (0.78 + 0.22 * np.clip(dp / 10, 0, 1))[:, :, None]
    rgb = np.where(plaque[:, :, None], cuir * bombe, rgb)
    # traits de découpe, coutures, rivets
    tr = bords(plaque) | bords(m)
    rgb = dc.poser(rgb, tr.astype(np.float32), TRAIT, 0.85)
    rgb = dc.poser(rgb, couture(plaque, 4).astype(np.float32), LAITON, 0.8)
    rgb = dc.poser(rgb, couture(m & ~plaque, 3, 8).astype(np.float32), (88, 110, 74), 0.6)
    S = 3
    cal = Image.new('RGBA', (w * S, h * S), (0, 0, 0, 0))
    rivets(plaque, 9, 34, cal)
    # feuille de chêne gravée sur la plaque de poitrine (la plus centrale en haut)
    lab, tailles = composants(plaque[:h // 2])
    meilleur, score = None, 1e9
    for k, t in enumerate(tailles, 1):
        if t < 600:
            continue
        ys, xs = np.nonzero(lab == k)
        sc = abs(xs.mean() - w / 2)
        if sc < score:
            score, meilleur = sc, (xs.mean(), ys.mean(), min(np.ptp(xs), np.ptp(ys)))
    if meilleur and score < w * 0.06:
        cx, cy, t = meilleur
        feuille_chene(cal, cx * S, cy * S, t * 0.45 * S, -math.pi / 2, (96, 64, 40, 150), (170, 128, 80, 200))
    rgb = poser_calque(rgb, cal, m.astype(np.float32))
    return dc.vers_image(rgb, m.astype(np.float32))


def harnais(a):
    """Harnais et sacoches : cuir brun, boucles et anneaux en laiton (là où
    l'original avait son métal clair), filets bouchés et percés de trous."""
    h, w = a.shape[:2]
    m = dc.contour_lisse((flou((a[:, :, 3] > 0.5).astype(np.float32), 2.5) > 0.35).astype(np.float32), 1.2) > 0.5
    L = flou(a[:, :, :3].mean(axis=2), 1.5)
    filet = m & ~(a[:, :, 3] > 0.5)
    filet = lisser_zone(flou(filet.astype(np.float32), 4) > 0.2, 2) & m
    metal = lisser_zone((L > 0.36) & m & ~filet, 1.2)
    lab, t = composants(metal)
    petit = np.zeros(len(t) + 1, bool)
    petit[1:] = (np.array(t) >= 6) & (np.array(t) <= 160)
    metal = petit[lab] & metal
    sombre = lisser_zone((L < 0.2) & m & ~filet, 2)
    rgb = cuir_repousse(h, w, SANGLE, 0.06)
    rgb = np.where(sombre[:, :, None], cuir_repousse(h, w, CUIR_SOMBRE, 0.05), rgb)
    rgb = np.where(filet[:, :, None], dc.remplir(m.astype(np.float32), (58, 44, 30), 0.04), rgb)
    y, x = np.mgrid[0:h, 0:w]
    trous = filet & (((x % 7) - 3) ** 2 + (((y + 3 * ((x // 7) % 2)) % 7) - 3) ** 2 < 3)
    rgb = dc.poser(rgb, trous.astype(np.float32), (24, 18, 12), 0.9)
    dm = dc.distance_bord(metal.astype(np.float32), 3)
    laiton = dc.hexa(LAITON)[None, None, :] * (0.8 + 0.2 * np.clip(dm / 3, 0, 1))[:, :, None]
    rgb = np.where(metal[:, :, None], laiton, rgb)
    tr = bords(m) | bords(metal) | bords(sombre)
    rgb = dc.poser(rgb, tr.astype(np.float32), TRAIT, 0.8)
    rgb = dc.poser(rgb, couture(m & ~metal & ~filet, 3).astype(np.float32), LAITON, 0.7)
    return dc.vers_image(rgb, m.astype(np.float32))


def sandale(a):
    h, w = a.shape[:2]
    m = dc.contour_lisse((a[:, :, 3] > 0.5).astype(np.float32), 1) > 0.5
    L = a[:, :, :3].mean(axis=2)
    rgb = cuir_repousse(h, w, CUIR_SOMBRE, 0.06)
    rgb = rgb * (0.9 + 0.3 * np.clip(L - L[m].mean(), 0, 0.4))[:, :, None]
    rgb = dc.poser(rgb, bords(m).astype(np.float32), TRAIT, 0.8)
    rgb = dc.poser(rgb, couture(m, 3).astype(np.float32), LAITON, 0.6)
    return dc.vers_image(rgb, m.astype(np.float32))


def ruban(a):
    """Rubans (violets à l'origine) → vert mousse ; bande grise → cuir."""
    h, w = a.shape[:2]
    m = dc.contour_lisse((a[:, :, 3] > 0.5).astype(np.float32), 1) > 0.5
    sat = a[:, :, :3].max(2) - a[:, :, :3].min(2)
    vert = lisser_zone((sat > 0.08) & m, 1.5)
    rgb = np.where(vert[:, :, None], dc.remplir(m.astype(np.float32), (74, 140, 92), 0.05),
                   cuir_repousse(h, w, SANGLE, 0.05))
    rgb = dc.poser(rgb, bords(m).astype(np.float32), TRAIT, 0.6)
    return dc.vers_image(rgb, m.astype(np.float32))


def monture(a):
    m = dc.contour_lisse((a[:, :, 3] > 0.5).astype(np.float32), 0.8)
    return dc.vers_image(dc.remplir(np.ones_like(m), (140, 100, 56), 0.05), m)


def verre(a):
    """Verre de lunettes de protection : ambre, bord de cuir sombre."""
    h, w = a.shape[:2]
    m = dc.contour_lisse((a[:, :, 3] > 0.5).astype(np.float32), 1.5) > 0.5
    y, x = np.mgrid[0:h, 0:w]
    rgb = dc.remplir(m.astype(np.float32), (214, 150, 60), 0.02)
    reflet = np.clip(1 - np.abs((x - y * 0.6) / w - 0.35) * 8, 0, 1) * 0.35
    rgb = rgb * (1 - reflet[:, :, None]) + reflet[:, :, None]
    d = dc.distance_bord(m.astype(np.float32), 10)
    rgb = dc.poser(rgb, ((d > 0) & (d <= 8)).astype(np.float32), CUIR_SOMBRE, 1)
    rgb = dc.poser(rgb, ((d > 0) & (d <= 1.3)).astype(np.float32), TRAIT, 1)
    return dc.vers_image(rgb, m.astype(np.float32))


def glasses(nom, a):
    if nom == '_13':
        return monture(a)
    if nom == '_15':
        return verre(a)
    return None   # _14, _16 : reflets standard de VRoid


PIECES = {
    'archere-onepiece.vrm': lambda nom, a: armure(a),
    'archere-tops.vrm': lambda nom, a: harnais(a),
    'archere-shoes.vrm': lambda nom, a: sandale(a),
    'archere-shoes-2.vrm': lambda nom, a: ruban(a),
    'archere-glasses.vrm': glasses,
}

if __name__ == '__main__':
    dossier = Path(sys.argv[1])
    sortie = Path(sys.argv[2]) if len(sys.argv) > 2 else None
    for fichier, dessin in PIECES.items():
        chemin = dossier / fichier
        j, B = rp.lire(str(chemin))
        vues = [B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in j['bufferViews']]
        for img in j['images']:
            vue = vues[img['bufferView']]
            if len(vue) < 1000:
                continue
            neuf = dessin(img.get('name'), ouvrir(Image.open(io.BytesIO(vue))))
            if neuf is None:
                continue
            if sortie:
                neuf.save(sortie / f"{chemin.stem}-{img['name']}.png")
            t = io.BytesIO()
            neuf.quantize(256, method=Image.Quantize.FASTOCTREE).save(t, 'PNG', optimize=True)
            vues[img['bufferView']] = t.getvalue()
            img['mimeType'] = 'image/png'
        rp.ecrire(str(chemin), j, vues)
        print(fichier, 'redessiné')
