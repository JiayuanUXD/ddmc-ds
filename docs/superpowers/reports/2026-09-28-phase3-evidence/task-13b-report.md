# Task 13b report — Swiper、ImageViewer、InfiniteScroll（antd 封装）

Base commit: `8845289` (13a complete). Final commit: `e3ad9ef`. Three commits, one per component:

| 组件 | commit | 文件数 |
|---|---|---|
| Swiper | `6ebd179` | 19 |
| ImageViewer | `1cf2a28` | 23 |
| InfiniteScroll | `e3ad9ef` | 11 |

## 1. 概述

按 task-13-rulings.md 13b 裁决，实现三个 antd-mobile 封装组件：`Swiper`、`ImageViewer`、
`InfiniteScroll`。三个组件都是**封装**（不是自研）——本任务没有出现需要触发总体架构方案 §5.3 退出
条件（"需要大面积覆盖内部结构"）的情况，但过程中通过 TDD 发现并修复了多处真实的 antd-mobile
缺陷/限制（完整列表见 §2 各组件的"决策"小节，逐条的"先测出问题、再修复"过程见 §4），其中 ImageViewer
的 `aria-hidden` 问题是一处真正的 WAI-ARIA 违反，不只是测试方法论层面的问题。

`~/App/ddds` 里**没有任何组件真正实现了这三种交互**：

- 首页 Banner 是静态单图（`~/App/ddds/src/dev/pages/首页.tsx:309-318`），没有轮播/切换。
- 商品主图区只渲染 `p.图片[0]`（`~/App/ddds/src/blocks/商品主图区/index.tsx:30`），没有点击放大。
- 整个仓库没有任何"滚动到底部加载更多"的代码（`触底`/`上拉`/`加载更多`/`loadMore`/
  `IntersectionObserver`/`infinite` 全文搜索 0 命中，唯一一个"infinite"命中是 Toast 加载图标的
  CSS `animation: ... infinite`，与分页无关）。

因此三个组件都没有 ddds 视觉证据表（Task 14 通常需要的"ddds 值 → 新 token → 匹配"逐行对照，本次
只能给出"ddds 没有这个东西"的证据，见 §6）。Swiper 的指示点样式是唯一例外——虽然 ddds 没有真正的
图片轮播，但 ddds 里存在一个可比对的圆点分页指示器（关联推荐区块），本任务用它作为最接近的同类
证据（见 §6.1）。

## 2. 各组件：封装 vs 自研，及关键决策

### 2.1 Swiper —— 封装 `antd-mobile/Swiper`

未触发 §5.3 自研退出条件：`Swiper`/`Swiper.Item` 除了不支持透传 `role`（`NativeProps` 类型只有
`className`/`style`/`tabIndex`/`AriaAttributes`），没有其它功能缺口，`aria-roledescription`/
`aria-label` 都能正常透传。缺的 `role="region"`/`role="group"` 通过在外层/`Swiper.Item` 内部包一层
我们自己的 `<div role=...>` 补齐——**常规组件组合，不是查询/篡改 antd 内部结构**。

关键决策（完整证据见 `packages/ui/src/swiper/rules.md`）：
1. 指示点样式映射到设计变量：颜色改用 `light.*` 白色阶梯（原因见 §6.1），几何复用关联推荐圆点证据。
2. carousel 语义（`role=region`/`group` + `aria-roledescription`）靠外层包装元素补齐。
3. 自动播放悬停/焦点暂停靠外层 `paused` 状态 + `autoplay={autoplay && !paused}`，antd 本身不提供。
4. **`className`/`style` 必须落在 `<AntdSwiper>` 本身，不能放外层包装 div**——`.adm-swiper` 自己
   重新声明了 `--height`/`--width`/`--border-radius`/`--track-padding`，写在祖先节点上不生效（TDD
   测出，见 §4）。
5. `Swiper.Item` 内部插入的 `role=group` 包装层必须显式 `h-full w-full`，否则会打断 antd 的
   `height:100%` 百分比继承链路，内容没有固有宽高时会塌缩成 0（TDD 测出，见 §4）。

