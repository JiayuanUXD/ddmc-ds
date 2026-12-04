# 分类页头部（CategoryHeader）设计规范

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；(d) 等由接手 T4 同日按新增的测试更新；接手 T7 加选中语义后更新；只写仓库里能核实的内容）：
- (a) API：符合。事件 `categorySelect`（载荷 `{ id, label }`）、`searchPress`、`allPress`（无载荷）；一级分类行是 `role="tablist"`（`aria-label="一级分类"`），每项 `role="tab"` + `aria-selected`（`index.tsx:55`、`:73`–`:74`，接手 T7：以前只有视觉高亮，读屏与测试都看不出选中了哪个；视觉不变）；
- (b) 视觉证据：历史对照表（`docs/superpowers/reports/2026-09-29-phase4-5-evidence/`） §4.1 共 13 行，全部一致：接手整修 A 改正 6 处偏差（搜索区上下内边距 2 → 5、图标与文字间距 2 → 6、占位字 #4D4D4D → #808080、名称与「全部」字重 400 → 500（新增组件值 `category-header.label-text`、`category-header.all-text`）、头部下留白 3 → 9），`verify-table.mjs` 0 失败（接手 T14 建表，证据 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/`；整修 A 复跑 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15b-fixes/`）；计算样式用例 `packages/blocks/test/browser/restore.test.tsx`「建议修复 4」。旧表（复验收逐行核对 `docs/superpowers/reports/2026-09-30-phase4-5-reacceptance-evidence/ra-logs/table-verify.txt` 判为不符的行）已整篇替换；计算样式用例 `packages/blocks/test/browser/blocks.test.tsx:439`（渐变与一级分类行高 70px）；
- (c) 示例：契约变体 1 个（default），示例 1 个（`category-header.demos.tsx:7`）；
- (d) 测试：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:63`–`:65` 三条用例（`categorySelect` 载荷 `{ id: 'meat', label: '肉禽蛋' }`，目标按 `role="tab"` 找、`searchPress`、`allPress`），由同文件「真实点击 → 事件与载荷」（`:221`）与「键盘触发」（`:231`，聚焦后按 Enter）两组逐条执行，断言恰好发出一次、载荷符合契约（接手 T4、T7）；真实页面——`packages/page/test/browser/category-page.test.tsx:42`（点「肉禽蛋」→ 它 `aria-selected="true"`、「水产海鲜」变 false，点回恢复，接手 T7）；
- 转为 stable 的条件：对照表已逐行重做（接手 T14，见 (b)），偏差已在接手整修 A 修复；待设计负责人确认。

## 什么时候用

分类页顶部的搜索栏加一级分类横向滑动导航，放在分类页 `content` 的最前面，后面接 `CategoryView`。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 不传 `selectedId` → 默认值是 `veg`，一级分类 id 不叫它时没有选中项
- 图标选用：选中项用 `selectedIcon`，没有就退回 `icon`；未选中项反过来
- `categorySelect` 的载荷是 `{ id, label }`，`searchPress`、`allPress` 没有载荷；选中态由页面改 `selectedId`

## 设计目标
承接分类页顶部的全功能导航：状态栏区域渐变浸润、全局商品搜索入口、一级高频分类横向滑动胶囊与“全部”分类展开入口。

## 关键参数
- `searchPlaceholder`: 搜索框占位引导词，默认“请输入商品名称”。
- `categories`: 一级分类列表，包含 `id`、`label` 与可选切图。
- `selectedId`: 当前选中的一级分类 ID（受控，楼层自己不切换）。分类页绑定页面变量 `categoryId`，`categorySelect` → `set categoryId = $event.id`，同一个变量也传给 CategoryView 的 `activeCategoryId`（接手 T7，原来只弹 toast，选中项不变）。

## 交互事件
- `categorySelect`: 点击分类胶囊切换当前一级分类，载荷 `{ id, label }`。
- `searchPress`: 点击搜索框跳转至搜索页。
- `allPress`: 点击“全部”按钮展开全部分类抽屉/弹窗。
- 页面里 `allPress` 打开的是占位浮层 `allCategories`（接手 T5，D-6：浮层保留并标注）：全部分类面板本原型不实现，面板里只有 SheetTemplate 的 `placeholder` 说明（`content/pages/category/page.json`）。

## 视觉与实现对照
- 顶层使用 `vars.categoryHeader.bgGradient`（分类页顶部淡色渐变 #E1FCEC → #FFE9ED，Figma AJikPirZmrpaP59L6Gqhnn 19364:84030）作为浸润背景。
- 搜索区上下 `space.5`、左右 `space.9`（区高 42）；搜索条高 `size.32`、圆角 `vars.radius.full`、图标与文字间距 `space.6`，占位字 `type-standard-14 text-tertiary`（#808080）。
- 一级分类名称 `category-header.label-text`（11/14/500）；「全部」`category-header.all-text`（12/14/500）。头部下内边距 `space.9`（间距层，透明、露出渐变）。
- 零硬编码像素与字号，全部消费 `@ddmc-ds/tokens`。
- 暗黑模式（组件暗黑模式 D3）：头部渐变是「背景图」，背景最上面多叠一层纯色压暗（`withImageDim`，`color.overlay.image-dim`：浅色全透明、像素不变，夜间 60% 黑）。
  夜间稿分类页头部在渐变上叠的是 80% 黑，按对照表规则「背景图叠加60%的黑色」统一取 60%。

## 触控热区

搜索条视觉高 32px，和下面的分类行紧挨着，纵向扩展的下沿会被分类行抢走（CONVENTIONS §8.3），所以搜索条不挂 `hit-area-*`。横向已经超过 44px。「全部」用 `hit-area-min-s`，只往左扩。
