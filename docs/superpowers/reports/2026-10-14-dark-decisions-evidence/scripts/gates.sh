#!/usr/bin/env bash
# 公共约束里的门禁，依次跑，每条命令的输出存成 <日志目录>/<名>.txt，末行是 exit=。
# 用法：bash gates.sh <工作树根> <日志目录>
set -u
ROOT="$1"; OUT="$2"; mkdir -p "$OUT"
cd "$ROOT"
run() { local name="$1"; shift; { echo "\$ $*"; "$@" 2>&1; echo "exit=$?"; } | sed -E 's/\x1b\[[0-9;]*m//g' > "$OUT/$name.txt"; tail -1 "$OUT/$name.txt" | sed "s/^/$name: /"; }
{ uname -m; node -v; pnpm -v; } > "$OUT/env.txt"
run tokens-build pnpm tokens:build
{ echo '$ git status --short packages/tokens/dist（构建之后）'; git status --short packages/tokens/dist; git diff --stat packages/tokens/dist; } > "$OUT/tokens-build-diff.txt"
run typecheck pnpm -r run typecheck
run lint-tokens pnpm lint:tokens
run test pnpm -r --no-bail run test
run docs-build pnpm docs:build
run export pnpm export
stat -f "%z %N" dist-html/*.html > "$OUT/export-bytes.txt"
for p in 0 1 2 3 4 5 6; do run "governance-p$p" pnpm governance check --phase "$p"; done
{ echo '$ 失败截图与 .vitest-attachments'; find packages apps -path '*/node_modules' -prune -o \( -path '*/__screenshots__/*' \( -name '*-[0-9].png' -o -name '*-[0-9][0-9].png' \) -print \); find packages apps -path '*/node_modules' -prune -o -name .vitest-attachments -print; } > "$OUT/leftovers.txt"