### 2.2 ImageViewer —— 封装 `antd-mobile/ImageViewer.Multi`

未触发 §5.3 自研退出条件：`Slide`/`Slides` 用 `@use-gesture/react` 实现的双指缩放/拖动/边界回弹/
左右切换价值高、实现复杂，是封装而不是自研的主要理由（对比 Dialog 的 `CenterPopup`/`Mask` 除了一个
ddds 不需要的动效没有任何价值）。

统一走 `ImageViewer.Multi`（不区分单图/多图两个 antd 组件），单图传长度为 1 的 `images` 数组。

关键决策与**三个在 TDD 中发现的真实 antd-mobile 缺陷**（完整证据见
`packages/ui/src/image-viewer/rules.md`）：

1. **`Mask` 根节点硬编码 `aria-hidden="true"`，`MaskProps` 没有任何 prop 能关掉它**——这会让整个
   弹层子树（含 `renderFooter` 渲染的关闭按钮）对无障碍树不可见，是"`aria-hidden` 元素不能包含
   可聚焦元素"这条 WAI-ARIA 规则的真实违反，不只是测试问题（真机场景是屏幕阅读器用户能 Tab 到一个
   "不存在"的按钮）。修复：焦点管理 effect 里通过 `footerRef.current?.closest('.adm-mask')` 精确
   移除这一个属性。
2. **`.adm-image-viewer-content` 默认 `width:100vw; height:100vh`（视口单位，不是容器相对）**——
   即使 `.adm-mask` 已经改成相对设备容器定位，子节点仍然按浏览器窗口大小撑出，超出 375×812 边界，
   关闭按钮被顶到可视区域外点不到。改成 `100%` 后还不够：父节点 `.adm-mask-content`（antd 内部
   渲染，无 `className` 透传入口）自己没有设置任何高度，`height:100%` 依然拿不到参照对象，需要
   再用祖先选择器单独给 `.adm-mask-content` 补 `height:100%`。
3. **打开时聚焦关闭按钮，如果只在 effect 里读一次 `footerRef.current` 会扑空**——`Mask` 内部
   `active` 状态由淡入 spring 的 `onStart` 回调异步置真（`ShouldRender` 只在 `active` 为真时才
   渲染 children），"从 `visible=false` 切到 `true`"这个动作的同一次 React 提交里 `active` 还没
   跟上，`renderFooter` 还没渲染出来。改成 `requestAnimationFrame` 重试（最多 30 帧）。

其余决策：关闭按钮放在 antd 唯一暴露的 `renderFooter` 插槽（没有右上角插入点）；单图隐藏 antd 内置
的 "N/M" 计数器；每次打开用 `ref.swipeTo(defaultIndex, true)` 显式跳回 `defaultIndex`（antd 内部
索引只在挂载时读一次）；焦点管理/Escape 关闭自己实现（`Mask`/`Slide`/`Slides` 全文没有任何
`keydown`/`focus()`，同 Dialog 自研决策的证据同一个模式，但这里价值判断的结论是封装而不是自研）。

已知限制（不在本任务范围内解决）：`Slide` 渲染的 `<img alt={image}>` 固定用 URL 本身做 `alt`，
antd 没有暴露单独设置 `alt` 的 props。

### 2.3 InfiniteScroll —— 封装 `antd-mobile/InfiniteScroll`

未触发 §5.3 自研退出条件，且几乎不需要任何覆盖：`InfiniteScrollProps` 的 `NativeProps` 不带任何
自定义 CSS 变量，`data-*` 通过 `withNativeProps` 正常转发（观测标记直接落在真实 DOM，不需要
Toast/ImageViewer 那种占位元素技术）。滚动容器识别完全依赖 antd 自己的 `getScrollParent`（从
`InfiniteScroll` 节点向上找最近的 `overflow-y:auto/scroll/overlay` 且 `scrollHeight>clientHeight`
的祖先，找不到才退回 `window`）——不需要任何 `getContainer`/`useDeviceContainer` 接线。

