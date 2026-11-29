# Fabrique les icônes de l'écran d'accueil à partir du logo (nécessite Pillow).
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

DOSSIER = Path(__file__).resolve().parent.parent / 'icons'
OR = (230, 189, 92)
BARRES = [[(52, 10), (320, 10), (308, 38), (40, 38)],
          [(32, 56), (250, 56), (238, 84), (20, 84)],
          [(12, 102), (300, 102), (288, 130), (0, 130)]]
TRAITS = [[(270, 70), (326, 70)], [(295, 150), (326, 150)]]


def icone(taille, largeur_logo):
    t = 1024
    fond = Image.new('RGB', (t, t), (10, 15, 22))
    lueur = Image.new('L', (t, t), 0)
    ImageDraw.Draw(lueur).ellipse((t * .12, t * .12, t * .88, t * .88), fill=75)
    lueur = lueur.filter(ImageFilter.GaussianBlur(t * .13))
    fond = Image.composite(Image.new('RGB', (t, t), (35, 120, 150)), fond, lueur)
    e = t * largeur_logo / 326
    dx, dy = (t - 326 * e) / 2, (t - 150 * e) / 2
    p = lambda pts: [(dx + x * e, dy + (y - 5) * e) for x, y in pts]
    halo = Image.new('RGBA', (t, t), (0, 0, 0, 0))
    for b in BARRES:
        ImageDraw.Draw(halo).polygon(p(b), fill=OR + (150,))
    fond.paste(halo.filter(ImageFilter.GaussianBlur(t * .025)), (0, 0), halo.filter(ImageFilter.GaussianBlur(t * .025)))
    # Dégradé métal appliqué aux barres
    degrade = Image.new('RGB', (t, t))
    d = ImageDraw.Draw(degrade)
    haut, bas = dy, dy + 140 * e
    for y in range(t):
        k = min(1, max(0, (y - haut) / (bas - haut)))
        d.line([(0, y), (t, y)], fill=tuple(round(a + (b - a) * k) for a, b in zip((255, 231, 166), (190, 144, 48))))
    masque = Image.new('L', (t, t), 0)
    m = ImageDraw.Draw(masque)
    for b in BARRES:
        m.polygon(p(b), fill=255)
    for tr in TRAITS:
        m.line(p(tr), fill=255, width=round(5 * e))
    fond.paste(degrade, (0, 0), masque)
    return fond.resize((taille, taille), Image.LANCZOS)


DOSSIER.mkdir(exist_ok=True)
for nom, taille, largeur in [('icone-180', 180, .72), ('icone-192', 192, .72), ('icone-512', 512, .72), ('icone-maskable-512', 512, .56)]:
    icone(taille, largeur).save(DOSSIER / f'{nom}.png', optimize=True)
