"""Fit actual phone captures to 9:16 with padding; never repaint the app UI.

Requires Pillow. Originals remain untouched. Example:
  python scripts/store-screenshots.py --home path --send path --activity path --guardians path
"""
import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageChops, ImageOps

parser = argparse.ArgumentParser(description=__doc__)
for screen in ('home', 'send', 'activity', 'guardians'):
    parser.add_argument('--' + screen, required=True, type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
output = (root / 'release/store-assets/previews').resolve()
if not output.is_relative_to((root / 'release').resolve()):
    raise ValueError('Output must stay within the mobile release folder')
output.mkdir(parents=True, exist_ok=True)
records = []
for index, screen in enumerate(('home', 'send', 'activity', 'guardians'), 1):
    source = getattr(args, screen).resolve(strict=True)
    with Image.open(source) as captured:
        image = ImageOps.exif_transpose(captured).convert('RGB')
    # The smallest integer 9:16 canvas that encloses the original dimensions.
    scale = max((image.width + 8) // 9, (image.height + 15) // 16)
    width, height = 9 * scale, 16 * scale
    left, top = (width - image.width) // 2, (height - image.height) // 2
    canvas = Image.new('RGB', (width, height), '#f7f8fc')
    canvas.paste(image, (left, top))
    target = output / f'{index:02d}-{screen}.png'
    canvas.save(target, format='PNG', optimize=True)
    with Image.open(target) as saved:
        assert saved.width * 16 == saved.height * 9
        assert ImageChops.difference(saved.crop((left, top, left + image.width, top + image.height)), image).getbbox() is None
    assert target.stat().st_size < 3_000_000, 'Image exceeds the store upload limit'
    records.append({
        'screen': screen, 'original_filename': source.name, 'original_size': list(image.size),
        'file': str(target.relative_to(root)).replace('\\', '/'), 'size': [width, height],
        'padding': {'left': left, 'right': width - image.width - left, 'top': top, 'bottom': height - image.height - top},
        'original_pixels_preserved': True, 'bytes': target.stat().st_size,
        'sha256': hashlib.sha256(target.read_bytes()).hexdigest(),
    })
    print(f'{target.name}: {width}x{height}, {target.stat().st_size:,} bytes; original pixels preserved')
manifest = {'format': '9:16 portrait', 'source': 'Actual Android captures supplied by Victor; disconnected preview labels retained.',
            'method': 'Centered original pixels on a plain canvas. No crop, resampling, UI edits or fabricated balances.', 'screenshots': records}
(output.parent / 'preview-manifest.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf8')