关键决策（完整证据见 `packages/ui/src/infinite-scroll/rules.md`）：
1. 文案通过自定义 `children` 渲染函数提供，不用 antd 默认的 `InfiniteScrollContent`——默认"加载中"
   （`locale.common.loading`）没有省略号，与任务要求的"加载中…"不同，且默认渲染带 `DotLoading`
   动画，会让截图测不稳定（逐帧变化）。
2. 加载失败分支（不在本任务裁决范围，但 antd 确实会把 `failed`/`retry` 回传）复用 antd 自己的
   官方中文翻译（`useConfig().locale.InfiniteScroll`），不是新编文案；重试用 `Pressable`，不是
   antd 默认的裸 `<a onClick>`。
3. 没有 `<kebab>.css`：本组件不需要映射任何 antd CSS 变量（NativeProps 不带自定义变量，文案又是
   自己的渲染函数，不消费 antd 默认样式），是"先考虑映射 CSS 变量、不够再升级"这条覆盖纪律下的
   正常结论，不是遗漏。

## 3. Token → antd CSS 变量映射

### Swiper（`packages/ui/src/swiper/swiper.css`，作用域 `.ddmc-swiper`/`.ddmc-swiper .adm-page-indicator`）

| antd CSS 变量 | 映射到的设计变量 | 解析值 |
|---|---|---|
| `--dot-color` | `--swiper-indicator-dot-color` = `color.white.1000-a35` | `rgba(255,255,255,0.35)` |
| `--active-dot-color` | `--swiper-indicator-active-dot-color` = `color.white.1000` | `#FFFFFF` |
| `--dot-size` / `--active-dot-size` | `--swiper-indicator-dot-size` = `size.6` | `6px`（两者用同一个变量，见 §2.1 决策 1） |
| `--dot-border-radius` / `--active-dot-border-radius` | `--swiper-indicator-dot-radius` = `radius.full` | `9999px` |
| `--dot-spacing` | `--swiper-indicator-dot-spacing` = `space.6` | `6px` |

指示点**位置**（水平轮播默认贴底 6px）与 `--height`/`--width`/`--border-radius`/`--track-padding`
未覆盖，保留 antd 默认——ddds 没有可比对证据。

### ImageViewer（`packages/ui/src/image-viewer/image-viewer.css`，作用域 `.ddmc-image-viewer`）

| antd CSS 变量/属性 | 覆盖为 | 原因 |
|---|---|---|
| `.adm-mask` 的 `--z-index` | `var(--z-image-viewer)`（新 semantic token，260，介于 `z.dialog` 250 与 `z.toast` 300 之间） | 与其它浮层的层级策略一致（Toast 始终最上层） |
| `.adm-mask` 的 `position` | `fixed` → `absolute; inset:0` | 相对设备容器定位/裁切，同 Sheet |
| `.adm-mask-content` 的 `height` | 补 `100%`（antd 原本没有设置） | 见 §2.2 决策 2 |
| `.adm-image-viewer-content` 的 `width`/`height` | `100vw`/`100vh` → `100%`/`100%` | 见 §2.2 决策 2 |
| `.adm-image-viewer-indicator` 的 `display` | 单图时 `none` | 单图无"切换到第几张"概念 |

遮罩不透明度保留 antd 内置的 `opacity="thick"` 预设（0.75），未复用 `color.overlay.mask`（0.5，
用于 Sheet/Dialog）——ddds 没有全屏看图组件可比对，全屏看图场景需要更深背景突出图片，这是合理沿用
antd 自身预设，不是遗漏，已在 `ImageViewer.tsx` 顶部注释说明。

### InfiniteScroll

无 CSS 覆盖（见 §2.3 决策 3）。

## 4. TDD 证据

