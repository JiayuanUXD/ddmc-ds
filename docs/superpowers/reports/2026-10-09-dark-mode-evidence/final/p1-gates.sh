#!/usr/bin/env bash
# 组件暗黑模式 D6：干净检出上的 P1 全套门禁。
# 底子是接手计划的 docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/scripts/p1-gates.sh（g00–g12b 原样沿用），改了两处、加了几步：
#   - g10 的治理检查从阶段 0..5 扩到 0..6（阶段 6 是组件暗黑模式 D1 新增的两条待确认项 tokens.darkPalette、tokens.darkDerived）；
#   - g13 首屏字节（apps/docs/dist/index.html 的入口脚本 + modulepreload，与 apps/docs/test/build-lazy.test.ts 同一算法）；
#   - g14 截图基准计数：浅色、暗色（浅色名加 -dark、浅色孪生存在）、页面暗色；并核对 5c3f70b3（本分支合入 main 之后、D1 之前）以来没有改过或删过任何 png；
#   - g15 导出 7 页的精确字节（g08 的输出只到 KB）；
#   - g16 组件总览缩略图字节（浅色一套、暗色一套）。
# 每条命令的完整输出写进 <日志目录>/gNN-名.log，头三行是命令、检出与提交号、开始时间，最后一行是 exit=<退出码>。
#
# 用法：bash p1-gates.sh <检出根目录> <日志目录>
# 约定：arm64 原生 shell；不用 timeout 包装（Homebrew 的 timeout 是 x86_64，会让 node 跑在 Rosetta 下、找不到 rolldown 的 arm64 原生绑定）；
#       不运行 playwright install；构建与测试依次执行。
# g10 每个阶段一个日志：有待确认项时 exit=1 是正常的，通过标准是输出里没有「内容已经漂移」「尚未写入阶段」两种提示（汇总时核对）。
set -u
if [ $# -ne 2 ]; then echo "用法：bash p1-gates.sh <检出根目录> <日志目录>" >&2; exit 2; fi
ROOT="$(cd "$1" && pwd)" || exit 2
mkdir -p "$2"
LOG="$(cd "$2" && pwd)"
cd "$ROOT" || exit 2
COMMIT="$(git rev-parse --short HEAD)"
GIT=(git -c core.quotePath=false)
BASE=5c3f70b3

header() { { echo "# 命令：$2"; echo "# 检出：$ROOT（提交 $COMMIT）"; echo "# 开始：$(date '+%Y-%m-%d %H:%M:%S %Z')"; } > "$1"; }
footer() { { echo "# 结束：$(date '+%Y-%m-%d %H:%M:%S %Z')"; echo "exit=$2"; } >> "$1"; echo "[$(date '+%H:%M:%S')] $3 exit=$2"; }
run() {
  local name="$1"; shift
  local f="$LOG/$name.log"
  header "$f" "$*"
  "$@" >> "$f" 2>&1
  footer "$f" $? "$name"
}

normalize() { sed -E -e 's/[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]+)?Z/<TS>/g' -e 's/覆盖率报告（[0-9]{4}-[0-9]{2}-[0-9]{2}）/覆盖率报告（<DATE>）/g'; }
RESTORABLE=''
timestamp_only() {
  local name="$1"; shift
  local f="$LOG/$name.log"
  header "$f" "git status --short，并核对变化是否只有时间戳；允许变化的路径：$*"
  local bad=0 line path pat ok
  "${GIT[@]}" status --short >> "$f" 2>&1
  while IFS= read -r line; do
    [ -z "$line" ] && continue
    path="${line:3}"
    ok=0
    for pat in "$@"; do
      # shellcheck disable=SC2053
      [[ "$path" == $pat ]] && ok=1
    done
    if [ $ok -eq 0 ]; then echo "不在允许范围内的变化：$line" >> "$f"; bad=1; continue; fi
    if [ "${line:0:2}" != " M" ]; then echo "不是普通修改（新增/删除/已暂存）：$line" >> "$f"; bad=1; continue; fi
    if diff <("${GIT[@]}" show "HEAD:$path" | normalize) <(normalize < "$path") >> "$f" 2>&1; then
      echo "只有时间戳变化：$path" >> "$f"
      RESTORABLE="$RESTORABLE$path"$'\n'
    else
      echo "时间戳以外还有变化：$path（上面是把时间戳换成 <TS>/<DATE> 之后的 diff）" >> "$f"; bad=1
    fi
  done < <("${GIT[@]}" status --short)
  footer "$f" $bad "$name"
}

{ uname -m; node -v; pnpm -v; git rev-parse HEAD; } > "$LOG/arch.txt" 2>&1

run g00-install          pnpm install --frozen-lockfile
run g01-tokens-build     pnpm tokens:build
timestamp_only g01b-tokens-build-diff 'packages/tokens/dist/tokens.json' 'packages/tokens/dist/tokens-lite.json'
run g02-typecheck        pnpm -r run typecheck
run g02b-manifest-before-test pnpm manifest
run g03-test             pnpm -r --no-bail run test
run g04-lint-tokens      pnpm lint:tokens
run g05-check-pages      pnpm check:pages
run g06-manifest         pnpm manifest
run g07-export-pd        pnpm export product-detail
run g08-export-all       pnpm export
run g09-docs-build       pnpm docs:build
for p in 0 1 2 3 4 5 6; do
  run "g10-governance-check-p$p" pnpm governance check --phase "$p"
done
run g11-tokens-coverage  pnpm tokens:coverage
timestamp_only g11b-coverage-diff 'packages/tokens/dist/tokens.json' 'packages/tokens/dist/tokens-lite.json' \
  'governance/census/*/coverage.json' 'governance/census/*/coverage.md'

f="$LOG/g12-git-status.log"
header "$f" "git status --short（之前先 git restore 只有时间戳变化的文件）"
printf '%s' "$RESTORABLE" | sort -u | while IFS= read -r path; do
  [ -z "$path" ] && continue
  echo "# git restore -- $path" >> "$f"
  "${GIT[@]}" restore -- "$path" >> "$f" 2>&1
done
out="$("${GIT[@]}" status --short)"
if [ -z "$out" ]; then echo "# git status --short 输出为空" >> "$f"; code=0; else printf '%s\n' "$out" >> "$f"; code=1; fi
footer "$f" $code g12-git-status

f="$LOG/g12b-failure-screenshots.log"
header "$f" "find packages apps -path '*/__screenshots__/*' -name '*-[0-9].png'；另查 -name '*-[0-9][0-9].png'"
shots="$(find packages apps -path '*/__screenshots__/*' \( -name '*-[0-9].png' -o -name '*-[0-9][0-9].png' \) -not -path '*/node_modules/*' | sort)"
if [ -z "$shots" ]; then echo "# 没有失败截图" >> "$f"; code=0; else printf '%s\n' "$shots" >> "$f"; code=1; fi
footer "$f" $code g12b-failure-screenshots

# g13 首屏字节
f="$LOG/g13-first-screen.log"
header "$f" "首屏字节：apps/docs/dist/index.html 的 type=module 入口脚本 + modulepreload（build-lazy.test.ts 同一算法）"
node --input-type=module -e '
import { readFileSync, statSync } from "node:fs"
import { join } from "node:path"
const dist = "apps/docs/dist"
const html = readFileSync(join(dist, "index.html"), "utf8")
const files = new Set()
for (const m of html.matchAll(/<script[^>]*type="module"[^>]*src="([^"]+)"/g)) files.add(m[1])
for (const m of html.matchAll(/<link[^>]*rel="modulepreload"[^>]*href="([^"]+)"/g)) files.add(m[1])
let total = 0
for (const f of files) { const size = statSync(join(dist, f.replace(/^\//, ""))).size; total += size; console.log(`${size}\t${f}`) }
console.log(`合计 ${total} 字节（${files.size} 个文件）`)
' >> "$f" 2>&1
footer "$f" $? g13-first-screen

# g14 截图基准计数与浅色不变
f="$LOG/g14-screenshots.log"
header "$f" "截图基准计数（git ls-files）；git diff --name-status $BASE..HEAD -- '*.png' 里不许有 A 以外的状态"
code=0
total_light=0; total_dark=0
for pkg in ui biz blocks page; do
  list="$("${GIT[@]}" ls-files "packages/$pkg/test/browser/__screenshots__" | grep 'chromium-darwin\.png$' | sort)"
  all=$(printf '%s\n' "$list" | grep -c . )
  dark=0
  while IFS= read -r p; do
    case "$p" in *-dark-chromium-darwin.png) twin="${p%-dark-chromium-darwin.png}-chromium-darwin.png"; printf '%s\n' "$list" | grep -qxF "$twin" && dark=$((dark+1));; esac
  done <<< "$list"
  if [ "$pkg" = page ]; then
    pdark=$(printf '%s\n' "$list" | grep -c -- '-dark-chromium-darwin\.png$')
    echo "page：整页暗色基准 $pdark 张（页面级没有浅色基准），文件共 $all 个" >> "$f"
  else
    light=$((all-dark))
    echo "$pkg：文件 $all 个 = 浅色 $light + 暗色 $dark（暗色 = 浅色名加 -dark、浅色孪生存在）" >> "$f"
    total_light=$((total_light+light)); total_dark=$((total_dark+dark))
  fi
done
echo "合计：浅色 $total_light、暗色 $total_dark、页面暗色 ${pdark:-0}" >> "$f"
changes="$("${GIT[@]}" diff --name-status "$BASE..HEAD" -- '*.png')"
added=$(printf '%s\n' "$changes" | grep -c '^A')
other="$(printf '%s\n' "$changes" | grep -v '^A' | grep . || true)"
echo "$BASE..HEAD 的 png 改动：新增 $added 个；新增以外：${other:-无}" >> "$f"
[ -n "$other" ] && code=1
footer "$f" $code g14-screenshots

# g15 导出 7 页精确字节
f="$LOG/g15-export-bytes.log"
header "$f" "导出 7 页的字节（dist-html/*.html；预算是 apps/export/scripts/export.ts 的 MAX_BYTES = 2.2 × 1024 × 1024 ≈ 2,306,867 字节，CLI 显示为 2253 KB）"
code=0
for h in dist-html/*.html; do
  case "$h" in */index.html) continue;; esac
  size=$(stat -f %z "$h")
  echo "$(basename "$h")	$size	余量 $((2306867-size))" >> "$f"
  [ "$size" -gt 2306867 ] && code=1
done
footer "$f" $code g15-export-bytes

# g16 总览缩略图字节
f="$LOG/g16-thumbnail-bytes.log"
header "$f" "apps/docs/src/thumbnails 的 webp：浅色一套（目录本身）、暗色一套（dark/）"
lc=0; lb=0; dc=0; db=0
for w in apps/docs/src/thumbnails/*.webp; do lc=$((lc+1)); lb=$((lb+$(stat -f %z "$w"))); done
for w in apps/docs/src/thumbnails/dark/*.webp; do dc=$((dc+1)); db=$((db+$(stat -f %z "$w"))); done
same=0
for w in apps/docs/src/thumbnails/dark/*.webp; do cmp -s "$w" "apps/docs/src/thumbnails/$(basename "$w")" && same=$((same+1)); done
echo "浅色 $lc 张 $lb 字节；暗色 $dc 张 $db 字节；深浅逐字节相同的 $same 张" >> "$f"
footer "$f" 0 g16-thumbnail-bytes
