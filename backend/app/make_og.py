"""Generates the default share image (og-default.jpg) at build time."""
import sys
from PIL import Image, ImageDraw, ImageFont

W, H = 1200, 630
GRAPHITE, ORANGE = (84, 84, 90), (240, 126, 26)


def font(size, bold=False):
    for name in (["DejaVuSans-Bold.ttf"] if bold else ["DejaVuSans.ttf"]):
        try:
            return ImageFont.truetype(f"/usr/share/fonts/truetype/dejavu/{name}", size)
        except OSError:
            pass
    return ImageFont.load_default(size)


img = Image.new("RGB", (W, H), (43, 43, 47))
d = ImageDraw.Draw(img)
for y in range(H):  # subtle vertical gradient
    t = y / H
    d.line([(0, y), (W, y)], fill=(int(70 - 27 * t), int(70 - 27 * t), int(76 - 29 * t)))
cx, cy = 600, 230
d.line([(cx - 120, cy + 70), (cx, cy - 75), (cx + 120, cy + 70)], fill=(255, 255, 255), width=22, joint="curve")
d.rectangle([cx + 55, cy - 60, cx + 80, cy - 10], fill=(255, 255, 255))
d.line([(cx - 55, cy + 35), (cx + 55, cy + 35)], fill=ORANGE, width=20)
f1, f2, f3 = font(84, True), font(26), font(30)
d.text((W / 2, 400), "AUREA", font=f1, fill=ORANGE, anchor="mm")
d.text((W / 2, 462), "E M P R E E N D I M E N T O S", font=f2, fill=(255, 255, 255), anchor="mm")
d.text((W / 2, 560), "Imóveis à venda na Barra e região", font=f3, fill=(220, 220, 220), anchor="mm")
img.save(sys.argv[1] if len(sys.argv) > 1 else "og-default.jpg", "JPEG", quality=88)