三个组件均先写测试（红），再实现/修复（绿）。除常规的"先写测试、组件还不存在所以编译失败"这类
scaffold 阶段的红以外，以下是**实现存在之后**、测试真正跑出失败的例子（证明测试在测真实行为，
不是形式主义）：

1. **Swiper 指示点颜色/大小**：第一版 `swiper.css` 把变量写在祖先 `.ddmc-swiper` 上，截图基准显示
   指示点是 antd 默认的蓝色（`#1677ff`）/灰色（`#cccccc`），不是设计变量颜色——用 Python 脚本读取
   截图像素精确验证（`(22,119,255)=#1677FF`、`(204,204,204)=#CCCCCC`），确认后改成
   `.ddmc-swiper .adm-page-indicator` 复合祖先选择器，重新生成基准图，像素验证吻合
   `color.white.1000`/`color.white.1000-a35` 的期望值。
2. **Swiper 高度链路**：新增"幻灯片内容没有固有宽高时也能撑满高度"用例（纯色 `div` + 显式
   `--height:200px`），第一版实现测出高度是 0（`expected 0 to be greater than 190`），定位到
   `className`/`style` 挂在了外层包装 div 而不是 `<AntdSwiper>` 本身，修复后通过。
3. **Swiper `swipeNext`/`swipePrev` 连续调用**：`ref.swipeNext(); ref.swipeNext()` 背靠背调用，
   第二次的 `onIndexChange` 没有触发（`expected 2 to be 1`）——定位到 antd 内部靠读取弹簧动画的
   实时位置换算下一个目标索引，弹簧还没转到位时第二次调用算出同一个目标，变成静默空操作；测试改为
   每次调用之间等弹簧落定（400ms），修复的是测试对真实动画时序的假设，不是组件代码本身有 bug。
4. **ImageViewer 点击关闭按钮**：`.click()`/`{force:true}` 都超时（"waiting for locator..."），
   diagnostic 确认 `document.querySelectorAll` 能找到按钮但 Playwright 的 `getByRole` 找不到——
   定位到 `.adm-mask` 的 `aria-hidden="true"` 让整个子树对无障碍树不可见，修复后（effect 里移除
   该属性）测试通过。
5. **ImageViewer 布局**：同一条诊断过程中，临时调试用例打印 `getBoundingClientRect`，发现在修复
   `aria-hidden` 之前先修复了 `100vw/100vh` 与 `.adm-mask-content` 缺失高度两处布局问题（关闭按钮
   一度被撑到设备容器外）。
6. **ImageViewer 焦点移入**：`打开时焦点移入关闭按钮`（先挂载 `visible=false`、点击触发按钮后再
   变 `true`）用例超时（`.toHaveFocus()` 15 秒未通过），定位到 `Mask` 内部 `active` 状态异步生效，
   `footerRef.current` 在 effect 运行时还是 `null`；改成 `requestAnimationFrame` 重试后通过。
7. **跨测试污染（最重要的一个发现）**：把 Swiper 的截图示例加进 `components.test.tsx` 共用的
   "每个契约每个示例截图一次"循环后（哪怕只加 2 个纯截图用例，不含任何交互测试），该文件里一批
   完全不相关的组件（badge/button/tag/segmented-filter 等，与 Swiper 无任何代码关联）的截图基准
   在跑**整份文件**时随机测不准（元素高度比基准矮 2-4px，如 `button-primary-medium` 26px→24px）；
   单独用 `-t` 过滤跑这些用例、或只跑 Swiper 自己的用例都正常。用二分法逐步剥离（先移除交互测试、
   再移除 demoSets 条目、再对照"加两个无关 dummy it() 是否也复现"）定位到根因：`antd-mobile` 的
   ESM 入口无条件 `import './global'`，往当前页面的 `<head>` 注入 `es/global/global.css`，其中
   `body { font-family: var(--adm-font-family); font-size: var(--adm-font-size-main); ... }`
   覆盖了整个共享测试页面的排版基线，而 `components.test.tsx` 此前从未有任何组件 `import
   antd-mobile`。移除后（Swiper/ImageViewer/InfiniteScroll 全部改为独立测试文件，不进
   `components.test.tsx`）问题消失，验证过两次（重复跑 `pnpm --filter @ddmc-ds/ui run test` 结果
   稳定一致）。

