#!/usr/bin/env python3
"""Build a contact sheet for visual review from a screenshot directory."""
from pathlib import Path
import sys
from PIL import Image, ImageDraw, ImageFont

deck = sys.argv[1] if len(sys.argv) > 1 else "scientific"
src = Path("qa/screenshots") / deck
out = Path("qa/contact") / f"{deck}.png"
files = sorted(p for p in src.glob("*.png") if p.name not in {"overview.png", "notes.png"})
if not files:
    raise SystemExit(f"no screenshots in {src}")

cols = 4
thumb_w, thumb_h = 480, 270
pad = 18
label_h = 26
rows = (len(files) + cols - 1) // cols
sheet = Image.new("RGB", (cols * thumb_w + (cols + 1) * pad, rows * (thumb_h + label_h) + (rows + 1) * pad), "#141414")
draw = ImageDraw.Draw(sheet)
try:
    font = ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc", 15)
except Exception:
    font = ImageFont.load_default()

for i, file in enumerate(files):
    image = Image.open(file).convert("RGB")
    image.thumbnail((thumb_w, thumb_h), Image.LANCZOS)
    col = i % cols
    row = i // cols
    x = pad + col * (thumb_w + pad)
    y = pad + row * (thumb_h + label_h + pad)
    sheet.paste(image, (x, y + (thumb_h - image.height) // 2))
    label = f"{i + 1:02d}  {file.stem.split('-', 1)[-1]}"
    draw.text((x, y + thumb_h + 6), label, fill="#d8d2c6", font=font)

out.parent.mkdir(parents=True, exist_ok=True)
sheet.save(out)
print(out)
