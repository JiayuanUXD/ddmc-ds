# 分类主视图（CategoryView）设计规范

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；(d) 等由接手 T4 同日按新增的测试更新；接手 T7 加一级分类与滚动后再更新；只写仓库里能核实的内容）：
- (a) API：符合。事件 `subCategoryChange`（`{ id, name }`）、`subTagChange`（`{ tag }`）、`sortChange`（`{ sort }`）、`productPress`（`{ id, title }`）、`cartAdd`（`{ id, title, price }`）；`sort` 是英文键；接手 T7 新增可选 props `categoryId`（本份数据所属的一级分类）与 `activeCategoryId`（页面当前选中的一级分类），两者都给且不相等时显示已有空态「该分类下暂无商品」（`index.tsx:62`–`:63`）；楼层定义带 `fillHeight: true`（`index.tsx:217`，见 `define.ts` 的 `BlockDef.fillHeight`），在一级页骨架 `scrollContent: false` 的内容区里吃满剩余高度；
- (b) 视觉证据：历史对照表（`docs/superpowers/reports/2026-09-29-phase4-5-evidence/`） §4.2 共 13 行（一致 12、偏差 1；接手 T16 补「选中行阴影」一行：侧栏底色 #FAFAFA 按 G5 复用 `color.bg.page` #F5F5F5，ΔE2000 1.02，小偏差不处理），`verify-table.mjs` 0 失败（接手 T14 建表，证据 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/`；整修 A 复跑 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15b-fixes/`）。接手整修 A 改正：二级分类侧栏不再用 ui `Tabs`（竖排宽 124、没有选中标条），在楼层里自己实现——宽 85（`category-view.sidebar-width`）、行高 48、选中行白底 + 左侧 3×24 绿色标条（右侧圆角 2）+ 淡阴影（`category-view.sidebar-active-shadow`，接手 T16 补）、文字 12/14（选中 500，`category-view.sidebar-active-text`）；保持 `role="tablist"`/`tab`、`aria-selected`、上下方向键（自动激活，与 ui Tabs 相同，用 ui 的 `useRovingFocus`）。三级标签栏高 40、标签间距 6、标签高 22 圆角 3；排序栏高 32、左右 9、0.5 下分隔线（内侧阴影画）、排序文字 12/14。计算样式用例 `packages/blocks/test/browser/restore.test.tsx`「建议修复 5」；T7 的交互用例（`interactions.test.tsx`、`category-page.test.tsx`）不改、全部通过。旧表（复验收逐行核对 `docs/superpowers/reports/2026-09-30-phase4-5-reacceptance-evidence/ra-logs/table-verify.txt` 判为不符的行）已整篇替换；
- (c) 示例：契约变体 1 个（default），示例 1 个（`category-view.demos.tsx:8`）；接手 T7 的两个新 props 不改示例（示例不传，行为不变，截图基准不变）；
- (d) 测试：点击——`packages/blocks/test/browser/interactions.test.tsx:68`–`:151`（二级分类切换与过滤、三级标签、价格/销量排序、空态、`subCategoryChange` 载荷）；接手 T4 补齐五个事件的点击与键盘用例：`packages/blocks/test/browser/event-payloads.test.tsx:68`–`:78`（`subCategoryChange` `{ id: 'live', name: '活鲜' }`、`subTagChange` `{ tag: '崇明好菜' }`、`sortChange` `{ sort: 'sales' }`、`productPress` `{ id: 'p1', title: '上海崇明本地茼蒿 200g' }`、`cartAdd` `{ id: 'p1', title: '上海崇明本地茼蒿 200g', price: '6.90' }`），由同文件「真实点击 → 事件与载荷」（`:221`）与「键盘触发」（`:231`，聚焦后按 Enter）两组逐条执行，断言恰好发出一次、载荷符合契约（接手 T4）；二级分类是 `role="tab"` 的原生按钮，同样按 Enter；滚动——`packages/blocks/test/browser/category-scroll.test.tsx:38`（CategoryHeader + 8 个商品放进一级页骨架，右侧列表 scrollHeight > clientHeight，滚到底后最后一个商品卡片下沿不低于 TabBar 顶边，接手 T7）；真实页面——`packages/page/test/browser/category-page.test.tsx:30`（同一滚动断言）、`:42`（切到「肉禽蛋」显示空态、切回「水产海鲜」恢复列表）、`:64`（加购后 TabBar 角标加一）；
- 转为 stable 的条件：对照表已逐行重做（接手 T14，见 (b)），偏差已在接手整修 A 修复（侧栏底色 ΔE2000 1.02 按 G5 归并）；待设计负责人确认（复验收 §3 I4「真实页面里右侧列表能滚动」已由接手 T7 完成）。

## 什么时候用