## 5. 完整测试结果

最终状态（commit `e3ad9ef`），`pnpm -r run test` 全绿，重复跑两次结果一致：

| 包 | 测试数 |
|---|---|
| packages/tokens | 124 |
| packages/ui | 1109 |
| packages/biz | 86 |
| packages/blocks | 138 |
| packages/page | 236 |
| tools/figma | 373 |
| tools/structure | 616 |
| tools/governance | 70 |
| tools/token-lint | 124 |
| apps/export | 48 |
| apps/docs | 298 |
| **合计** | **3222** |

`packages/ui` 新增测试细分：
- Swiper：8 个交互用例（含"幻灯片没有固有宽高也能撑满高度"回归用例）+ 2 个截图基准 = 10
- ImageViewer：8 个交互用例 + 2 个截图基准 = 10
- InfiniteScroll：6 个交互用例 + 2 个截图基准 = 8
- 目录测试（catalog.test.ts / contracts.test.ts / browser/catalog.test.tsx）新增断言覆盖三个新契约

`pnpm -r run typecheck`：11/11 包全部 Done，0 错误。

`pnpm lint:tokens`：检查 284 个文件，没有发现写死的数值。

`pnpm check:pages`：检查 1 个页面，没有发现问题。

`pnpm manifest`：组件数随每次提交递增 37（Swiper 提交后实测）→38（ImageViewer 提交后实测）→39
（InfiniteScroll 提交后实测，最终值），任务开始前的基线按"37 减去 Swiper 自己这 1 个契约"推得为 36，
未单独在改动前重新跑一次 manifest 核实（当时的中间状态已经过去，不影响最终数字的正确性）。设计
变量数：607（Swiper 提交后实测，含 `swiper.json` 新增的 5 个指示点变量）→608（ImageViewer 提交后
实测，+`z.image-viewer`）→608（InfiniteScroll 提交后不变，未新增任何 token）。10 个楼层/骨架、
1 个页面全程不变。

`pnpm export product-detail`：721 KB（与本任务开始前一致，未变化——product-detail 页面本身不消费
这三个新组件，符合按页打包预期）。

`pnpm docs:build`：构建成功。`apps/docs/test/build-lazy.test.ts` 的首屏入口预算按 Task 8 起的
惯例上调：740314 → 744193 字节（+3879，两个组件的契约变体经清单被首屏间接引用），阈值从 744000
上调到 748000（留约 3807 字节余量，延续历次"留 3350-4200 字节"的做法）；InfiniteScroll 落地后
实测未继续增长超阈值（同一次 `pnpm -r run test` 里 `apps/docs` 全绿，未再触发这条断言）。

## 6. ddds 对照表

### 6.1 Swiper

