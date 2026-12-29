"""Turns raw renders into the WebP files the site loads.
usage: python optimize.py <renders dir> <frames dir> <public dir>"""
import sys, glob, os
from PIL import Image
renders, frames, public = sys.argv[1:4]
for f in glob.glob(renders + '/*.png'):
    n = os.path.splitext(os.path.basename(f))[0]; im = Image.open(f).convert('RGB')
    for w in (800, 1600): im.resize((w, w * 3 // 4), Image.LANCZOS).save(f'{public}/work/{n}-{w}.webp', quality=82, method=6)
for f in sorted(glob.glob(frames + '/*.png')):
    im = Image.open(f).convert('RGBA').crop((110, 82, 1010, 757))
    r, g, b, a = im.split(); lift = [round(255 * (i / 255) ** .62) for i in range(256)]
    im = Image.merge('RGBA', (r.point(lift), g.point(lift), b.point(lift), a)); bg = Image.new('RGBA', im.size, (9, 10, 9, 255)); bg.alpha_composite(im)
    bg.convert('RGB').save(f'{public}/explode/{os.path.basename(f)[:2]}.webp', quality=80, method=6)
