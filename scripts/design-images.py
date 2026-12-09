# Copia e reduz as imagens do portfólio (lpfds) para public/assets/design/<slug>/ e grava os caminhos em src/design.json.
# Rodar depois de scripts/design-data.mjs:  python scripts/design-images.py <pasta-lpfds>
# Depois, gere as variantes do viewer, da faixa e da galeria com python scripts/design-webp.py.
import json, os, sys
from PIL import Image
root = sys.argv[1]
d = json.load(open('src/design.json', encoding='utf-8'))
for p in d:
    os.makedirs(f"public/assets/design/{p['slug']}", exist_ok=True)
    def copy(src, name, box):
        out = f"public/assets/design/{p['slug']}/{name}.jpg"
        im = Image.open(root + '/public' + src)
        im = im.convert('RGBA'); bg = Image.new('RGB', im.size, (255, 255, 255)); bg.paste(im, mask=im.split()[3]); im = bg
        im.thumbnail(box)
        im.save(out, quality=80)
        return {'src': '/' + out.split('public/')[1], 'w': im.size[0], 'h': im.size[1]}
    cover = copy(p.pop('src'), 'cover', (1100, 1100))
    p['image'], p['w'], p['h'] = cover['src'], cover['w'], cover['h']
    p['gallery'] = [copy(src, f'{i + 1:02d}', (1400, 4000)) for i, src in enumerate(p['gallery'])]
json.dump(d, open('src/design.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('ok', sum(len(p['gallery']) for p in d))