| 属性 | ddds 值（file:line） | 新 token | 解析值 | 匹配 |
|---|---|---|---|---|
| 首页 Banner 是否有轮播 | 无——静态单图，`~/App/ddds/src/dev/pages/首页.tsx:309-318` | — | — | N/A（ddds 未实现） |
| 商品主图区是否有轮播 | 无——只渲染 `p.图片[0]`，`~/App/ddds/src/blocks/商品主图区/index.tsx:30`；对应新仓库 `packages/blocks/src/product-gallery/rules.md:13`（"当前只展示 images[0]，其余留待后续阶段实现轮播"） | — | — | N/A（ddds 未实现） |
| 指示点直径 | 关联推荐翻页点 `width:6,height:6`，`~/App/ddds/src/blocks/关联推荐/index.tsx:80` | `swiper.indicator-dot-size` = `{size.6}` | `6px` | 精确匹配（借用同类证据，非本组件专属） |
| 指示点间距 | 关联推荐 `gap:6`，`~/App/ddds/src/blocks/关联推荐/index.tsx:77` | `swiper.indicator-dot-spacing` = `{space.6}` | `6px` | 精确匹配（同上） |
| 指示点圆角 | 关联推荐 `borderRadius:'50%'`，`~/App/ddds/src/blocks/关联推荐/index.tsx:80` | `swiper.indicator-dot-radius` = `{radius.full}` | `9999px` | 等价匹配（`radius.full` 是本设计系统对"全圆角"的统一表达，见 `radius.json` 的 `full` 字段说明） |
| 指示点未选中色 | 关联推荐 `dark.black20`（白卡片场景），`~/App/ddds/src/blocks/关联推荐/index.tsx:80` | `swiper.indicator-dot-color` = `{color.white.1000-a35}` | `rgba(255,255,255,0.35)` | **偏离，有意为之**：本组件叠在照片上，改用 ddds 自己的"叠在照片/深色遮罩之上"专用阶梯 `light.*`（`~/App/ddds/src/tokens/colors.ts:27-41`；商品主图区锚点胶囊文字/图标用同一阶梯的 `light.white`，`~/App/ddds/src/blocks/商品主图区/index.tsx:42,54`），取该阶梯的 `tertiary` 档表示弱化/未选中 |
| 指示点选中色 | 关联推荐 `dark.black50`，`~/App/ddds/src/blocks/关联推荐/index.tsx:80` | `swiper.indicator-active-dot-color` = `{color.white.1000}` | `#FFFFFF` | **偏离，有意为之**：同上，取 `light.*` 阶梯最亮档 `light.white`，与商品主图区锚点胶囊实际使用的档位一致 |
| 选中态是否比未选中态大 | 关联推荐：否，两者同样大小，只有颜色不同 | `--active-dot-size` 显式设成与 `--dot-size` 相同变量 | 与 `--dot-size` 相等 | 精确匹配（放弃 antd 默认的"选中态更宽胶囊"效果） |
| 指示点位置（贴底偏移） | 无证据 | 未覆盖，保留 antd 默认 `bottom:6px` | `6px` | N/A |

### 6.2 ImageViewer

| 属性 | ddds 值 | 说明 |
|---|---|---|
| 全屏看图组件 | 不存在 | 全文搜索确认：ddds 没有任何点击图片放大/全屏预览的实现 |
| 关闭按钮样式/位置 | 无证据 | 放在 antd 唯一暴露的 `renderFooter` 插槽（贴底），不是设计选择，是 API 约束 |
| 遮罩不透明度 | 无证据 | 沿用 antd 内置 `opacity="thick"`（0.75） |
| 计数器样式 | 无证据 | 沿用 antd 内置 `.adm-image-viewer-indicator`（顶部居中，"N / M"） |

本组件没有可比对的 ddds 证据表——已在 `rules.md` 顶部注明，Task 14 复核时应视为"新组件、无历史
视觉基线"，不是遗漏比对。

### 6.3 InfiniteScroll

| 属性 | ddds 值 | 说明 |
|---|---|---|
| 无限滚动/加载更多 | 不存在 | 全文搜索确认：`触底`/`上拉`/`加载更多`/`loadMore`/`IntersectionObserver`/`infinite` 在 ddds 全仓库 0 命中相关代码（唯一 1 处"infinite"命中是 Toast 加载图标的 CSS `animation-iteration-count`，与分页无关） |
| "加载中…"/"没有更多了"文案 | 无证据 | task-13-rulings.md 13b 裁决 4 给定的确定值，不是从 ddds 量出来的 |

本组件同样没有 ddds 证据表。

## 7. 新基准截图

全部 6 张，已逐张打开检查（细节见各自小节），均为首次生成（无历史基准可比对，因此"是否变化"不适用；
**已确认没有任何既有基准图被改动**——`git status`/`git diff --stat` 全程只新增，未修改任何已提交的
`.png`）：

