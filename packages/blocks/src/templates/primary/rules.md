# 一级页骨架模板（PrimaryTemplate）设计规范

## 什么时候用

一级常驻 Tab 页（首页、分类、购物车、我的）的页面骨架：状态栏、独立滚动的内容区、底部常驻 TabBar。二级页、搜索页、半屏浮层、弹窗各有自己的骨架，不用这个。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 二级页、搜索页、浮层、弹窗也用它 → 只给一级 Tab 页；二级页用 `secondary`，浮层用 `sheet`
- `tabChange` 只写 `set activeTab`、不跳页 → 是假跳页（只切选中态、内容不变），要同时 `navigate { "$event": "page" }`；点当前已选中的 Tab 不发事件
- 还写 `cartBadge`（数字）→ 已改名 `badge`，用 Badge 数据形状 `{ count }`；页面变量写 `{ "count": { "$var": "cartCount" } }`
- 非首页设 `heroImage` → 它只给首页用，带黑色渐变遮罩，配 `header: 'none'`、状态栏由 HomeHeader 渲染；顶部装饰背景用 `pageBackgroundImage`（不带遮罩、不接收点击）
- 分类页用默认的 `scrollContent` → 分类页要设 `false`：固定头部，左侧导航与右侧商品列表各自滚动
- 楼层里自己加整屏夜间蒙层 → 骨架已统一加（浅色下不渲染）

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；(d) 等由接手 T4 同日按新增的测试更新；接手 T8 加 `heroImage` 后更新 (a)(c)(d)；只写仓库里能核实的内容）：
- (a) API：符合。购物车角标参数叫 `badge`、用 Badge 的数据形状（`primary.contract.ts:22`；接手 T4 按 CONVENTIONS §7 由 `cartBadge: number | string` 改过来，照 SecondaryTemplate；4 个一级页的 page.json 改为 `"badge": { "count": { "$var": "cartCount" } }`，提交 `eb98340`）。事件 `tabChange`（`{ key, page }`；整体评审 I-1 加 `page`：Tab 标识对应的页面，home/category/cart/profile 用页面 id、AI 位写中文页名「吃什么」，映射在 `index.tsx` 的 `TAB_PAGES`；点当前已选中的 Tab 不发事件）符合；接手 T8 新增可选 `heroImage: string`（`primary.contract.ts:32`，页面里写 `$asset`）：设置后在可滚动内容区最上层之下渲染设计稿首页头图（Figma AJikPirZmrpaP59L6Gqhnn 19356:26329）与黑色渐变遮罩，高 `primary-template.hero-height`（290px）、遮罩 `primary-template.hero-mask`，随内容滚动、在所有楼层之下（`index.tsx:28`，`HeroLayer`）；不传不渲染，其它一级页不变。首页 `content/pages/home/page.json` 传 `{ "$asset": "home/hero-bg.jpg" }`（设计导出的首页头图）；
- (b) 视觉证据：历史对照表（`docs/superpowers/reports/2026-09-29-phase4-5-evidence/`） §4.11 共 9 行（一致 8、偏差 1），`verify-table.mjs` 0 失败、不能自动核对的行有人工结论（接手 T14，证据 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/`）；偏差逐行写在表的「结论」列。旧表（复验收逐行核对 `docs/superpowers/reports/2026-09-30-phase4-5-reacceptance-evidence/ra-logs/table-verify.txt` 判为不符的行）已整篇替换；
- (c) 示例：契约变体 4 个（home、category、cart、mine），示例 4 个（`primary.demos.tsx:7`、`:25`、`:43`、`:61`），一一对应；`heroImage` 没有单独的变体与示例——楼层包不能引用 `content/assets` 的图片，示例 home 的说明文字写明真实首页另传 `heroImage`（接手 T8）；头图效果的截图在真实首页（文档站预览与导出页）；
- (d) 测试：点击——`packages/blocks/test/browser/template-events.test.tsx:23`（点「分类」→ 恰好一次、`{ key: 'category' }`）、`:42`（不绑定时点击不抛错）；真实页面——`packages/page/test/browser/tab-change.test.tsx:12`、`:25`（购物车页、首页点「分类」后选中项真的切换）；键盘——`template-events.test.tsx:31`（聚焦「分类」按 Enter）；角标——`packages/blocks/test/blocks.test.tsx:928`、`packages/blocks/test/browser/blocks.test.tsx:494`（接手 T4）；头图——`packages/blocks/test/browser/home-header.test.tsx:71`（只有一张头图 img，高 290px、object-fit: cover）、`:79`（遮罩含 rgba(0, 0, 0, 0.45)）、`:87`（第一个楼层中点 `elementFromPoint` 命中楼层而不是头图）、`:97`（随内容滚动）、`:112`（不传不渲染）（接手 T8）；
- 转为 stable 的条件：对照表已逐行重做（接手 T14，见 (b)），表里「偏差」行由设计负责人认可或修复。

## 设计目标
为移动端 App 一级常驻 Tab 页面（首页、分类、购物车、我的）提供标准化容器骨架，统一参考机型视口 layout.screen（390×844，设计负责人 2026-09-30 决定 D-7）、顶部状态栏排版、内容区独立滚动锁、底部常驻 TabBar 与 iOS HomeIndicator。

## 关键参数
- `activeTab`: 当前选中的 Tab 项（`'home' | 'category' | 'eat' | 'rank' | 'cart' | 'mine'`），默认为 `'home'`。
- `header`: 顶部状态栏形态，支持 `'standard'`（标准占位白底）、`'immersive'`（绝对悬浮）与 `'none'`（无模板状态栏，适合有专用浸润背景的首页头部）。
- `statusBarTheme`: 状态栏颜色模式，`'light'`（白字反白）与 `'dark'`（黑字深色），默认为 `'dark'`。
- `badge`: 购物车 Tab 上的角标，Badge 数据形状（`{ count?, type?, max?, showZero?, text? }`，CONVENTIONS §7）；页面变量是数字时写 `{ "count": { "$var": "cartCount" } }`。原名 `cartBadge`（number | string），接手 T4 改。
- `showTabBar`: 是否渲染底部 TabBar（默认 `true`）。
- `heroImage`: 首页头图地址（页面里写 `{ "$asset": "home/hero-bg.jpg" }`），只有首页用；设置后在内容最上方、所有楼层之下渲染头图 + 黑色渐变遮罩，随内容滚动。配合 `header: 'none'`，状态栏由首页头部楼层 HomeHeader 自己渲染（浅色）。接手 T8 新增。

## 事件
- `tabChange`: 底部 Tab 切换事件，载荷为 `{ key: string, page: string }`；点当前已选中的 Tab 不发。页面绑定写 `set activeTab = $event.key` + `navigate { "$event": "page" }`——只切选中态、页面内容不变是假跳页（整体评审 I-1），导出页如实提示「将跳转到 <页>」。

## 暗黑模式（组件暗黑模式 D3）

- 整屏 16% 黑蒙层由页面骨架统一加（设计负责人 2026-10-09）：根节点最后放 `NightDim`（`@ddmc-ds/ui`）。在 `DeviceProvider` 里（页面渲染器）由设备容器
  统一画一层（`z.night-dim`，盖住状态栏到横条、半屏面板与轻提示之上）；示例单独渲染时就地画在根节点里。不接收指针、`aria-hidden`，浅色下不渲染。
- 首页头图是「背景图」：头图与黑色渐变遮罩之上再叠一层 `ImageDim`（`color.overlay.image-dim`，夜间 60% 黑，对照表规则「背景图叠加60%的黑色」），浅色下不渲染。
- 状态栏 `statusBarTheme` 默认 `dark`（深色字）取 `color.text.primary`，暗黑模式下自动变浅色字；底部导航自带的横条不传 `mode`，跟随页面主题。

## 视觉与实现对照
- 底部 TabBar 图标采用 `TabBar` 内置的 `iconAsset`（`home`, `category`, `cart`, `mine`），渲染原始多层切图与选中渐变底色效果。
- 超市页传 `middleTab="store"`：中间位从「吃什么」换成吉祥物「叮咚便利」（`iconAsset: 'store'`），`activeTab="store"` 时对应页面 `supermarket`。
- 零硬编码样式，所有尺寸与间距均来自 `@ddmc-ds/tokens`（`vars.layout.screen`、`vars.component['tab-bar']`）。
- 首页头图（hero-bg.jpg，高 290、cover、靠上居中）→ `heroImage` + `primary-template.hero-height`；遮罩（`linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.12) 28%, rgba(0,0,0,0) 55%)`）→ `primary-template.hero-mask`。头图在所有内容之下：用「头图层在前、内容用 `relative` 包住」的绘制顺序，不需要负 z-index（接手 T8）。

可选pageBackgroundImage承载一级页顶部装饰背景，图片按原始宽高比铺满屏幕宽度，位于状态栏与所有内容之下，不接收点击，区别于首页heroImage的黑色遮罩。设置时标准状态栏容器透明；夜间复用ImageDim规则。未传该属性时保持原页面底色。购物车原图来源fucM4mOhsEJgHxHLEqcnhd 8259:99818，375×274，直接导出SVG保留渐变矩阵，未用设计稿截图充当素材。

## 最新购物车页面顺序与悬浮操作

按Figma fucM4mOhsEJgHxHLEqcnhd 8436:26705接入新页面。CartSettleBar可开启floatingActions并声明feedbackPress/feedbackClose；默认不影响其他页面。Primary内容区增加primary-scroll-content标识供同设备回顶定位，不改变已有滚动锁定。CartItemGroup支持rowGifts多件附属赠品；flush为无额外四周内层留白。没有实际反馈去向时入口纯展示，不绑定空toast或伪造提交成功。

## 购物车共享会话

interactiveCart=true时，在既有一级页骨架内提供CartSessionProvider，作用域限于当前页面实例；其他页面和单组件示例不启用。商品勾选、数量、已加购行及TabBar角标读取同一份会话数据；进入我常买再回购物车保留这些数据。外部状态选择器重挂载页面时仍按演示状态重新开始。
