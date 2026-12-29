"""Ilustrasi sampul POTRET A4 (obe/sampul-p.jpg): bagian atas polos untuk teks, gambar di tengah-bawah.
Turunan dari sampul_ilustrasi.py. Ilustrasi sampul Laporan Evaluasi CPL & CPMK Prodi (obe/sampul.jpg).
Tema umum (jaring CPL, grafik naik, toga, buku, daun tropis) agar cocok untuk prodi mana pun."""
import math, os, random
from PIL import Image, ImageDraw, ImageFilter
S = 2; W, H = 1470 * S, 2079 * S
random.seed(7)
im = Image.new('RGB', (W, H)); d = ImageDraw.Draw(im)
A, B = (17, 64, 34), (12, 92, 78)
for y in range(H):
    k = y / H; d.line((0, y, W, y), fill=tuple(int(A[i] * (1 - k) + B[i] * k) for i in range(3)))
lay = Image.new('RGBA', (W, H), (0, 0, 0, 0)); L = ImageDraw.Draw(lay)
# grid heksagon samar
r = 70 * S
for j in range(-1, int(H / (r * 1.5)) + 2):
    for i in range(-1, int(W / (r * 1.732)) + 2):
        cx = i * r * 1.732 + (j % 2) * r * .866; cy = j * r * 1.5
        pts = [(cx + r * math.cos(math.radians(60 * t + 30)), cy + r * math.sin(math.radians(60 * t + 30))) for t in range(6)]
        L.polygon(pts, outline=(255, 255, 255, 14), width=2 * S)
# cahaya
g = Image.new('L', (W, H), 0); ImageDraw.Draw(g).ellipse((W * .25, H * .45, W * 1.1, H * .85), fill=110)
g = g.filter(ImageFilter.GaussianBlur(160 * S))
im = Image.composite(Image.new('RGB', (W, H), (70, 150, 95)), im, g)
im = im.convert('RGBA'); im.alpha_composite(lay); lay = Image.new('RGBA', (W, H), (0, 0, 0, 0)); L = ImageDraw.Draw(lay)
# jaring laba-laba CPL
cx, cy, R = W * .68, H * .62, 330 * S; n = 8
ax = [(math.cos(math.radians(-90 + 360 / n * i)), math.sin(math.radians(-90 + 360 / n * i))) for i in range(n)]
for lv in (.25, .5, .75, 1):
    L.polygon([(cx + R * lv * a, cy + R * lv * b) for a, b in ax], outline=(255, 255, 255, 70), width=3 * S)
for a, b in ax: L.line((cx, cy, cx + R * a, cy + R * b), fill=(255, 255, 255, 60), width=3 * S)
val = [.86, .72, .9, .66, .8, .74, .88, .78]
P = [(cx + R * v * a, cy + R * v * b) for v, (a, b) in zip(val, ax)]
L.polygon(P, fill=(242, 183, 5, 95), outline=(242, 183, 5, 255), width=7 * S)
for x, y in P: L.ellipse((x - 16 * S, y - 16 * S, x + 16 * S, y + 16 * S), fill=(255, 255, 255, 255), outline=(242, 183, 5, 255), width=6 * S)
# grafik batang naik
bx, by, bw = W * .07, H * .855, 95 * S
for i, h in enumerate((.16, .24, .3, .4, .5)):
    x0 = bx + i * (bw + 30 * S); L.rounded_rectangle((x0, by - h * H * .4, x0 + bw, by), radius=18 * S, fill=(255, 255, 255, 40 + i * 25))
pts = [(bx + i * (bw + 30 * S) + bw / 2, by - h * H * .4 - 50 * S) for i, h in enumerate((.16, .24, .3, .4, .5))]
L.line(pts, fill=(242, 183, 5, 255), width=9 * S, joint='curve')
x, y = pts[-1]; L.polygon([(x + 50 * S, y - 40 * S), (x - 10 * S, y - 50 * S), (x + 30 * S, y + 20 * S)], fill=(242, 183, 5, 255))
for x, y in pts: L.ellipse((x - 14 * S, y - 14 * S, x + 14 * S, y + 14 * S), fill=(242, 183, 5, 255))
# toga
tx, ty, ts = W * .2, H * .54, 130 * S
L.polygon([(tx - ts, ty), (tx, ty - ts * .45), (tx + ts, ty), (tx, ty + ts * .45)], fill=(255, 255, 255, 235))
L.polygon([(tx - ts * .55, ty + ts * .2), (tx + ts * .55, ty + ts * .2), (tx + ts * .55, ty + ts * .6), (tx, ty + ts * .8), (tx - ts * .55, ty + ts * .6)], fill=(255, 255, 255, 200))
L.line((tx + ts * .7, ty + ts * .05, tx + ts * .7, ty + ts * .6), fill=(242, 183, 5, 255), width=8 * S)
L.ellipse((tx + ts * .7 - 18 * S, ty + ts * .6 - 6 * S, tx + ts * .7 + 18 * S, ty + ts * .6 + 30 * S), fill=(242, 183, 5, 255))
# buku terbuka
kx, ky, kw = W * .7, H * .815, 210 * S
for sg in (-1, 1):
    L.polygon([(kx, ky - 40 * S), (kx + sg * kw, ky - 90 * S), (kx + sg * kw, ky + 60 * S), (kx, ky + 110 * S)], fill=(255, 255, 255, 220))
    for t in range(4):
        yy = ky - 30 * S + t * 32 * S; L.line((kx + sg * 40 * S, yy + 8 * S * t / 3, kx + sg * (kw - 40 * S), yy - 34 * S + 8 * S * t / 3), fill=(31, 94, 42, 120), width=5 * S)
L.line((kx, ky - 40 * S, kx, ky + 110 * S), fill=(31, 94, 42, 200), width=5 * S)
# daun tropis di tepi
def daun(x, y, sz, ang, col):
    pts = []
    for t in range(0, 181, 6):
        a = math.radians(t); w = math.sin(a) * sz * .32
        pts.append((t / 180 * sz, -w))
    for t in range(180, -1, -6):
        a = math.radians(t); w = math.sin(a) * sz * .32
        pts.append((t / 180 * sz, w))
    ca, sa = math.cos(math.radians(ang)), math.sin(math.radians(ang))
    L.polygon([(x + px * ca - py * sa, y + px * sa + py * ca) for px, py in pts], fill=col)
    L.line((x, y, x + sz * ca, y + sz * sa), fill=(255, 255, 255, 60), width=4 * S)
for x, y, sz, ang in ((W * 1.0, H * .0, 380, 135), (W * 1.02, H * .44, 360, 195), (W * -.02, H * .66, 300, -25), (W * .98, H * .9, 320, 215)):
    daun(x, y, sz * S, ang, (95, 170, 90, 150))
for _ in range(40):
    x, y, rr = random.uniform(0, W), random.uniform(0, H), random.uniform(3, 8) * S
    L.ellipse((x - rr, y - rr, x + rr, y + rr), fill=(242, 214, 120, random.randint(60, 160)))
im.alpha_composite(lay)
im = im.convert('RGB').resize((W // S, H // S), Image.LANCZOS)
out = os.path.join(os.path.dirname(__file__), '..', 'obe', 'sampul-p.jpg'); im.save(out, quality=84, optimize=True)
print(out, os.path.getsize(out))
