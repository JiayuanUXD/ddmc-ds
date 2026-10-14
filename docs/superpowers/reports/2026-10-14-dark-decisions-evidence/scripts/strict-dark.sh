#!/usr/bin/env bash
# 暗色截图基准的严格比对（临时把暗色的 toMatchScreenshot 改成 threshold 0、includeAA true，不提交）。
# 用法：bash strict-dark.sh <工作树根> <输出文件>
# 做法同 2026-10-09-dark-mode-evidence/D4/strict-screenshots.txt：只改暗色那几处调用（文件名以 -dark 结尾的），浅色不动；整文件跑；
# 跑完把测试文件换回（备份在 $TMPDIR），失败截图与 .vitest-attachments 删掉。
set -u
ROOT="$1"; OUT="$2"
BK="$(mktemp -d)"
FILES=(
  packages/ui/test/browser/components.test.tsx packages/ui/test/browser/overlays.test.tsx packages/ui/test/browser/swiper.test.tsx
  packages/ui/test/browser/infinite-scroll.test.tsx packages/biz/test/browser/components.test.tsx packages/blocks/test/browser/blocks.test.tsx
  packages/page/test/browser/page-dark.test.tsx
)
for f in "${FILES[@]}"; do mkdir -p "$BK/$(dirname "$f")"; cp "$ROOT/$f" "$BK/$f"
  sed -i '' -E "s/-dark\`\)/-dark\`, { comparatorName: 'pixelmatch', comparatorOptions: { threshold: 0, includeAA: true } })/" "$ROOT/$f"; done
: > "$OUT"
run() { # $1 包目录 $2.. 测试文件（相对包目录）
  local pkg="$1"; shift
  echo "### $pkg" >> "$OUT"
  (cd "$ROOT/$pkg" && pnpm exec vitest run --project browser "$@" 2>&1) | sed -E 's/\x1b\[[0-9;]*m//g' > "$OUT.tmp"
  grep -E "Tests +[0-9]|Test Files" "$OUT.tmp" >> "$OUT"
  # 失败用例名 + 像素数（vitest 的失败行：「FAIL ... > 用例名」紧跟着「Screenshot does not match ... N pixels (ratio x) differ.」）
  grep -E "^ ?FAIL |pixels \(ratio" "$OUT.tmp" | sed -E 's/^ ?FAIL +//' >> "$OUT"
  rm -f "$OUT.tmp"
}
run packages/ui test/browser/components.test.tsx test/browser/overlays.test.tsx test/browser/swiper.test.tsx test/browser/infinite-scroll.test.tsx
run packages/biz test/browser/components.test.tsx
run packages/blocks test/browser/blocks.test.tsx
run packages/page test/browser/page-dark.test.tsx
for f in "${FILES[@]}"; do cp "$BK/$f" "$ROOT/$f"; done
rm -rf "$BK"
find "$ROOT/packages" -path '*/__screenshots__/*' \( -name '*-[0-9].png' -o -name '*-[0-9][0-9].png' \) -delete
find "$ROOT/packages" -name .vitest-attachments -type d -prune -exec rm -rf {} +
git -C "$ROOT" status --short -- packages
