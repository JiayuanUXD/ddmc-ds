#!/usr/bin/env bash
# 整体评审 I1 的复测：在一个干净检出里依次切到几个提交，构建文档站、用 vite preview 起服务，跑 preview-memory.mjs。
# 用法：bash run-memory.sh <检出根目录> <日志目录> <提交…>
#   提交写 HEAD 表示不切换、直接用检出里已经构建好的 apps/docs/dist（门禁 g09 刚构建过）。
set -u
ROOT="$(cd "$1" && pwd)"; mkdir -p "$2"; LOG="$(cd "$2" && pwd)"; shift 2
HERE="$(cd "$(dirname "$0")" && pwd)"
PORT=4318
cd "$ROOT" || exit 2
for rev in "$@"; do
  f="$LOG/memory-$rev.log"
  { echo "# 提交：$rev（$(git rev-parse --short "$rev")）"; echo "# 开始：$(date '+%Y-%m-%d %H:%M:%S %Z')"; } > "$f"
  if [ "$rev" != HEAD ]; then
    git checkout -q "$rev" >> "$f" 2>&1 && pnpm install --frozen-lockfile >> "$f" 2>&1 && pnpm docs:build >> "$f" 2>&1 || { echo "构建失败" >> "$f"; echo "exit=1" >> "$f"; continue; }
  fi
  (cd apps/docs && exec ./node_modules/.bin/vite preview --port $PORT --strictPort --host 127.0.0.1) >> "$f.server" 2>&1 &
  server=$!
  for _ in $(seq 1 50); do curl -sf "http://127.0.0.1:$PORT/" > /dev/null && break; sleep 0.2; done
  echo "## 结果" >> "$f"
  node "$HERE/preview-memory.mjs" "http://127.0.0.1:$PORT" >> "$f" 2>&1
  code=$?
  kill "$server" 2>/dev/null; wait "$server" 2>/dev/null
  rm -f "$f.server"
  { echo "# 结束：$(date '+%Y-%m-%d %H:%M:%S %Z')"; echo "exit=$code"; } >> "$f"
  echo "$rev exit=$code"
done
