#!/usr/bin/env python3
"""Spot-check the phase4-5 ddds comparison table: for each row, check that the
numbers/colors quoted in the "ddds 原实现（文件:行）" cell actually appear at the
cited ddds file:line (±1 line tolerance). Read-only; prints a per-section report."""
import os, re, sys, glob

TABLE = sys.argv[1]
DDDS = os.path.expanduser('~/App/ddds')

# index all ddds source files by basename (Chinese names are unique enough)
files = {}
for root, _, fs in os.walk(os.path.join(DDDS, 'src')):
    if 'node_modules' in root:
        continue
    for f in fs:
        if f.endswith(('.tsx', '.ts', '.md', '.css')):
            files.setdefault(f, []).append(os.path.join(root, f))

def lines_of(path):
    with open(path, encoding='utf-8') as fh:
        return fh.read().split('\n')

section = None
base_src = None
rows = []
for raw in open(TABLE, encoding='utf-8'):
    line = raw.rstrip('\n')
    m = re.match(r'^###\s+(.*)', line)
    if m:
        section = m.group(1).strip()
        base_src = None
        continue
    m = re.search(r'基准源\*\*：`([^`]+)`', line)
    if m:
        base_src = m.group(1)
        continue
    if line.startswith('|') and not line.startswith('|---') and section:
        cells = [c.strip() for c in line.strip('|').split('|')]
        if len(cells) < 5 or cells[0] in ('视觉与结构要素',):
            continue
        rows.append((section, base_src, cells))

ref_re = re.compile(r'\(([^()]*?\.(?:tsx|ts|md)):\s*([\d,\s\-–]+)\)')
tok_re = re.compile(r'#[0-9A-Fa-f]{3,8}\b|\d+(?:\.\d+)?')

def cited_lines(spec):
    out = []
    for part in re.split(r'[,\s]+', spec.strip()):
        if not part:
            continue
        if '-' in part or '–' in part:
            a, b = re.split(r'[-–]', part)[:2]
            if a.isdigit() and b.isdigit():
                out.extend(range(int(a), int(b) + 1))
        elif part.isdigit():
            out.append(int(part))
    return out

stats = {}
details = []
for section, base_src, cells in rows:
    ddds_cell = cells[1]
    refs = ref_re.findall(ddds_cell)
    st = stats.setdefault(section, {'rows': 0, 'noref': 0, 'ok': 0, 'partial': 0, 'bad': 0, 'nofile': 0})
    st['rows'] += 1
    if not refs:
        st['noref'] += 1
        details.append((section, 'NOREF', cells[0], ddds_cell, ''))
        continue
    # snippet = text in backticks before the ref
    snippet = ' '.join(re.findall(r'`([^`]*)`', ddds_cell)) or ddds_cell
    toks = [t for t in tok_re.findall(snippet)]
    # drop trivially common tokens
    toks = [t for t in toks if t not in ('0', '1', '100')]
    fname_full, spec = refs[0]
    fname_full = fname_full.strip()
    fname = os.path.basename(fname_full)
    paths = files.get(fname, [])
    # narrow by the directory hint in the reference (e.g. 评价区/index.tsx)
    hint = os.path.dirname(fname_full)
    if hint:
        narrowed = [p for p in paths if (os.sep + hint + os.sep) in p or p.endswith(os.sep + fname_full)]
        if narrowed:
            paths = narrowed
        else:
            paths = []
    if not paths:
        st['nofile'] += 1
        details.append((section, 'NOFILE', cells[0], ddds_cell, fname_full))
        continue
    path = paths[0]
    if base_src and not hint:
        for p in paths:
            if base_src.replace('~/App/ddds/', '') in p:
                path = p
    L = lines_of(path)
    want = cited_lines(spec)
    window = set()
    for n in want:
        for k in (n - 1, n, n + 1):
            if 1 <= k <= len(L):
                window.add(k)
    text = '\n'.join(L[k - 1] for k in sorted(window))
    if not toks:
        st['ok'] += 1
        continue
    found = [t for t in toks if (t in text or t.upper() in text.upper())]
    ratio = len(found) / len(toks)
    if ratio == 1:
        st['ok'] += 1
    elif ratio >= 0.5:
        st['partial'] += 1
        details.append((section, 'PARTIAL', cells[0], ddds_cell, f'{path}:{spec} missing={sorted(set(toks)-set(found))}'))
    else:
        st['bad'] += 1
        details.append((section, 'BAD', cells[0], ddds_cell, f'{path}:{spec} missing={sorted(set(toks)-set(found))}'))

tot = {k: 0 for k in ('rows', 'noref', 'ok', 'partial', 'bad', 'nofile')}
print('section | rows | ok | partial | bad | noref | nofile')
for s, st in stats.items():
    print(f"{s} | {st['rows']} | {st['ok']} | {st['partial']} | {st['bad']} | {st['noref']} | {st['nofile']}")
    for k in tot:
        tot[k] += st[k]
print('TOTAL', tot)
print()
for d in details:
    print(' || '.join(str(x) for x in d))
