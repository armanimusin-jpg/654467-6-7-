from PIL import Image, ImageDraw
import sys

out = sys.argv[1]
S = 768
im = Image.new("RGBA", (S, S), (18, 35, 58, 255))
d = ImageDraw.Draw(im)

# Rounded-square field and restrained gold legal emblem.
d.rounded_rectangle((24, 24, S-24, S-24), radius=112,
                    fill=(22, 43, 69, 255), outline=(202, 164, 91, 255), width=12)
gold = (226, 190, 118, 255)
light = (245, 239, 222, 255)
cx = S // 2

# Central pillar and crossbar.
d.rounded_rectangle((cx-17, 180, cx+17, 565), radius=16, fill=gold)
d.rounded_rectangle((190, 235, 578, 260), radius=12, fill=gold)
d.polygon([(cx, 125), (cx-43, 190), (cx+43, 190)], fill=gold)
d.ellipse((cx-31, 105, cx+31, 167), fill=gold)

# Suspended balance pans.
for x in (245, 523):
    d.line((x, 255, x-70, 420), fill=gold, width=9)
    d.line((x, 255, x+70, 420), fill=gold, width=9)
    d.arc((x-100, 370, x+100, 475), start=0, end=180, fill=light, width=15)
    d.line((x-100, 422, x+100, 422), fill=light, width=10)

# Base.
d.rounded_rectangle((cx-145, 560, cx+145, 592), radius=12, fill=gold)
d.rounded_rectangle((cx-205, 610, cx+205, 652), radius=15, fill=gold)

im = im.resize((256, 256), Image.Resampling.LANCZOS)
im.save(out, format="ICO", sizes=[(256,256),(128,128),(64,64),(48,48),(32,32),(16,16)])
print(f"Created {out} (256x256 ICO)")
