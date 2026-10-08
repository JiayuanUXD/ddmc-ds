# T14 对照表人工核对

`verify-table.mjs` 能自动核对「出处原文取值」与「设计变量」两头。下面这些行的「实现」一列不是设计变量（组件名、`layers.ts` 的百分比 inset、`<img>` 的样式、缺失的元素），脚本只核对了出处一头（ddds 文件:行或 Figma 节点里确有这些原文），实现一头由人逐行打开源码核对。每行的行号与 `verify.txt` 一致；脚本会检查这里有没有对应行号的结论，缺了就判 FAIL。

核对时的提交：本任务工作树 `fix/phase45-takeover` 的 `687aa5e`（对照表与本文件所在提交；核对的实现代码与它的父提交 `6bdadda` 相同，T14 没有改实现）。

| 行号 | 属性 | 为什么要人工核对 | 核对依据（实现源码） | 结论 |
|---|---|---|---|---|
| 2.1#5 | SearchBar 扫码图标 | 实现是 ui Icon | `packages/biz/src/search-bar/SearchBar.tsx` 扫码按钮里是 `<Icon name="Scanner" size={16} />`，与 ddds `搜索栏.tsx:27` 同名同尺寸 | 一致 |
| 2.3#9 | TodayFrenzy 副标题箭头 | 实现是 ui Icon | `packages/biz/src/today-frenzy/TodayFrenzy.tsx` 副标题后是 `<Icon name="Right 2" size={12} className="shrink-0" />`；ddds 是内联 6×10 svg、描边 #999（`今日疯抢.tsx:237-238`） | 偏差（与表中结论相同）：G11 要求图标一律用 `<Icon>`，图形相同、描边色不同，未处理 |
| 2.7#7 | IngredientBadge 箭头 | 实现是 ui Icon + 缩放 | `packages/biz/src/ingredient-badge/IngredientBadge.tsx:60-61`：`transform: 'scale(0.8333)'` 包着 `<Icon name="Right 2" size={12} />`，与 ddds `配料标识.tsx:24` 相同 | 一致 |
| 2.9#2 | ModuleTitle「今」 | 实现是 `layers.ts` 百分比 inset（P3-R20） | `packages/biz/src/module-title/assets/layers.ts` 第一项 `inset: '18.1818% 76.8583% 18.4955% 0%'`；按 60×22 容器换算：上 4÷22=18.1818%，右 (60−0−13.885)÷60=76.8583%，下 (22−4−13.931)÷22=18.4955%，左 0 | 一致 |
| 2.9#3 | ModuleTitle「日」 | 同上 | 第二项 `19.5909% 53.51% 18.4773% 27.5833%`：4.31÷22、(60−16.55−11.344)÷60、(22−4.31−13.625)÷22、16.55÷60 | 一致 |
| 2.9#4 | ModuleTitle「疯」 | 同上 | 第三项 `18.1818% 25.8983% 18.4955% 50.9333%`：4÷22、(60−30.56−13.901)÷60、(22−4−13.931)÷22、30.56÷60 | 一致 |
| 2.9#5 | ModuleTitle「抢」 | 同上 | 第四项 `18.1818% 0.28% 18.4955% 76.45%`：4÷22、(60−45.87−13.962)÷60、(22−4−13.931)÷22、45.87÷60 | 一致 |
| 2.9#6 | ModuleTitle 火焰 | 同上，另有旋转 | `FRENZY_FLAME.inset = '38.7727% 28.805% 20.1727% 59.8833%'`：8.53÷22、(60−35.93−6.787)÷60、(22−8.53−9.032)÷22、35.93÷60；`FRENZY_FLAME_TRANSFORM = 'rotate(-11.31deg)'`，与 ddds `模块标题.tsx:80` 相同 | 一致 |
| 3.2#4 | HomeBanner 图片铺满 | 实现是 `<img>` 样式 | `packages/blocks/src/home-banner/index.tsx`：`<img>` 的 `width: '100%'`、`display: 'block'`、`objectFit: 'cover'`；外层左右 `space.9`，390 宽下图片宽 372 | 一致 |
| 3.12#2 | RichTextDetail 通栏宽度 | 实现是「不加左右外边距」 | `packages/blocks/src/rich-text-detail/index.tsx` 外层只有 `marginTop: vars.space['9']`，没有左右外边距，宽度随页面（390） | 一致（D-7：ddds 注释按 375 画布） |
| 3.12#3 | RichTextDetail 详情长图 | 实现是 `<img>` 样式 | 同文件 `<img>` 的 `display: 'block'`、`width: '100%'`、`height: 'auto'`，与 ddds `图文详情/index.tsx:23` 相同 | 一致 |
| 4.2#4 | CategoryView 选中标条 | 实现里没有这个元素 | `packages/ui/src/tabs/Tabs.tsx:100-125` 竖排分支只画按钮底色与文字，没有 3×24 标条；`packages/blocks/src/category-view/index.tsx` 直接用 ui Tabs，也没有另画 | 偏差（与表中结论相同）：缺 ddds `分类页.tsx:389-390` 的选中标条，列入报告「建议修复」 |
| 4.5#6 | CartSettleBar 结算按钮 | 实现是 ui Button | `packages/blocks/src/cart-settle-bar/index.tsx` 用 `<Button variant="primary" size="large">`；`packages/ui/src/button/Button.tsx:40` large 是 `h-30`，`:76` primary 底是 `gradient.brand`（绿） | 偏差（与表中结论相同）：ddds 是宽 105、红色渐变 #ff5758→#ef3d3e、内边距 12/14 的按钮（`购物车.tsx:535-537`），列入报告「建议修复」 |
| 4.8#4 | ProfileServiceGrid 图标图片 | 实现是 `<img>` 样式 | `packages/blocks/src/profile-service-grid/index.tsx:32`：`<img className="block" style={{ maxWidth: '100%', maxHeight: '100%' }} />`，放在 40×40 居中容器里 | 一致（ddds 给原宽高加 `contain`，结果相同） |
| 5.7#7 | OrderRiderPanel 未读角标 | 实现是 ui Badge | `packages/blocks/src/order-rider-panel/index.tsx:87`：`<Badge count={c.badge} bordered className="absolute top-0 left-16" />`；ui Badge 数字小号 16、#FF3133 | 偏差（与表中结论相同）：帧里 15、#FF4D4D，已写进 rules.md |
| 5.9#7 | OrderRewardEntry 箭头 | 实现是 ui Icon | `packages/blocks/src/order-reward-entry/index.tsx`：`<Icon name="Right 2" size={16} className="icon-primary" />`；`packages/blocks/test/browser/order-detail-blocks.test.tsx`「20g饲料待领取」用例断言与 Icon「Right 2」16 同一图形、宽 16、与文字间距 3（本任务前置提交 `6bdadda` 补的断言） | 一致 |
| 5.10#4 | AdSlot 默认图 | 实现是切图资产 | `packages/blocks/src/ad-slot/index.tsx:6` 引 `./assets/placeholder.png`；`shasum` 与 `t10-figma/images/25708-176020.png` 同为 `e0551df902513ad0e64306e288beadfdb1901951`（逐字节搬运） | 一致 |
| 5.10#5 | AdSlot 图片铺满 | 实现是 `<img>` 样式 | 同文件 `:26`：`className="block h-full w-full object-cover"`，卡片高 `ad-slot.height` 75 | 一致 |
| 5.15#4 | NavBar 客服图标 | 实现是 ui Icon | `packages/ui/src/nav-bar/NavBar.tsx` `showService` 分支：`<Icon name="Headphones" size={24} className={iconClassName} />`，standard 外观下 `iconClassName` 是 `icon-primary`（#1A1A1A） | 偏差（与表中结论相同）：帧里弧线 `I25708:176044;994:21744` 描边 #333333，图标库图形整枚 #1A1A1A，不处理 |
| 5.15#6 | NavBar 标题栏高 | 实现是布局推出的高度 | `NavBar.tsx` 左右两栏 `px-9 py-9`、图标 24，高 9 + 24 + 9 = 42；与帧 `25708:176038` 390×42、ddds `标题栏.tsx:4`「高度 42px」一致 | 一致 |
