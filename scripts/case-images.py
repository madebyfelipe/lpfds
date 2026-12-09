# Gera as imagens novas do case (capturas full-page do site e pranchas de apresentação) a partir do lpfds
# e grava largura/altura reais em src/design.json. Rodar depois de scripts/case-data.mjs:
#   python scripts/case-images.py <pasta-lpfds>
# WebP com no máximo 1200 px de largura (a janela do site e a prancha não passam de ~1100 px na tela), qualidade 80.
import json, sys
from pathlib import Path
from PIL import Image

WIDTH = 1200
root = Path(sys.argv[1])
jobs = json.loads(Path('scripts/case-images.json').read_text(encoding='utf-8'))
sizes = {}
for job in jobs:
    out = Path('public') / job['to'].lstrip('/')
    with Image.open(root / 'public' / job['from'].lstrip('/')) as im:
        im = im.convert('RGBA')
        flat = Image.new('RGB', im.size, (255, 255, 255))
        flat.paste(im, mask=im.split()[3])
        if flat.width > WIDTH:
            flat = flat.resize((WIDTH, round(flat.height * WIDTH / flat.width)), Image.Resampling.LANCZOS)
        flat.save(out, quality=80, method=6)
        sizes[job['to']] = flat.size
    print(job['to'], sizes[job['to']], f"{out.stat().st_size / 1024:.0f} KB")

design = json.loads(Path('src/design.json').read_text(encoding='utf-8'))
for p in design:
    if p.get('presentation', {}).get('src'):
        p['presentation']['w'], p['presentation']['h'] = sizes[p['presentation']['src']]
    for page in p.get('website', {}).get('pages', []):
        page['w'], page['h'] = sizes[page['src']]
Path('src/design.json').write_text(json.dumps(design, ensure_ascii=False, indent=1), encoding='utf-8')