- `packages/ui/test/browser/__screenshots__/swiper.test.tsx/swiper-default-chromium-darwin.png`：
  三张幻灯片轮播，当前第一张（绿色 "Slide 1"），底部三个等大圆点，第一个不透明白、其余两个半透明白。
- `packages/ui/test/browser/__screenshots__/swiper.test.tsx/swiper-single-chromium-darwin.png`：
  单张幻灯片，无指示点。
- `packages/ui/test/browser/__screenshots__/overlays.test.tsx/image-viewer-single-chromium-darwin.png`：
  全屏图片 + 底部"× 关闭"，无计数器。
- `packages/ui/test/browser/__screenshots__/overlays.test.tsx/image-viewer-multi-chromium-darwin.png`：
  同上 + 顶部居中"1 / 3"计数器。
- `packages/ui/test/browser/__screenshots__/infinite-scroll.test.tsx/infinite-scroll-loading-chromium-darwin.png`：
  居中灰色小字"加载中…"。
- `packages/ui/test/browser/__screenshots__/infinite-scroll.test.tsx/infinite-scroll-no-more-chromium-darwin.png`：
  居中灰色小字"没有更多了"。

调试过程中产生过的失败截图/临时基准（Swiper 指示点颜色错误的第一版、ImageViewer 卡在超时的失败帧
等）均已删除，`git status` 全程未遗留任何 stray PNG（每次 commit 前都核对过）。

## 8. 文件改动（三次提交合计 42 个文件，+1784/-9 行）

```
新增：
  packages/tokens/src/component/swiper.json
  packages/ui/src/swiper/{Swiper.tsx,swiper.contract.ts,swiper.demos.tsx,swiper.css,rules.md,index.ts}
  packages/ui/src/image-viewer/{ImageViewer.tsx,image-viewer.contract.ts,image-viewer.demos.tsx,image-viewer.css,rules.md,index.ts}
  packages/ui/src/infinite-scroll/{InfiniteScroll.tsx,infinite-scroll.contract.ts,infinite-scroll.demos.tsx,rules.md,index.ts}
  packages/ui/test/browser/swiper.test.tsx
  packages/ui/test/browser/infinite-scroll.test.tsx
  packages/ui/test/browser/__screenshots__/swiper.test.tsx/*.png（2 张）
  packages/ui/test/browser/__screenshots__/overlays.test.tsx/image-viewer-*.png（2 张）
  packages/ui/test/browser/__screenshots__/infinite-scroll.test.tsx/*.png（2 张）

修改：
  packages/tokens/src/semantic/z.json（新增 z.image-viewer = 260）
  packages/tokens/dist/*（tokens:build 重新生成，含上面两处新增值）
  packages/ui/src/contracts.ts、packages/ui/src/index.ts（三个组件的契约/示例注册）
  packages/ui/test/catalog.test.ts、packages/ui/test/browser/catalog.test.tsx
    （PORTAL_BASED 加入 ImageViewer）
  packages/ui/test/contracts.test.ts（名单加入三个新契约名）
  packages/ui/test/browser/overlays.test.tsx（ImageViewer 交互测试 + 截图循环）
  apps/docs/test/build-lazy.test.ts（首屏预算 744000→748000，含完整推导注释）
```

## 9. 自我审查

审查方式：`git diff 8845289..e3ad9ef` 通读三次提交的完整 diff（非摘要），逐文件检查；另外对每个
组件单独重跑过一次 `pnpm --filter @ddmc-ds/ui run test`（不只是过滤后的子集）确认没有连带影响。

发现并处理的问题：
- **`ImageViewer.tsx` 有一个未使用的 `useState` import**——早期设计里组件自己维护过一份 `index`
  状态用于渲染计数器，后来发现 antd 的 `Slides` 已经自带计数器渲染、改用 antd 内置的之后这份本地
  状态不再需要，但 import 语句没有同步删掉。typecheck 没有报错（仓库的 `tsconfig.json` 没开
  `noUnusedLocals`），是自查读代码时发现的，已删除。
