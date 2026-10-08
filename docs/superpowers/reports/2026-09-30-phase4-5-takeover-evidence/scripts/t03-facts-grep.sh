#!/usr/bin/env bash
# 接手 T3：26 个「组件状态」段里引用的示例位置与测试位置，用 grep 原样列出，供逐条复核。
# 用法：bash t03-facts-grep.sh <仓库根目录>
set -u
ROOT="${1:?用法：bash t03-facts-grep.sh <仓库根目录>}"
cd "$ROOT" || exit 2

echo '### 1. 示例名（grep -nE "^\s{2,6}name: '"'"'" <demos 文件>）'
for d in packages/biz/src/{price,mind-belt,coupon-card,add-to-cart-bar} \
  packages/blocks/src/{product-gallery,product-summary,promo-bar,service-bar,bottom-action-bar,price-estimate,promo-activities,coupon-list,category-header,category-view,cart-header,cart-item-group,cart-settle-bar,profile-header,profile-order-belt,profile-service-grid,checkout-address-delivery,checkout-pay-bar,order-timeline} \
  packages/blocks/src/templates/{primary,secondary,sheet}; do
  f=$(ls "$d"/*.demos.tsx)
  echo "== $f"
  grep -nE "^\s{2,6}name: '" "$f"
done

echo
echo '### 2. 测试：biz 浏览器与 node 用例（describe / it 行）'
grep -nE "^describe\(|^  it\(|^    it\(" packages/biz/test/browser/components.test.tsx packages/biz/test/components.test.tsx

echo
echo '### 3. 测试：blocks 浏览器用例（describe / it 行）'
grep -nE "^describe\(|^  it\(" packages/blocks/test/browser/blocks.test.tsx packages/blocks/test/browser/interactions.test.tsx

echo
echo '### 4. 测试：blocks node 用例里与这 26 个相关的行'
grep -nE "^describe\('(PriceEstimate|骨架：示例数据渲染)|P1-R11：标题栏返回按钮|^describe\('楼层：事件全部未绑定" packages/blocks/test/blocks.test.tsx
grep -nE "typedTemplateHandlerChecks|tabChange" packages/blocks/test/block-context-types.test.ts

echo
echo '### 5. 键盘用例（userEvent.keyboard / userEvent.tab）在 biz、blocks、page、export 测试里的全部位置'
grep -rnE "userEvent\.(keyboard|tab)\(" packages/biz/test packages/blocks/test packages/page/test apps/export/test

echo
echo '### 6. 这 26 个契约名在测试里出现的位置（不含截图目录）'
for n in Price MindBelt CouponCard AddToCartBar ProductGallery ProductSummary PromoBar ServiceBar BottomActionBar PriceEstimate PromoActivities CouponList CategoryHeader CategoryView CartHeader CartItemGroup CartSettleBar ProfileHeader ProfileOrderBelt ProfileServiceGrid CheckoutAddressDelivery CheckoutPayBar OrderTimeline PrimaryTemplate SecondaryTemplate SheetTemplate; do
  echo "== $n"
  grep -rnw "$n" packages/*/test apps/*/test tools/*/test --include=*.ts --include=*.tsx | grep -v __screenshots__ | cut -c1-200
done

echo
echo '### 7. 对照表各节的表格行号（阶段 4–5 对照表）与复验收逐行核对结果'
awk '/^### /{sec=$0; next} /^\| /{ if ($0 ~ /^\|---/ || $0 ~ /视觉与结构要素/) next; print NR": "sec }' docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md | grep -E "3\.(1[3-9]|2[0-4])|2\.6 "
sed -n 1,36p docs/superpowers/reports/2026-09-30-phase4-5-reacceptance-evidence/ra-logs/table-verify.txt
