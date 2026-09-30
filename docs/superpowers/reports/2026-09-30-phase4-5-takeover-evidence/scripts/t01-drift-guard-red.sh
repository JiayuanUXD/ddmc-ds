#!/usr/bin/env bash
# 接手 T1 修复轮 1（评审 I-2）：在一个用完即删的干净克隆里，演示新旧两版 repo-drift 守卫对两种「文字漂移」的反应。
# 只改这个克隆里的文件，每一步做完都 git checkout 还原；绝不在真实工作树里手改 governance/ 下的 JSON。
#
# 用法：bash t01-drift-guard-red.sh <干净克隆根目录> <新版 repo-drift.test.ts 的路径>
#   旧版 = 克隆里提交的 tools/governance/test/repo-drift.test.ts（d3e00a3 版，只比 digest）
#   新版 = 拷进克隆的 tools/governance/test/repo-drift.fix1.test.ts（修复轮 1：待确认项逐字段比较 + 反证）
# 场景：
#   0. 什么都不改：新旧都应通过；
#   1. 手改 governance/pending/phase-1.json 里 rules.figmaWriteback 的 summary（G6 禁止的操作）；
#   2. 改 tools/governance/src/seeds-phase3.ts 里 rules.antdWrappers 的 summary、不重跑 seed（接手 T3 Step 4 那类改动）；
#   3. 变异检查：把新版里逐字段比较的 drift.push 换成空操作，反证那一条应当失败（证明反证不是空转）。
set -u
C="$(cd "$1" && pwd)" || exit 2
NEW="$2"
cd "$C/tools/governance" || exit 2
cp "$NEW" test/repo-drift.fix1.test.ts

run() { # run <说明> <测试文件>
  echo "----- $1：pnpm exec vitest run --reporter=verbose $2"
  pnpm exec vitest run --reporter=verbose "$2" 2>&1 | sed 's/\x1b\[[0-9;]*[A-Za-z]//g'
  echo "exit=${PIPESTATUS[0]}"
}

echo "# 克隆：$C（提交 $(git -C "$C" rev-parse --short HEAD)）"
echo
echo "## 场景 0：不改任何文件"
run "旧版" test/repo-drift.test.ts
run "新版" test/repo-drift.fix1.test.ts

echo
echo "## 场景 1：手改 governance/pending/phase-1.json 里 rules.figmaWriteback 的 summary（在末尾加「（手改）」）"
node -e '
const fs = require("fs"); const f = "../../governance/pending/phase-1.json";
const text = fs.readFileSync(f, "utf8"); const item = JSON.parse(text).items.find((i) => i.id === "rules.figmaWriteback");
const edited = text.replace(JSON.stringify(item.summary), JSON.stringify(item.summary + "（手改）"));
if (edited === text) { console.error("没有改到"); process.exit(1) } fs.writeFileSync(f, edited)'
git -C "$C" diff --stat -- governance/pending/phase-1.json
run "旧版" test/repo-drift.test.ts
run "新版" test/repo-drift.fix1.test.ts
git -C "$C" checkout -q -- governance/pending/phase-1.json && echo "（已还原 phase-1.json）"

echo
echo "## 场景 2：改 seeds-phase3.ts 里 rules.antdWrappers 的 summary（开头加「（推迟，D-6）」），不重跑 pnpm governance seed"
sed -i '' "s/'总体方案 §5.3 的候选清单（/'（推迟，D-6）总体方案 §5.3 的候选清单（/" src/seeds-phase3.ts
git -C "$C" diff --stat -- tools/governance/src/seeds-phase3.ts
run "旧版" test/repo-drift.test.ts
run "新版" test/repo-drift.fix1.test.ts
git -C "$C" checkout -q -- tools/governance/src/seeds-phase3.ts && echo "（已还原 seeds-phase3.ts）"

echo
echo "## 场景 3：变异检查——新版里逐字段比较不再记录差异（drift.push 换成空操作），数据不改"
sed 's/drift.push({ id: seed.id, field })/void field/' test/repo-drift.fix1.test.ts > test/repo-drift.mutant.test.ts
grep -c 'void field' test/repo-drift.mutant.test.ts
run "变异版" test/repo-drift.mutant.test.ts
rm -f test/repo-drift.mutant.test.ts test/repo-drift.fix1.test.ts
echo
echo "# 结束：$(git -C "$C" status --short | wc -l | tr -d ' ') 个未提交改动（应为 0）"
