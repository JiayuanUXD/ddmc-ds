"""暗色截图基准改前改后的对比图与像素统计（Pillow）。

用法：python3 -I compare.py <改前目录> <仓库根> <输出目录> <基准路径（相对仓库根）>...
- 改前目录里按同样的相对路径放改前的基准（删除重生成之前复制出来的）；
- 每张输出「改前 | 改后 | 差异」三栏（差异栏：改后压暗到 30%，变了的像素标成品红），文件名取基准名去掉 -chromium-darwin；
- 打印变了的像素数，以及出现最多的「改前颜色 → 改后颜色」（看得出 #2D2D2D → #515151 这类替换）。
"""
import sys
from collections import Counter
from pathlib import Path

from PIL import Image

before_root, repo, out_dir, *paths = sys.argv[1:]
out = Path(out_dir)
out.mkdir(parents=True, exist_ok=True)
GAP = 8
for rel in paths:
    a = Image.open(Path(before_root) / rel).convert('RGB')
    b = Image.open(Path(repo) / rel).convert('RGB')
    if a.size != b.size:
        print(f'{rel}: 尺寸不同 {a.size} → {b.size}')
        continue
    w, h = a.size
    pa, pb = a.load(), b.load()
    diff = Image.new('RGB', (w, h))
    pd = diff.load()
    changes = Counter()
    n = 0
    for y in range(h):
        for x in range(w):
            ca, cb = pa[x, y], pb[x, y]
            if ca != cb:
                n += 1
                changes['#%02X%02X%02X → #%02X%02X%02X' % (*ca, *cb)] += 1
                pd[x, y] = (255, 0, 200)
            else:
                pd[x, y] = tuple(int(c * 0.3) for c in cb)
    canvas = Image.new('RGB', (w * 3 + GAP * 2, h), (128, 128, 128))
    canvas.paste(a, (0, 0))
    canvas.paste(b, (w + GAP, 0))
    canvas.paste(diff, (2 * (w + GAP), 0))
    name = Path(rel).name.replace('-chromium-darwin.png', '')
    canvas.save(out / f'{name}-before-after.png', optimize=True)
    top = '；'.join(f'{k}（{v}）' for k, v in changes.most_common(4))
    print(f'{name}：{w}×{h}，变了 {n} 个像素；最多的：{top}')