分类页的主体：左侧二级类目导航，右侧是三级胶囊筛选和商品单列流。放在分类页 `content` 里 `CategoryHeader` 之后。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 以为选中态一定要页面管 → `activeSubCategoryId`、`activeSubTag`、`sort` 传了就是受控，楼层不再自己切；不传则楼层自己维护（默认选中第一个二级分类、第一个三级标签、排序 `default`）
- 商品没写 `subCategoryIds` → 在所有二级分类下都显示；写了才只在对应二级分类下显示
- `categoryId` 和 `activeCategoryId` 都传且不相等 → 右侧显示空态，商品不渲染
- 排序：`price` 按价格数值升序，`sales` 按 `salesCount` 降序（缺省按 0），`default` 保持原顺序

## 设计目标
实现分类页的核心交互主视图：左侧二级品类纵向导航列表与右侧三级细分类目、排序切换与单列商品卡片流的双列联动。

## 关键参数
- `subCategories`: 二级类目列表（如：推荐、新品、活鲜、虾蟹、贝类等）。
- `activeSubCategoryId`: 当前选中的二级类目 ID。
- `subTags`: 三级分类筛选胶囊（如：崇明好菜、绿叶蔬菜等）。
- `activeSubTag`: 当前激活的三级标签。
- `sort`: 排序类型，`'default'`（综合）、`'sales'`（销量）、`'price'`（价格）。
- `products`: 商品列表数据，使用 `ProductCard`（`layout="single-col"`）承接展示。
- `categoryId` / `activeCategoryId`（接手 T7）: 本份数据所属的一级分类、页面当前选中的一级分类。页面只有一个一级分类的数据时（分类页 mock 只有「水产海鲜」），切到别的一级分类如实显示已有空态「该分类下暂无商品 / 换个分类看看吧」，不编造其它分类的商品。分类页把 `activeCategoryId` 与 CategoryHeader 的 `selectedId` 绑定同一个页面变量 `categoryId`。

## 交互事件
- `subCategoryChange`: 点击二级分类项触发，载荷 `{ id, name }`。
- `subTagChange`: 点击三级筛选胶囊触发，载荷 `{ tag }`。
- `sortChange`: 切换排序触发，载荷 `{ sort }`。
- `productPress`: 点击商品卡片进入商详，载荷 `{ id, title }`。
- `cartAdd`: 点击加购按钮触发，载荷 `{ id, title, price }`。
- 三级标签与排序项的选中态用 `aria-pressed` 报给读屏（选中 `true`、其余 `false`），不只靠颜色（接手 T16 逐页点击发现；用例 `packages/blocks/test/browser/interactions.test.tsx`「三级标签与排序项的选中态报给读屏」）。
- 二级分类、三级标签、排序在不传受控值时由楼层自己维护（非受控），分类页不再给 `subCategoryChange`/`subTagChange`/`sortChange` 绑只弹 toast 的动作（P9，接手 T7）。

## 布局：在一级页里独立滚动（接手 T7，评审 I4）

分类页用一级页骨架 `scrollContent: false`：头部固定，内容区是等高的 `flex flex-col overflow-hidden`。楼层外包的 `data-ddmc-block` 元素原来是普通块，楼层被内容撑高、超出部分被内容区裁掉，右侧列表 `scrollHeight === clientHeight`，滚不动（复验收 `ra-cat-scroll*.mjs` 实测）。现在楼层定义带 `fillHeight: true`，外包元素是 `flex flex-1 flex-col min-h-0`，楼层根节点 `flex-1` 拿到确定高度，右侧商品列表（`flex-1 overflow-y-auto`）在剩余高度里独立滚动。

## 视觉与实现对照
- 左侧导航栏宽度为 `vars.categoryView.sidebarWidth`（85，设计取值），背景使用 `vars.color.bg.page`；选中项背景为白色卡片底、左边缘带品牌绿指示竖条，并有一层很淡的阴影 `vars.categoryView.sidebarActiveShadow`（`-1px 5px 14px -14px rgba(0,0,0,0.38)`；接手 T16 按整修 A 评审 Minor-1 补上，用例 `restore.test.tsx`「选中行淡阴影」）。
- 右侧商品单列采用 `ProductCard layout="single-col"`，高度自适应，底部分割线 `vars.color.line.card`。
- 100% 消费设计变量，零写死数值。

## 触控热区

三级胶囊行的祖先是 `overflow-x-auto`，胶囊之间只隔 `space.6`（设计取值）。胶囊视觉高 22px（`category-view.sub-tag-height`），「全部」宽约 38px，两向都扩不到 44px（CONVENTIONS §8.3/§8.4）。排序文字（综合 / 销量 / 价格）间距 `space.16`，横向扩到 44px 会互相重叠；纵向用 `hit-area-min-y` 扩到 44，视觉宽约 28px。

## 空态留白（2026-11-03）

空态容器上下内边距使用 `category-view.empty-state-padding-y`（30px，引用 `dimension.30`）。从现有实现迁移为组件变量，取值与浅色、深色外观保持不变。
