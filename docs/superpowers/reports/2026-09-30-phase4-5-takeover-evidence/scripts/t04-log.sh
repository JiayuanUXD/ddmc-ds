#!/usr/bin/env bash
# 接手 T4：把一条命令的完整输出写进日志文件，文件头三行是命令、检出与提交号、开始时间，最后一行是 exit=<退出码>
# （与 p1-gates.sh 的日志格式一致）。检出一栏写「提交 X + 工作区改动」时表示在工作树里、带着未提交改动跑的。
# 用法：bash t04-log.sh <日志文件> <命令…>
set -u
f="$1"; shift
root="$(git rev-parse --show-toplevel)"
commit="$(git rev-parse --short HEAD)"
dirty=""; [ -n "$(git status --porcelain)" ] && dirty=" + 工作区改动"
{ echo "# 命令：$*"; echo "# 检出：$root（提交 $commit$dirty）"; echo "# 开始：$(date '+%Y-%m-%d %H:%M:%S %Z')"; } > "$f"
"$@" >> "$f" 2>&1
code=$?
{ echo "# 结束：$(date '+%Y-%m-%d %H:%M:%S %Z')"; echo "exit=$code"; } >> "$f"
echo "[$(date '+%H:%M:%S')] $(basename "$f") exit=$code"
exit $code
