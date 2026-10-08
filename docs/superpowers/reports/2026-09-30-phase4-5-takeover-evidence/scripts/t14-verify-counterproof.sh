#!/bin/bash
# 接手 T14：verify-table.mjs 的反证。把对照表或人工核对表改坏一处（多数是旧表里复验收点名的错行），确认脚本判 FAIL；改坏的副本只放在临时目录。
# 用法（工作树根）：bash docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/scripts/t14-verify-counterproof.sh <临时目录>
set -u
EVI=docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence
TABLE=docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md
MANUAL=$EVI/t14-table/manual-check.md
TMP=${1:?需要临时目录}
mkdir -p "$TMP"
run() { # 名称 python 替换（作用于表）
  local name=$1 file=$2 old=$3 new=$4
  cp "$TABLE" "$TMP/table.md"; cp "$MANUAL" "$TMP/manual.md"
  local target="$TMP/table.md"; [ "$file" = manual ] && target="$TMP/manual.md"
  OLD="$old" NEW="$new" T="$target" python3 -c 'import os;p=os.environ["T"];s=open(p).read();o=os.environ["OLD"];assert s.count(o)==1,("找不到要改的原文",o);open(p,"w").write(s.replace(o,os.environ["NEW"]))' || { echo "== $name：准备失败"; return; }
  echo "== $name"
  VERIFY_TABLE="$TMP/table.md" VERIFY_MANUAL="$TMP/manual.md" node "$EVI/scripts/verify-table.mjs" | grep -E '^FAIL|^合计'
  echo "exit=${PIPESTATUS[0]}"
}
run "1 今日疯抢划线价写回旧表的 :133（复验收：那是 商品卡片.tsx:133）" table '`ddds:src/components/今日疯抢/今日疯抢.tsx:160`' '`ddds:src/components/今日疯抢/今日疯抢.tsx:133`'
run "2 灵魂菜谱卡片写回旧表的 140/180/9" table "| \`ddds:src/blocks/灵魂菜谱/index.tsx:45\` | \`width: 306, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 18\`" "| \`ddds:src/blocks/灵魂菜谱/index.tsx:45\` | \`width: 140, height: 180, gap: 9\`"
run "3 分类侧栏写回旧表的 :290 与 #F7F8FA" table "| \`ddds:src/dev/pages/分类页.tsx:368\` | \`width: 85, flexShrink: 0, background: '#FAFAFA',\`" "| \`ddds:src/dev/pages/分类页.tsx:290\` | \`width: 85, background: '#F7F8FA'\`"
run "4 划线价换成 text.tertiary 仍写一致（复验收重要-1 的回归）" table '`text.strike.10`、`today-frenzy.original-price-text`、`space.3` | 10px/10px/400、#C0C0C0、3px | 一致' '`text.strike.10`、`color.text.tertiary`、`space.3` | 10px/10px/400、#808080、3px | 一致'
run "5 写一个实现里没用到的设计变量" table '| `search-bar.btn-bg` | #2F2D30 | 一致 |' '| `search-bar.btn-bg`、`today-frenzy.flip-btn-width` | #2F2D30、51px | 一致 |'
run "6 Figma 原文写错字重" table '| `figma:25708:175998` | `fill=#1A1A1A font=20/24/500/0`' '| `figma:25708:175998` | `fill=#1A1A1A font=20/24/600/0`'
run "7 解析值与设计变量不符" table '| `search-bar.divider-height`、`size.1`、`search-bar.divider-bg` | 18px、1px、#CCCCCC |' '| `search-bar.divider-height`、`size.1`、`search-bar.divider-bg` | 18px、1px、#E6E6E6 |'
run "8 删掉一行人工结论" manual '| 2.9#2 |' '| 2.9#99 |'
