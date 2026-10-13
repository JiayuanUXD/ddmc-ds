# 从设计变量源文件生成「待设计负责人认可」的逐条表（组件暗黑模式 D6 验收记录的附表）：
#   1. darkBasis 是 unresolved（推不出）的语义颜色与组件值；
#   2. 写了 darkDesignOverride（夜间稿另有取值、按对照表与规则没照它取）的；
#   3. 写了 darkSpecOverride（白天取值在对照表里、夜间没照那一行取）的。
# 用法（仓库根）：python3 -I <本文件> > pending-tokens.md
import json, glob, os, sys

def leaves(obj, path=()):
    if isinstance(obj, dict):
        if '$value' in obj:
            yield '.'.join(path), obj
            return
        for k, v in obj.items():
            if not k.startswith('$'):
                yield from leaves(v, path + (k,))

def fmt(v):
    if isinstance(v, (dict, list)):
        return json.dumps(v, ensure_ascii=False, separators=(',', ':'))
    return str(v)

def cell(s):
    return s.replace('|', '\\|').replace('\n', ' ')

rows = []
pairs = [('packages/tokens/src/semantic/color.dark.json', 'packages/tokens/src/semantic/color.light.json', '语义')]
for dark in sorted(glob.glob('packages/tokens/src/component/*.dark.json')):
    pairs.append((dark, dark.replace('.dark.json', '.json'), '组件值'))
for dark, light, layer in pairs:
    light_map = dict(leaves(json.load(open(light, encoding='utf8')))) if os.path.exists(light) else {}
    for path, node in leaves(json.load(open(dark, encoding='utf8'))):
        ext = node.get('$extensions', {}).get('com.ddmc', {})
        rows.append({
            'layer': layer, 'path': path, 'basis': ext.get('darkBasis'),
            'light': fmt(light_map.get(path, {}).get('$value', '（无）')), 'dark': fmt(node['$value']),
            'design': ext.get('darkDesignOverride'), 'spec': ext.get('darkSpecOverride'),
            'desc': node.get('$description', ''),
        })

def table(title, items, extra=None):
    print(f'## {title}（{len(items)} 条）\n')
    head = '| 层 | 设计变量 | 浅色写法 | 夜间写法 |' + (f' {extra[0]} |' if extra else '') + ' 说明（源文件 $description 原文） |'
    print(head)
    print('|' + '---|' * (head.count('|') - 1))
    for r in items:
        ex = f' {cell(fmt(r[extra[1]]))} |' if extra else ''
        print(f"| {r['layer']} | `{r['path']}` | `{cell(r['light'])}` | `{cell(r['dark'])}` |{ex} {cell(r['desc'])} |")
    print()

print('# 待设计负责人认可的夜间取值（逐条，生成自设计变量源文件）\n')
print('生成：`python3 -I docs/superpowers/reports/2026-10-09-dark-mode-evidence/D6/pending-tokens.py`（仓库根，提交见同目录验收记录 `final/commit.txt`）。')
print('与治理阶段 6 的 `tokens.darkDerived`、`tokens.darkPalette` 的 detail 同一来源（`tools/governance/src/seeds-phase6.ts` 读的也是这些源文件）。\n')
table('推不出（darkBasis = unresolved）', [r for r in rows if r['basis'] == 'unresolved'])
table('夜间稿另有取值、按对照表与规则没照它取（darkDesignOverride）', [r for r in rows if r['design']], ('夜间稿', 'design'))
table('白天取值在对照表里、夜间没照那一行取（darkSpecOverride）', [r for r in rows if r['spec']], ('被偏离的对照表行', 'spec'))
counts = {}
for r in rows:
    counts[(r['layer'], r['basis'])] = counts.get((r['layer'], r['basis']), 0) + 1
print('## 依据计数（写进 *.dark.json 的全部条目）\n')
for (layer, basis), n in sorted(counts.items(), key=lambda x: (x[0][0], str(x[0][1]))):
    print(f'- {layer} · {basis}：{n}')