- **`swiper.css`/`image-viewer.css` 的选择器特异性问题（见 §4 第 1/2/4/5 条）**——这些不是"漏掉
  没测"，是先写了不够健壮的第一版实现（自然会先假设"祖先选择器够用"），跑截图/交互测试时被真实
  测出来，按 TDD 流程修复，过程和结论都记录在对应 `rules.md` 的"决策"小节里，不是事后补的说辞。
- Dialog carry-forward（13a 范围）与本任务无关，未触碰；确认过 `git diff` 没有意外改动 13a 已经
  提交的任何文件。
- 三次提交各自独立可用：每次提交前都在该次提交对应的中间状态跑过完整 `component-standard.md §9`
  清单（`pnpm -r run typecheck` + `pnpm -r run test` + `pnpm lint:tokens` + `pnpm check:pages` +
  `pnpm manifest` + `pnpm export product-detail` + `pnpm docs:build`），全部通过后才提交，不是
  "先全量实现再一次性验证"。
- 每次 `git commit` 前都执行了 `git status --short` 核对暂存内容与预期完全一致，没有遗漏文件或
  意外带入 `.vitest-attachments/`（已在 `.gitignore`）等临时产物。

## 10. Concerns

1. **`ImageViewer` 的图片 `alt` 文字取自图片 URL 本身**，antd-mobile 没有暴露单独设置 `alt` 的
   props（`imageRender` 可以完全自定义渲染但会放弃 antd 自带的缩放/拖动手势）。这是 antd-mobile
   自身的 API 限制，不在本任务范围内解决，已记入 `rules.md`「已知限制」。
2. **Swiper 的指示点颜色是"最接近的同类证据 + 有理由的推断"，不是直接测量值**：ddds 没有任何真正
   的图片轮播实现，指示点几何借用了语境不同的关联推荐翻页点（叠在白卡片上），颜色改用 ddds 自己
   "叠在照片上"的专用白色阶梯（`light.*`）——这个替换逻辑是合理的（与商品主图区锚点胶囊用同一套
   阶梯的选色思路一致），但严格说不是"从同一个真实轮播场景量出来的值"。已在 `rules.md`/本报告 §6.1
   完整披露推理过程和引用，供 Task 14/评审判断是否接受。
3. **InfiniteScroll 的"加载失败"分支没有专门的浏览器测试**：裁决 4 只要求"加载中…"/"没有更多了"
   两句文案与 `hasMore`/`loadMore` 的行为，没有要求覆盖失败重试；组件里处理了这个分支（复用 antd
   官方翻译 + `Pressable` 重试按钮）但只做了实现、没有配套测试，是本任务范围内的一个已知缺口，不是
   遗漏发现。
4. **`apps/docs/test/build-lazy.test.ts` 的首屏预算按惯例上调**（744000→748000）：这是本任务新增
   两个组件契约的合法体积增长（不是清单泄漏，已核实 `apps/docs` 全绿），延续 Task 8 起同一模式，
   非本任务独有风险，但值得 Task 14/后续任务留意这个数字会持续增长。
5. **发现了一个可能影响未来任务的测试基础设施问题**（已通过拆分文件规避，未修改基础设施本身）：
   `packages/ui/test/browser/components.test.tsx`（目前完全不含 antd-mobile）一旦引入任何会
   `import antd-mobile` 的组件（哪怕只是纯截图测试），会因为 antd-mobile 的 `es/global/global.css`
   全局副作用导致该文件里其它无关组件的截图基准随机测不准。本任务的解法是"antd 封装组件的测试都
   放进独立文件（或已经引入 antd-mobile 的 `overlays.test.tsx`），不进 `components.test.tsx`"，
   但这只是绕开，没有从根源解决（比如给每个测试文件的 iframe 做真正的样式隔离）。后续任何要往
   `components.test.tsx` 添加 antd 封装组件测试的人都应该知道这个坑；已经在 `swiper.test.tsx`/
   `infinite-scroll.test.tsx` 顶部注释里写清楚根因供参考。
