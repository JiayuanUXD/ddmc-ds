# 分类主视图（CategoryView）设计规范

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；(d) 等由接手 T4 同日按新增的测试更新；只写仓库里能核实的内容）：
- (a) API：符合。事件 `subCategoryChange`（`{ id, name }`）、`subTagChange`（`{ tag }`）、`sortChange`（`{ sort }`）、`productPress`（`{ id, title }`）、`cartAdd`（`{ id, title, price }`）；`sort` 是英文键；
- (b) 视觉证据：对照表 `docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md` §3.14（第 343–345 行）3 行；复验收逐行核对（`docs/superpowers/reports/2026-09-30-phase4-5-reacceptance-evidence/ra-logs/table-verify.txt`）：3 行都不符（例如写「`width: 85, bg: #F7F8FA`（分类页.tsx:290）」，实为 `:368` 的 `#FAFAFA`；标条写 h16 w3，实为 `:389` 的 w3 h24，复验收 §3 C2 行）；
- (c) 示例：契约变体 1 个（default），示例 1 个（`category-view.demos.tsx:8`）；
- (d) 测试：点击——`packages/blocks/test/browser/interactions.test.tsx:68`–`:151`（二级分类切换与过滤、三级标签、价格/销量排序、空态、`subCategoryChange` 载荷）；接手 T4 补齐五个事件的点击与键盘用例：`packages/blocks/test/browser/event-payloads.test.tsx:68`–`:78`（`subCategoryChange` `{ id: 'live', name: '活鲜' }`、`subTagChange` `{ tag: '崇明好菜' }`、`sortChange` `{ sort: 'sales' }`、`productPress` `{ id: 'p1', title: '上海崇明本地茼蒿 200g' }`、`cartAdd` `{ id: 'p1', title: '上海崇明本地茼蒿 200g', price: '6.90' }`），由同文件「真实点击 → 事件与载荷」（`:200`）与「键盘触发」（`:210`，聚焦后按 Enter）两组逐条执行，断言恰好发出一次、载荷符合契约（接手 T4）；二级分类是 `role="tab"` 的原生按钮，同样按 Enter；
- 转为 stable 的条件：对照表按 ddds 逐行重做（每行可复核）；真实页面里右侧列表能滚动（复验收 §3 I4）。

## 设计目标
实现分类页的核心交互主视图：左侧二级品类纵向导航列表与右侧三级细分类目、排序切换与单列商品卡片流的双列联动。

## 关键参数
- `subCategories`: 二级类目列表（如：推荐、新品、活鲜、虾蟹、贝类等）。
- `activeSubCategoryId`: 当前选中的二级类目 ID。
- `subTags`: 三级分类筛选胶囊（如：崇明好菜、绿叶蔬菜等）。
- `activeSubTag`: 当前激活的三级标签。
- `sort`: 排序类型，`'default'`（综合）、`'sales'`（销量）、`'price'`（价格）。
- `products`: 商品列表数据，使用 `ProductCard`（`layout="single-col"`）承接展示。

## 交互事件
- `subCategoryChange`: 点击二级分类项触发，载荷 `{ id, name }`。
- `subTagChange`: 点击三级筛选胶囊触发，载荷 `{ tag }`。
- `sortChange`: 切换排序触发，载荷 `{ sort }`。
- `productPress`: 点击商品卡片进入商详，载荷 `{ id, title }`。
- `cartAdd`: 点击加购按钮触发，载荷 `{ id, title, price }`。

## 视觉与实现对照
- 左侧导航栏宽度为 `vars.dimension['85']`，背景使用 `vars.color.bg.page`；选中项背景为白色卡片底，左边缘带品牌绿指示竖条。
- 右侧商品单列采用 `ProductCard layout="single-col"`，高度自适应，底部分割线 `vars.color.line.card`。
- 100% 消费设计变量，零写死数值。

## 触控热区

三级胶囊行的祖先是 `overflow-x-auto`，胶囊之间只隔 `space.2`。胶囊视觉高 24px，「全部」宽约 38px，两向都扩不到 44px（CONVENTIONS §8.3/§8.4）。排序文字（综合 / 销量 / 价格）间距 `space.16`，横向扩到 44px 会互相重叠；纵向用 `hit-area-min-y` 扩到 44，视觉宽约 28px。
