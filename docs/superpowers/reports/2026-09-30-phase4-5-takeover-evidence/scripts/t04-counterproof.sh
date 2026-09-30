#!/usr/bin/env bash
# 接手 T4 的反证，在干净检出的临时副本里做，做完逐个还原并核对 git status 为空。
set -u
C="$1"; OUT="$2"; L="$3"
mkdir -p "$OUT"
cd "$C" || exit 2
check_clean() { if [ -n "$(git status --porcelain)" ]; then echo "副本不干净："; git status --short; exit 3; fi; }
check_clean

# ① 交接 §5.5 卡片按钮守卫：撤掉接手 T2 修复轮给 Faq、SoulRecipe 加的 text-left/w-full，守卫必须失败
sed -i '' 's/className="flex w-full flex-col cursor-pointer overflow-hidden text-left"/className="flex flex-col cursor-pointer overflow-hidden"/' packages/blocks/src/faq/index.tsx
sed -i '' 's/className="flex shrink-0 flex-col cursor-pointer text-left"/className="flex shrink-0 flex-col cursor-pointer"/' packages/blocks/src/soul-recipe/index.tsx
git diff > "$OUT/1-card-guard-mutation.diff"
bash "$L" "$OUT/1-card-guard-without-t2-fix.log" pnpm --filter @ddmc-ds/blocks exec vitest run --project browser test/browser/card-buttons.test.tsx
git checkout -- packages/blocks/src/faq/index.tsx packages/blocks/src/soul-recipe/index.tsx
check_clean

# ② 楼层无处理器守卫遍历全部变体：让 OrderActionBar 的「更多」无条件拿到回调（只在 pending-sort/in-transit 出现），
#    原来只看第一个变体 pending-pay 的守卫看不到，现在这两个变体必须失败
python3 -c "
p='packages/blocks/src/order-action-bar/index.tsx'; s=open(p).read()
old='onPress={onMorePress && (() => onMorePress({ state: props.state }))}'
assert s.count(old)==1; open(p,'w').write(s.replace(old,'onPress={() => onMorePress?.({ state: props.state })}'))
"
git diff > "$OUT/2-no-handler-all-variants-mutation.diff"
bash "$L" "$OUT/2-no-handler-all-variants.log" pnpm --filter @ddmc-ds/blocks exec vitest run test/blocks.test.tsx -t "OrderActionBar"
git checkout -- packages/blocks/src/order-action-bar/index.tsx
check_clean

# ③ biz 契约推导守卫：让 MindBelt 不管有没有 onPress 都渲染成按钮，守卫必须失败
sed -i '' 's/<OptionalPressable onPress={onPress} className="absolute right-9 top-14/<OptionalPressable onPress={() => onPress?.()} className="absolute right-9 top-14/' packages/biz/src/mind-belt/MindBelt.tsx
git diff > "$OUT/3-biz-guard-mutation.diff"
bash "$L" "$OUT/3-biz-guard-mindbelt-always-button.log" pnpm --filter @ddmc-ds/biz exec vitest run test/no-callback-guard.test.tsx
git checkout -- packages/biz/src/mind-belt/MindBelt.tsx
check_clean

# ④ AddToCartBar 改名的 RED：实现换回改名前（b815b30）的四个文件，测试保持现在的写法，类型检查与点击用例必须失败
git checkout b815b30 -- packages/biz/src/add-to-cart-bar/AddToCartBar.tsx packages/biz/src/add-to-cart-bar/add-to-cart-bar.contract.ts packages/biz/src/add-to-cart-bar/add-to-cart-bar.demos.tsx packages/blocks/src/bottom-action-bar/index.tsx
git diff --cached --stat > "$OUT/4-add-to-cart-bar-old-impl.stat"
bash "$L" "$OUT/4-red-add-to-cart-bar-typecheck.log" pnpm --filter @ddmc-ds/biz run typecheck
bash "$L" "$OUT/4-red-add-to-cart-bar-browser.log" pnpm --filter @ddmc-ds/biz exec vitest run --project browser test/browser/components.test.tsx -t "AddToCartBar"
git checkout HEAD -- packages/biz/src/add-to-cart-bar/AddToCartBar.tsx packages/biz/src/add-to-cart-bar/add-to-cart-bar.contract.ts packages/biz/src/add-to-cart-bar/add-to-cart-bar.demos.tsx packages/blocks/src/bottom-action-bar/index.tsx
find packages apps -path '*/__screenshots__/*' -name '*-[0-9].png' -not -path '*/node_modules/*' -delete
find packages apps -path '*/__screenshots__/*' -type d -empty -not -path '*/node_modules/*' -delete
check_clean
echo "反证全部做完，副本已还原：$(git rev-parse --short HEAD)，git status 为空"
