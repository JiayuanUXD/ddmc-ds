#!/usr/bin/env bash
# 接手 T1 修复轮 1（评审 I-1）：按提交数被 git 跟踪的截图，核对修复波记录 §2 与 §6 第 5 条里的张数。
# 只读 git 对象（git ls-tree / git diff --name-status），不碰工作区。每条命令先打印出来，再打印输出。
#
# 用法：bash t01-screenshot-counts.sh [仓库目录]（默认当前目录）
#   基准图 = __screenshots__ 下以 -chromium-darwin.png 结尾的文件；失败截图 = 以 -<数字>.png 结尾的文件；
#   「全部」= __screenshots__ 下所有 .png，也就是当时在检出里跑 `find … -name '*.png' | wc -l` 会数到的被跟踪文件。
set -u
cd "${1:-.}" || exit 2

show() { echo "\$ $*"; "$@"; echo; }

# a303f37 阶段 5 验收记录（写「blocks 74 个」）；ec2de0d 评审基线；04d11c8 加入失败截图的提交；
# 197222a 修复波记录 §2「ui 175 / biz 37 / blocks 63，合计 275」与 §6 第 5 条「修复波后 63 张」写入的提交；
# f330ac0 三个订单楼层；0ebfd28 修复波最后一个提交；d3e00a3 接手 T1 删除失败截图之后
COMMITS="a303f37 ec2de0d 04d11c8 197222a f330ac0 0ebfd28 d3e00a3"

echo "# 按提交、按包计数（基准 / 失败截图 / 全部）"
printf '%-8s %-15s %8s %8s %8s\n' commit package baseline failure all
for c in $COMMITS; do
  for p in packages/ui packages/biz packages/blocks apps/docs; do
    list="$(git ls-tree -r --name-only "$c" -- "$p" | grep '/__screenshots__/.*\.png$')"
    all=$(printf '%s' "$list" | grep -c . || true)
    base=$(printf '%s' "$list" | grep -c -- '-chromium-darwin\.png$' || true)
    fail=$(printf '%s' "$list" | grep -cE -- '-[0-9]+\.png$' || true)
    printf '%-8s %-15s %8s %8s %8s\n' "$c" "$p" "$base" "$fail" "$all"
  done
done
echo
echo "# 计数用的命令（以 197222a 的 blocks 为例，其余提交与包同理）"
show sh -c "git ls-tree -r --name-only 197222a -- packages/blocks | grep '/__screenshots__/.*\.png\$' | grep -c -- '-chromium-darwin\.png\$'"
show sh -c "git ls-tree -r --name-only 197222a -- packages/blocks | grep '/__screenshots__/.*\.png\$' | grep -E -- '-[0-9]+\.png\$'"

echo "# 失败截图是哪个提交加进来的"
show git log --format='%h %s' --diff-filter=A -- 'packages/blocks/test/browser/__screenshots__/*-1.png'
show git log --format='%h %s' --diff-filter=A -- 'packages/biz/test/browser/__screenshots__/*-1.png'

echo "# 评审基线 ec2de0d → 197222a：biz 与 blocks 的截图变化（A 新增 / M 修改 / D 删除）"
show git diff --name-status ec2de0d 197222a -- packages/biz/test/browser/__screenshots__/
show git diff --name-status ec2de0d 197222a -- packages/blocks/test/browser/__screenshots__/

echo "# 197222a → 0ebfd28：blocks 截图变化"
show git diff --name-status 197222a 0ebfd28 -- packages/blocks/test/browser/__screenshots__/
