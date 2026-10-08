# 整修 A 截图基准变化（P5）

做法：改实现后先不带 `-u` 跑全套，确认失败只来自下面这些预期的示例；再用 `-t "<示例名>" -u` 只更新这些；每张新图都用 Read 打开、与旧图对照看过。失败截图（`*-1.png`）跑完即删。

## ui（第 2 项：描边按钮热区）

| 基准 | 变化原因 | 看图结论 |
|---|---|---|
| `packages/ui/test/browser/__screenshots__/components.test.tsx/button-secondary-large-chromium-darwin.png` | secondary 的 0.5px 绿描边由 CSS border 改为内侧阴影：1 倍屏上描边由取整后的 1px 变回 0.5px，按钮少 2px 宽 | 真实视觉变化：「取消」描边变细、按钮略窄，文字与圆角不变（diff 265 像素） |
| `…/button-secondary-medium-chromium-darwin.png` | 同上 | 真实视觉变化：「换一批」描边变细、按钮略窄（diff 240 像素） |
| `…/stepper-small-default-chromium-darwin.png` | small 三格描边由 border 改为内侧阴影，中间数字格少两条 border 宽 | 真实视觉变化：分段描边变细、整体略窄，「− 5 +」位置不变（diff 50 像素） |
| `…/stepper-small-min-reached-chromium-darwin.png` | 同上 | 同上（diff 44 像素），减号置灰不变 |
| `…/stepper-small-max-reached-chromium-darwin.png` | 同上 | 同上（diff 72 像素），加号置灰不变 |
| `…/stepper-small-disabled-chromium-darwin.png` | 同上 | 同上（diff 50 像素），整体置灰不变 |
| `packages/blocks/test/browser/__screenshots__/blocks.test.tsx/promo-activities-default-chromium-darwin.png` | 楼层里的「查看全部」是 ui Button secondary，随上面的改动描边变细 | 真实视觉变化：只有「查看全部」描边变细，其余不变（diff 101 像素） |

## blocks（第 1–7 项：按 ddds/Figma 还原）

路径前缀 `packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`，文件名后缀 `-chromium-darwin.png`。「截图容器高度变化」与真实视觉变化分开写。

| 基准 | 失败原文 | 变化原因 | 看图结论 |
|---|---|---|---|
| `quality-traceability-default` | 尺寸 390×82 → 390×84 | 步骤文案行高 14 → 16（品控溯源/index.tsx:82） | 截图容器高度变化（+2，行高）；文字、时间轴、渐变都不变 |
| `category-header-default` | 尺寸 390×168 → 390×180 | 搜索区上下内边距 2 → 5（+6）、头部下留白 3 → 9（+6）；图标与文字间距 6、占位字 #808080、名称与「全部」字重 500 | 截图容器高度变化（+12）＋真实视觉变化：占位字变浅灰、搜索图标与文字拉开、分类名与「全部」加粗 |
| `category-view-default` | 尺寸 390×321 → 390×322 | 侧栏 124 → 85、加选中标条、字号 14 → 12；三级标签栏高 40、间距 6、标签高 22 圆角 3；排序栏高 32、字号 12、0.5 分隔线 | 真实视觉变化（主要）：侧栏变窄、选中「新品」有左侧绿条，右侧商品卡变宽、标题一行放下；高度 +1 来自右侧内容重排 |
| `cart-header-default` / `-free` / `-computed` | 尺寸 390×70 → 390×66 | 站点名 16/18/500 → 12/14/400 #4D4D4D；满减文案与「去凑单」14/16/500 → 12/14/400 | 截图容器高度变化（-4，行高 18 → 14）＋真实视觉变化：站点名变小变灰、满减行变细；三个变体只差文案 |
| `cart-item-group-default` | 尺寸 390×227 → 390×233 | 商品图 72/r2 → 75/r9（白底 + #F8F8F8 叠色）；商品名 500 → 400；划线价 10 号 #B3B3B3 → 12 号 #808080 | 截图容器高度变化（+6，两行商品图各 +3）＋真实视觉变化：商品图更大、圆角明显，标题不加粗，划线价更大更深 |
| `cart-item-group-with-expired` | 尺寸 390×249 → 390×252 | 同上（一行商品，+3）；失效区标题 14/16/500 #4D4D4D → 14/16/400 #1A1A1A；「清空失效商品」12 号灰 → 14 号红 | 截图容器高度变化（+3）＋真实视觉变化：「清空失效商品」变成红字 |
| `cart-settle-bar-default` | 4556 像素（0.19）不同 | 左内边距 9 → 18；「全选」14 #4D4D4D → 12 #1A1A1A；间距 12 → 6；结算按钮绿色 Large 30 → 红色渐变宽 105 高 42、16 号字 | 真实视觉变化：按钮变红变高、文字变大，全选右移 |
| `cart-settle-bar-empty` | 尺寸 390×49 → 390×55 | 同上；按钮高 30 → 42 撑高栏（没有「已减」行时栏高由按钮决定） | 截图容器高度变化（+6）＋真实视觉变化：禁用态是置灰的红色按钮「去结算」 |
| `cart-settle-bar-computed` | 4387 像素（0.18）不同 | 同 default | 真实视觉变化，同 default |

没有更新、仍在比较阈值内的示例（不带 `-u` 通过；带 `-u` 跑一遍也没有被改写，说明差异在比较器容差内）：`home-icon-grid-default`（渐变终点 #FAFAFC → #F5F5F5，ΔE2000 1.49）、`order-item-corridor-default`/`-with-tags`（叠色 #F7F7F7 → #F8F8F8）、`soul-recipe-default`（封面字重 500 → 600，示例封面是占位图，艺术字压在占位文字上）、`ingredient-nutrition-default`（只加了 `hit-area-min` 与 `relative`，伪元素没有绘制）。这几处由 `packages/blocks/test/browser/ddds-restore.test.tsx` 的计算样式断言守着。
