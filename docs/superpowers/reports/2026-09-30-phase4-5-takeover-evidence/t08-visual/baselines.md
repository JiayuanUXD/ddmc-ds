# T8 截图基准变化（逐张打开看过）

## 先做的 T7 遗留小项（第 1 个提交）

| 基准 | 新增/变化 | 原因 |
|---|---|---|
| `packages/blocks/test/browser/__screenshots__/blocks.test.tsx/cart-header-computed-chromium-darwin.png` | 新增 | CartHeader 新示例 computed（按商品实时计算差额）：只勾 c1（8.90 × 2 = 17.80），门槛 39，显示「还差 21.20 元免配送费」与「去凑单」；其余两张 CartHeader 基准不变 |

## T8 主体（第 2 个提交）

更新前先不带 `-u` 跑了全部测试（`pnpm -r --no-bail run test`），截图失败恰好是下面 4 张；逐张用 `-t "<示例名>" -u` 更新，新旧两张逐像素比较（sharp 读原始像素，统计不同像素与范围）后打开看过。

| 基准 | 不同像素（范围） | 原因 | 类别 |
|---|---|---|---|
| `packages/biz/test/browser/__screenshots__/components.test.tsx/today-frenzy-default-chromium-darwin.png` | 155（x 132–159，y 137–145） | 恢复 ddds #C0C0C0：划线价「¥26.9」由 #808080 变浅为 #C0C0C0（`src/components/今日疯抢/今日疯抢.tsx:160`）；其它位置不变 | 真实视觉变化 |
| `packages/blocks/test/browser/__screenshots__/blocks.test.tsx/home-today-frenzy-default-chromium-darwin.png` | 436（x 133–335，y 125–133） | 恢复 ddds #C0C0C0：三个划线价「¥16.9」「¥22.0」「¥26.0」变浅；其它位置不变 | 真实视觉变化 |
| `packages/blocks/test/browser/__screenshots__/blocks.test.tsx/home-header-default-chromium-darwin.png` | 40184（全图） | 首页头部：去掉编造的绿色渐变 `home-header.bg-gradient`，HomeHeader 自身透明、最上方是白色状态栏（9:41、灵动岛、信号/Wi-Fi/电量）；示例外包一层深色占位背景（`color.text.primary`，只在示例里）。定位栏与搜索栏的位置、尺寸不变（高仍为 133） | 真实视觉变化 |
| `packages/blocks/test/browser/__screenshots__/blocks.test.tsx/template-primary-home-chromium-darwin.png` | 5729（x 9–380，y 4–31） | 只是示例说明文字变长（补「真实首页另传 heroImage 渲染头图与遮罩，示例不带图」），由一行折成两行；骨架本身（TabBar、背景）不变 | 示例文字变化，不是视觉变化 |

真实首页（`content/pages/home`）没有截图基准；导出页 `pnpm export home` 后用 Playwright 按 390×844 截了一张核对（不入库）：头图铺满顶部 290px、遮罩上深下浅，白色状态栏、定位、搜索、叮咚特色在头图之上，与 ddds 首页一致。
