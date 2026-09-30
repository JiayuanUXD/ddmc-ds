#!/usr/bin/env bash
# 接手计划 P1「门禁全套」的执行脚本（T1 建立，后续任务与 T16 终验沿用）。
# 在指定检出的根目录依次跑 g0–g12；每条命令的完整输出写进 <日志目录>/gNN-名.log，
# 文件头三行是命令、检出与提交号、开始时间，最后一行是 `exit=<退出码>`。
#
# 用法：bash p1-gates.sh <检出根目录> <日志目录>
#       P1_PURE=1 bash p1-gates.sh …   不跑 g02b，也就是计划 d8c87ab 修订之前的 P1 顺序（T1 基线就是这样跑的，
#                                       用来原样记录 g3 的失败）；现行的 P1 请用默认方式
#
# 约定（计划 G3）：arm64 原生 shell；不用 timeout 包装；不运行 playwright install；构建与测试依次执行、不并行。
# g02b（默认执行）= 计划 P1 的 g2b（d8c87ab 写进计划；交接 §4.3 也改成先生成清单再测试）：在 g3 之前先跑一次
#   pnpm manifest。原因：apps/docs 的 test/browser/component-page.test.tsx「在 Button 点『设计变量』→ 从左侧目录去图标页
#   → 后退」依赖 git 忽略的构建产物 dist-manifest/（「设计变量」一节的变量清单撑出页面高度，#tokens 才能滚到顶部栏下沿）；
#   修订前的 P1 只在 g3 之后的 g6 生成它，干净检出上 g3 因此必然失败 1 条（T1 基线 3757f07 见 t01-gates/baseline；
#   同一克隆只差这一步的对照见 t01-gates/fix1/docs-control-*.log）。文档站分支把清单改成由 Vitest globalSetup 自己生成
#   之后，g2b 可以去掉，g6 仍保留。
# 辅助核对（各自一个日志，exit=0 表示合格）：
#   g01b  g1 之后：只允许 packages/tokens/dist/tokens.json、tokens-lite.json 变化，而且把 ISO 时间戳
#         换成 <TS> 之后与 HEAD 逐字节一致（= 只有 generatedAt 变了）；
#   g11b  g11 之后：同样的核对，允许的是普查目录里的 coverage.json、coverage.md（coverage.md 标题里的
#         生成日期「设计变量覆盖率报告（YYYY-MM-DD）」也按时间戳处理）；
#   g12   先把 g01b/g11b 判定为「只有时间戳变化」的文件 git restore，再 git status --short，必须为空；
#   g12b  find packages apps -path '*/__screenshots__/*' -name '*-[0-9].png'（外加两位数字），必须为空。
# g10 每个阶段一个日志（g10-governance-check-pN.log）：有待确认项时 exit=1 是正常的，
# 通过标准是输出里没有「内容已经漂移」「尚未写入阶段」两种提示（由汇总时核对）。
set -u
if [ $# -ne 2 ]; then echo "用法：bash p1-gates.sh <检出根目录> <日志目录>" >&2; exit 2; fi
ROOT="$(cd "$1" && pwd)" || exit 2
mkdir -p "$2"
LOG="$(cd "$2" && pwd)"
cd "$ROOT" || exit 2
COMMIT="$(git rev-parse --short HEAD)"
GIT=(git -c core.quotePath=false)

header() { # header <日志文件> <命令说明>
  { echo "# 命令：$2"; echo "# 检出：$ROOT（提交 $COMMIT）"; echo "# 开始：$(date '+%Y-%m-%d %H:%M:%S %Z')"; } > "$1"
}
footer() { # footer <日志文件> <退出码> <日志名>
  { echo "# 结束：$(date '+%Y-%m-%d %H:%M:%S %Z')"; echo "exit=$2"; } >> "$1"
  echo "[$(date '+%H:%M:%S')] $3 exit=$2"
}
run() { # run <日志名> <命令…>
  local name="$1"; shift
  local f="$LOG/$name.log"
  header "$f" "$*"
  "$@" >> "$f" 2>&1
  footer "$f" $? "$name"
}

# 时间戳归一化：ISO 时间（generatedAt 等）与覆盖率报告标题里的生成日期
normalize() { sed -E -e 's/[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]+)?Z/<TS>/g' -e 's/覆盖率报告（[0-9]{4}-[0-9]{2}-[0-9]{2}）/覆盖率报告（<DATE>）/g'; }
# 只有时间戳变化、g12 之前可以还原的文件，一行一个（macOS 自带 bash 3.2：不用 mapfile，也不用可能为空的数组）
RESTORABLE=''
# timestamp_only <日志名> <允许变化的路径模式…>（bash 通配，例如 governance/census/*/coverage.json）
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

run g00-install          pnpm install --frozen-lockfile
run g01-tokens-build     pnpm tokens:build
timestamp_only g01b-tokens-build-diff 'packages/tokens/dist/tokens.json' 'packages/tokens/dist/tokens-lite.json'
run g02-typecheck        pnpm -r run typecheck
if [ "${P1_PURE:-0}" != "1" ]; then
  run g02b-manifest-before-test pnpm manifest   # 见文件头 g02b 的说明
fi
run g03-test             pnpm -r --no-bail run test
run g04-lint-tokens      pnpm lint:tokens
run g05-check-pages      pnpm check:pages
run g06-manifest         pnpm manifest
run g07-export-pd        pnpm export product-detail
run g08-export-all       pnpm export
run g09-docs-build       pnpm docs:build
for p in 0 1 2 3 4 5; do
  run "g10-governance-check-p$p" pnpm governance check --phase "$p"
done
run g11-tokens-coverage  pnpm tokens:coverage
timestamp_only g11b-coverage-diff 'packages/tokens/dist/tokens.json' 'packages/tokens/dist/tokens-lite.json' \
  'governance/census/*/coverage.json' 'governance/census/*/coverage.md'

# g12：先还原只有时间戳变化的文件，再要求工作区干净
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
