# 一级页骨架模板（PrimaryTemplate）设计规范

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；(d) 等由接手 T4 同日按新增的测试更新；只写仓库里能核实的内容）：
- (a) API：符合。购物车角标参数叫 `badge`、用 Badge 的数据形状（`primary.contract.ts:22`；接手 T4 按 CONVENTIONS §7 由 `cartBadge: number | string` 改过来，照 SecondaryTemplate；4 个一级页的 page.json 改为 `"badge": { "count": { "$var": "cartCount" } }`，提交 `eb98340`）。事件 `tabChange`（`{ key }`）符合；
- (b) 视觉证据：对照表 `docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md` §3.24（第 455–457 行）3 行；复验收逐行核对（`docs/superpowers/reports/2026-09-30-phase4-5-reacceptance-evidence/ra-logs/table-verify.txt`）：1 行不符（`底部导航.tsx:40-60`）、2 行没有出处；第 455 行仍写 375×812 视口，设计负责人 2026-09-30 决定 D-7 之后是 390×844；
- (c) 示例：契约变体 4 个（home、category、cart、mine），示例 4 个（`primary.demos.tsx:7`、`:25`、`:43`、`:61`），一一对应；
- (d) 测试：点击——`packages/blocks/test/browser/template-events.test.tsx:23`（点「分类」→ 恰好一次、`{ key: 'category' }`）、`:42`（不绑定时点击不抛错）；真实页面——`packages/page/test/browser/tab-change.test.tsx:12`、`:25`（购物车页、首页点「分类」后选中项真的切换）；键盘——`template-events.test.tsx:31`（聚焦「分类」按 Enter）；角标——`packages/blocks/test/blocks.test.tsx:928`、`packages/blocks/test/browser/blocks.test.tsx:494`（接手 T4）；
- 转为 stable 的条件：对照表按 ddds 逐行重做。

## 设计目标
为移动端 App 一级常驻 Tab 页面（首页、分类、购物车、我的）提供标准化容器骨架，统一参考机型视口 layout.screen（390×844，设计负责人 2026-09-30 决定 D-7）、顶部状态栏排版、内容区独立滚动锁、底部常驻 TabBar 与 iOS HomeIndicator。

## 关键参数
- `activeTab`: 当前选中的 Tab 项（`'home' | 'category' | 'eat' | 'rank' | 'cart' | 'mine'`），默认为 `'home'`。
- `header`: 顶部状态栏形态，支持 `'standard'`（标准占位白底）、`'immersive'`（绝对悬浮）与 `'none'`（无模板状态栏，适合有专用浸润背景的首页头部）。
- `statusBarTheme`: 状态栏颜色模式，`'light'`（白字反白）与 `'dark'`（黑字深色），默认为 `'dark'`。
- `badge`: 购物车 Tab 上的角标，Badge 数据形状（`{ count?, type?, max?, showZero?, text? }`，CONVENTIONS §7）；页面变量是数字时写 `{ "count": { "$var": "cartCount" } }`。原名 `cartBadge`（number | string），接手 T4 改。
- `showTabBar`: 是否渲染底部 TabBar（默认 `true`）。

## 事件
- `tabChange`: 底部 Tab 切换事件，载荷为 `{ key: string }`。

## 视觉与实现对照
- 底部 TabBar 图标采用 `TabBar` 内置的 `iconAsset`（`home`, `category`, `cart`, `mine`），1:1 还原 `~/App/ddds` 的原始多层切图与选中渐变底色效果。
- 零硬编码样式，所有尺寸与间距均来自 `@ddmc-ds/tokens`（`vars.layout.screen`、`vars.component['tab-bar']`）。
