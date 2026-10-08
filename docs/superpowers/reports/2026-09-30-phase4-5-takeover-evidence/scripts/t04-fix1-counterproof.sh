#!/usr/bin/env bash
# 接手 T4 修复轮 1 的反证（评审 M-1、M-4；外加 M-6 把卡片判据移到共享模块后，把原反证 ① 原样重跑一遍）。
# 在干净检出的临时副本里做（门禁跑完之后），每做完一个就还原、删掉失败截图、核对 git status 为空。
# 用法：bash t04-fix1-counterproof.sh <干净检出副本> <输出目录> <t04-log.sh 的路径>
set -u
C="$1"; OUT="$2"; L="$3"
mkdir -p "$OUT"
cd "$C" || exit 2
check_clean() { if [ -n "$(git status --porcelain)" ]; then echo "副本不干净："; git status --short; exit 3; fi; }
drop_shots() { # 失败的浏览器用例会留下 __screenshots__/…-1.png，删掉
  find packages apps -path '*/__screenshots__/*' -name '*-[0-9].png' -not -path '*/node_modules/*' -delete
  find packages apps -path '*/__screenshots__/*' -name '*-[0-9][0-9].png' -not -path '*/node_modules/*' -delete
  find packages apps -path '*/__screenshots__*' -type d -empty -not -path '*/node_modules/*' -delete
}
replace_once() { # replace_once <文件> <原文> <替换成>：原文必须恰好出现一次
  python3 - "$1" "$2" "$3" <<'PY'
import sys
p, old, new = sys.argv[1], sys.argv[2], sys.argv[3]
s = open(p, encoding='utf-8').read()
assert s.count(old) == 1, f'{p}: 「{old}」出现 {s.count(old)} 次'
open(p, 'w', encoding='utf-8').write(s.replace(old, new))
PY
}
check_clean

# ⓪ M-6：判据移到 packages/ui/test/card-buttons.ts 之后，原反证 ①（撤掉接手 T2 修复轮给 Faq 加的 w-full text-left、
#    给 SoulRecipe 菜谱卡加的 text-left）原样重跑：对齐一臂仍须失败 2 条（Faq／default、SoulRecipe／default）
replace_once packages/blocks/src/faq/index.tsx 'className="flex w-full flex-col cursor-pointer overflow-hidden text-left"' 'className="flex flex-col cursor-pointer overflow-hidden"'
replace_once packages/blocks/src/soul-recipe/index.tsx 'className="flex shrink-0 flex-col cursor-pointer text-left"' 'className="flex shrink-0 flex-col cursor-pointer"'
git diff > "$OUT/0-shared-module-without-t2-fix.diff"
bash "$L" "$OUT/0-shared-module-without-t2-fix.log" pnpm --filter @ddmc-ds/blocks exec vitest run --project browser test/browser/card-buttons.test.tsx
git checkout -- packages/blocks/src/faq/index.tsx packages/blocks/src/soul-recipe/index.tsx
drop_shots; check_clean

# ① M-1 楼层：去掉 CategoryHeader 搜索条的 w-full，铺满一臂须报「按内容收缩了」（<button> 的 auto 宽度按内容收缩）
replace_once packages/blocks/src/category-header/index.tsx 'className="w-full flex items-center bg-card rounded-full text-left"' 'className="flex items-center bg-card rounded-full text-left"'
git diff > "$OUT/1-category-header-without-w-full.diff"
bash "$L" "$OUT/1-category-header-without-w-full.log" pnpm --filter @ddmc-ds/blocks exec vitest run --project browser test/browser/card-buttons.test.tsx
git checkout -- packages/blocks/src/category-header/index.tsx
drop_shots; check_clean

# ② M-1 biz：去掉 AddToCartBar 主按钮的 fullWidth，biz 守卫的铺满一臂须报「按内容收缩了」
replace_once packages/biz/src/add-to-cart-bar/AddToCartBar.tsx '<Button size="xlarge" fullWidth disabled={outOfStock} onPress={onPress}>' '<Button size="xlarge" disabled={outOfStock} onPress={onPress}>'
git diff > "$OUT/2-add-to-cart-bar-without-full-width.diff"
bash "$L" "$OUT/2-add-to-cart-bar-without-full-width.log" pnpm --filter @ddmc-ds/biz exec vitest run --project browser test/browser/card-buttons.test.tsx
git checkout -- packages/biz/src/add-to-cart-bar/AddToCartBar.tsx
drop_shots; check_clean

# ③ M-4 CheckoutAddressDelivery：卡片两行之间的 gap 从 space.10 改成 space.0，配送时段行的 44×44 热区往上探进地址行，
#    default 变体地址行底部 2 个探针落在它上面。楼层例外 allowMisses 2 让主循环照样通过，钉住的那条用例须失败
replace_once packages/blocks/src/checkout-address-delivery/index.tsx "gap: vars.space['10']," "gap: vars.space['0'],"
git diff > "$OUT/3-checkout-address-delivery-gap-0.diff"
bash "$L" "$OUT/3-checkout-address-delivery-gap-0.log" pnpm --filter @ddmc-ds/blocks exec vitest run --project browser test/browser/touch-targets.test.tsx
git checkout -- packages/blocks/src/checkout-address-delivery/index.tsx
drop_shots; check_clean

# ④ M-4 OrderActionBar：底部按钮区 justify-between 改成 justify-start，右侧按钮组紧贴「更多」，「更多」热区右侧的探针落在
#    第一个按钮上。楼层例外 '*'（allowMisses 2）让主循环照样通过，钉住的两条用例（pending-sort、in-transit）须失败
replace_once packages/blocks/src/order-action-bar/index.tsx '<div className="flex items-center justify-between">' '<div className="flex items-center justify-start">'
git diff > "$OUT/4-order-action-bar-justify-start.diff"
bash "$L" "$OUT/4-order-action-bar-justify-start.log" pnpm --filter @ddmc-ds/blocks exec vitest run --project browser test/browser/touch-targets.test.tsx
git checkout -- packages/blocks/src/order-action-bar/index.tsx
drop_shots; check_clean

echo "反证全部做完，副本已还原：$(git rev-parse --short HEAD)，git status 为空"
