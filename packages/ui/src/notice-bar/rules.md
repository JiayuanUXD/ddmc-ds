# 通知条（NoticeBar）使用规则

> 设计参考：Figma An7YbG0EWIpL2ha3r1Wd0B 8284:16421

## 用这个组件的条件

页面顶部或内容区的通知条，传递系统消息、活动提醒、会员续费等信息。

## 不用这个组件的条件

- 需要用户确认的操作 → 用 `弹窗`（尚未迁移）
- 轻量自动消失的反馈 → 用 `Toast`
- 页面内单行提示条（不占满宽度、更轻量的场景） → 用 `Notification`

## 决策：只落地一般/重要/绿卡三种类型

设计稿 NoticeBar 的「类型」有五种：一般/重要/绿卡/红包/倒计时。`task-9-brief.md` 明确本任务只落地
**一般（`general`）/ 重要（`important`）/ 绿卡（`green-card`）** 三种：

- 「红包」与「绿卡」共用同一套视觉（浅灰底 + 品牌 logo 图 + CTA），落地绿卡即覆盖了这套视觉的
  组件能力；红包需要专属的红包图片资源，本阶段不引入。
- 「倒计时」需要一个实时刷新的倒计时数字，与 task-9-rulings.md 裁决 1（当时只做静态展示、不做
  任何自我刷新的状态，YAGNI；原文见历史记录）同一类判断——本组件不做倒计时，倒计时文案
  需要调用方自己拼接计时逻辑，超出静态展示的范围。（裁决 1 里「不做跑马灯」这一条已被 2026-10-28 的
  决定推翻，见下方「决策：文案溢出时停顿滚动」。）

如果以后需要红包/倒计时，`type` 联合类型可以直接扩展，不影响现有三种类型的实现。

## 变体选择

| 场景 | type（配色） | layout（排版） |
|------|------|------|
| 系统通知、订单提醒等普通消息 | `general`（深色底，白字，默认） | `default` |
| 需要用户注意的重要提示 | `important`（浅黄底，深黄棕字；夜间为警示黄） | `default` |
| 绿卡到期续费提醒 | `green-card`（浅灰底，深字，通常配 `actionText`） | `default` |
| 页面内容列里的白色通知（提单页「通知条」） | `white`（白底品牌绿字，接手 T12） | `default` |
| 页面内容列里带按钮的白色通知（订单详情「通知条」，关闭在左、按钮在右） | `white-neutral`（白底深灰字，接手 T13） | `close-first` |

## 决策：`white` 类型按 Figma 通知条 10139:52293（接手 T12）

Figma `AJikPirZmrpaP59L6Gqhnn` 通知条组件集 `10139:52282` 的变体 `10139:52293`「左边=icon+文字信息, 右边=关闭, 颜色=白色」，
以提单页帧实例 `25720:188906` 为准（组件母版是远程库组件、按 key 查不到，inventory §2.5）：底 #FFFFFF（`color.bg.card`；母版是 #FFFFFF@0.9 +
背景模糊 4，实例覆盖成实白）、`radius.card`、四周内边距 `space.9`、高 9 + 16 + 9 = 34（不套 `notice-bar.min-height` 40，那是其它类型的值）；
图标与文字间距 `space.3`、左组与关闭间距 `space.9`；Notice 16 与文字 `type-standard-12` 都是 `color.text.brand`；关闭 16 `color.text.tertiary`。
新增类型、默认不变，其余三种类型的版式与截图不变（按主会话既有裁定：新增可选类型不触发降级，`status` 仍是 stable）。
测试：`packages/ui/test/notice-bar.test.tsx` 里「NoticeBar type="white"（SSR）」一组、`packages/ui/test/browser/components.test.tsx` 里
「NoticeBar type="white"」（计算样式）；示例 `white` 与截图基准 `notice-bar-white-chromium-darwin.png`。
同时给关闭图标与 CTA 按钮显式写 `text-center`（交接 §5.5：以 `<button>` 渲染、里面有块级后代的按钮要显式写对齐），视觉不变。

## 决策：类型拆成配色（type）与排版（layout）（2026-10-28 liujiayuan）

原来的 `type="white-button"` 实际是排版（关闭在左、按钮在右），却和配色混在同一个选项里。2026-10-28 liujiayuan 决定完整拆分，**不留兼容别名**：

| 迁移前 | 迁移后 |
|---|---|
| `type="white-button"` | `type="white-neutral"` + `layout="close-first"` |

- **`type`（配色）**：`general` / `important` / `green-card` / `white`（白底品牌绿字）/ `white-neutral`（白底深灰字，新增，取原 white-button 的配色）。
- **`layout`（排版）**：`default`（默认，图标·文字·按钮·关闭，现状）/ `close-first`（关闭在最左、不画左侧图标——`iconName` / `imageSrc` 不生效、文字 14 号、右侧渐变按钮高 24、内边距上下 6 左右 9、高 36，即原 white-button 的全部排版）。
- **像素不变**：迁移前后渲染结果逐字一致（5 种传参组合的服务端渲染输出与改前完全相同），截图基准的画面一张都没变；2026-10-29 起示例/变体名由 `white-button` 改为 `white-neutral-close-first`（与它的 props 对应），四张截图基准文件（浅色、暗色各两张）随之改名，内容不变。
- **`white` 与 `white-neutral` 默认排版**：白色两种都自带白色卡片外框（`radius.card`、内边距 `space.9`、文字 12 号）；`general` / `important` / `green-card` 用通栏外框。也就是 `type` 虽主要管配色，白色家族与其它三种在外框几何上本来就不同，这是现状，没有改。
- **无设计稿的组合**：只有 `white-neutral` + `close-first` 有设计稿（Figma 10079:54927）。其它配色搭 `close-first`（如 `general` + `close-first`）时，2026-10-29 起组件退回 `default` 排版（颜色仍取该配色），开发环境在控制台提示一次，不再画出没有设计稿的版式；`white-neutral` + `default` 代码允许、不会崩，同样没有设计稿，不保证视觉；按钮样式在 `close-first` 下固定是渐变（设计稿只有这一种）。契约层面（zod）没有加互斥校验：对象契约要被 `PageNotice` 的 `extend` 继承，加校验会破坏继承，所以在组件里兜底。
- **设计变量改名**（2026-10-29）：`notice-bar.white-button-text` 改名为 `notice-bar.white-neutral-text`（改名即替代：设计变量源文件、夜间取值、组件、测试、夹具都已迁到新名，旧名不保留）；`notice-bar.close-icon-muted` 只是记录 Figma 节点来源的名字，没有 white-button 字样，不动。
- **接口变更**：`NoticeBar` 是 stable，`type` 枚举去掉 `white-button`、新增 `layout`，影响 `PageNotice` 楼层与订单详情页配置（`content/mocks/order-detail.json`），已同步迁移。

## 决策：`white-neutral` + `close-first` 按 Figma 通知条 10079:54927（接手 T13；2026-10-28 由原 `white-button` 拆出，数值与出处不变）

Figma `AJikPirZmrpaP59L6Gqhnn` 通知条组件集 `10079:54910` 的变体 `10079:54927`「左边=关闭+文字信息, 右边=按钮, 颜色=白色」，以订单详情帧实例 `25708:176002` 为准（组件母版是远程库组件、按 key 查不到，inventory §2.5）：底 `color.bg.card`、`radius.card`、内边距 `space.6`/`space.9`、高 6 + 24 + 6 = 36；关闭 16 在最左（描边 #999999 → 组件值 `notice-bar.close-icon-muted`，`I25708:176002;4566:38500;1041:23656`），与文字间距 `space.3`；文字 `type-standard-14` #333333（`notice-bar.white-button-text`，`I25708:176002;4566:38493`）；左组与按钮间距 `space.9`；按钮（`I25708:176002;4566:38494`，组件 `5303:190815` Medium Primary）高 `size.24`、`radius.full`、`gradient.brand`、左右 `space.9`、文字 `type-standard-12` 白。这个类型不画左侧图标（`iconName`/`imageSrc` 不生效）。关闭在最左，热区用 `hit-area-min-s`（右缘钉在图标右缘、往左扩），不盖住右边的文字；左组因此不加 `overflow-hidden`（文字自己截断）。按钮热区 `hit-area-min-y`。新增类型、默认不变，其余类型的版式与截图不变（按既有裁定：新增可选类型不触发降级，`status` 仍是 stable）。测试：`packages/ui/test/notice-bar.test.tsx` 里「NoticeBar type="white-button"（SSR）」一组、`packages/ui/test/browser/components.test.tsx` 里「NoticeBar type="white-button"」一组；示例 `white-button` 与截图基准 `notice-bar-white-button-chromium-darwin.png`。`notice-bar` 组从接手 T13 起由 `packages/tokens/test/provenance.test.ts` 检查，五条旧描述补写了可复核的出处（现为 Figma 节点，取值不变）。

## 关键 Props

- `type`（配色）+ `layout`（排版，默认 `default`；`close-first` = 关闭在左、不画左图标）：见上方「决策：类型拆成配色（type）与排版（layout）」
- `text`：单行展示，不换行；超出宽度时停顿滚动，没超出或用户开了「减少动态效果」时用省略号截断（见下方「决策：文案溢出时停顿滚动」）
- `iconName`：适用于 `general`/`important`；与 `imageSrc` 同传时 `imageSrc` 优先（有图片就不再画图标）
- `imageSrc`：适用于 `general` 的自定义图、`green-card` 的会员卡 logo；`green-card` 态显示为
  30px 圆形，其余 18px（设计稿「绿卡」「红包」两种放大到 30，本任务只剩 `green-card` 一种
  触发条件）
- `actionText` + `onAction`：CTA 按钮，见下方「决策：CTA 按钮与关闭图标的可选交互」
- `closable`（默认 `true`）+ `onClose`：关闭图标，同上

## 决策：CTA 按钮与关闭图标的可选交互（task-9-rulings.md 裁决 2）

CTA 按钮和关闭图标如果直接做成普通
`<button onClick={...}>`，缺回调时会变成一个点了没反应的假按钮（P1-R11）。
本组件改为两条独立的判断：

1. **数据 prop 决定画不画**：`actionText` 有值就画出 CTA 胶囊；`closable`（默认 `true`）
   为真就画出关闭图标。两者与是否传了对应回调完全无关。
2. **回调 prop 决定能不能交互**：`onAction`/`onClose` 决定这块区域是不是 `OptionalPressable`——
   有回调时是一个可聚焦、Enter/Space 可激活、无障碍名称正确的按钮；没有回调时是视觉相同、但不
   进 Tab 顺序、鼠标点了没反应的 `<span>`（mockup 场景：设计稿式的静态预览）。

**无障碍名称**：关闭图标本身只是一个 `Close` 图标，没有可读文字，传 `aria-label={closeAriaLabel}`
（`closeAriaLabel?: string`，默认「关闭通知」，可覆盖——Track B 收口：这处硬编码字符串曾在 Track A
记录为"未处理"，本轮按 CONVENTIONS.md §5 改成可覆盖 prop）。CTA 按钮不需要额外 `aria-label`——按钮
的可见文字就是 `actionText`，无障碍名称自动取自内部文字（与 `Pressable`/`Button` 处理"内容本身就是
文字"时的做法一致）。

**没有做成整条可点**：只有 CTA 按钮和关闭图标各自可点，
整条外层不做成可点击——容器本身不是 `Pressable`，也不可聚焦
（`role="status"` 的容器不应该同时是一个可聚焦控件）。

## 决策：触控热区扩展但不改变视觉（Track B：CONVENTIONS.md §8，纯 CSS 机制）

设计稿的关闭图标视觉上就是裸 16px 图标（无内边距），CTA 按钮固定 `height: 28`（对应设计变量
`notice-bar.min-height` 40 减去内边距后的可视高度）——两者都小于 `size.touch.min`（44px）。
两者都用 `packages/ui/src/styles.css` 的 `hit-area-*` 工具类（一个居中/靠边的透明 `::before`，
`max(100%, var(--size-touch-min))`），不需要 JS 算出"这个图标是 16px"这类字面量：

- **CTA 按钮**：`hit-area-min-y`——只纵向扩到 44px，横向保持 100%（宿主自身宽度）不变。宿主是
  外层透明 `OptionalPressable`，内层普通 `<span>` 才是原来 28px 高、绿底白字的胶囊，撑大的是
  外层的命中盒，不是胶囊本身的可见尺寸。横向不需要额外扩展——12px 两侧内边距（设计取值）加上"去续费"/"去下单"这类 2-4 字
  文案，胶囊本身宽度已经稳超 44px。
- **关闭图标**：`hit-area-min-e`——纵向对称扩展，横向只往右（末尾方向）扩，左边钉死在图标自身
  左缘、零扩展，见下方「决策：关闭图标只往右扩，不与 CTA 重叠」。

## 决策：关闭图标只往右扩，不与 CTA 重叠

`green-card` 态同时有 CTA（`actionText`）与关闭图标时（如「绿卡续费」），
两者之间只有 `space.8`（8px）的可见间距。如果关闭图标四周对称扩展（`hit-area-min`），向左扩展
的热区会侵入 CTA 胶囊右边缘——这正是 fix-wave.md Track B「Before You Begin」点名的
neighbour-constrained 案例。**用 `hit-area-min-e` 而不是对称扩展**：热区左缘钉死在图标自身左缘
（零扩展），44px 全部落在右侧——CTA 那一侧永远零侵入，不需要知道 CTA 与关闭图标之间的间距是
多少（不像旧的 JS 算法需要 `Math.min(closeSlop, spaceToPx('8'))` 这种把"行间距"读进 JS 里的写法），
纯靠"钉死一侧、另一侧用 `max()` 长到底"这个声明式规则就完整表达了"不越过左边界"。右侧没有其它
控件（关闭图标是这一行最后一个元素），44px 的热区会略微探出通知条自身的 12px 右内边距（约
16px）——这块探出去的范围是透明的、没有任何其它可交互元素，不构成重叠；旧的不对称 JS 算法
（`closeSlopRight = 2×closeSlop − closeSlopLeft`）也有类似的"右侧探出 8px"的特征，本质是同一个
几何约束下的必然结果（16px 图标 + 8px 间距，装不下一个完全不探出任何一侧的 44px 热区），本轮
换成更简单、更能推广到其它组件的规则（不止 NoticeBar，Sheet 的关闭按钮、SmallStepper/
Stepper（导购与购物车统一款） 的加减号都在用同一对 `hit-area-min-e`/`hit-area-min-s` 工具类，见各自 rules.md）。

## 决策：文案溢出时停顿滚动（2026-10-28 liujiayuan）

原来的裁决 1 是「只做单行省略号、不做跑马灯、不自动滚动」。问题是被截断的往往是最关键的信息（如支付截止时间），用户看不到。
2026-10-28 liujiayuan 决定：文案溢出时做跑马灯，并选了「停顿滚动」这一种（备选是无缝循环）。**这推翻了裁决 1 里「不做跑马灯」的部分。**

**行为**：一轮 = 开头停住 → 匀速滚到末尾（文字右端对齐可视区右端）→ 末尾停住 → 瞬间回到开头。**完整滚 `notice-bar.marquee-rounds` 轮（暂定 3 轮）后停在开头，恢复成省略号静止**（2026-10-29 liujiayuan 选定，此前是无限循环）。

- 只有文字**真的溢出**才滚动；没溢出时与原来完全一样（省略号，截图基准不变）。
- 用户开了系统的「减少动态效果」（`prefers-reduced-motion: reduce`）时**不滚动**，保持省略号；运行中切换这个偏好会立即生效。
- 滚动时文字区右侧不再画省略号（要让文字完整露出来）；右侧的 CTA 按钮和关闭图标不动，只有文字区滚动。
- 容器变宽到放得下、文字改变时会重新量，旧动画取消、不叠加；卸载时取消动画。
- 文字在 DOM 里始终只有一份（不复制），无障碍名称与读屏内容不变；`role="status"` 不变。服务端渲染与客户端首帧都是静态文本，没有 hydration 差异。
- 滚完后外层 `data-marquee` 变成 `done`、内层退回行内元素，视觉与静态省略号一致；之后文字、容器宽度或偏好变化让滚动距离变了，就重新滚满轮数。
- 字体晚加载（`document.fonts` 的 `loadingdone`）会重新量一次：容器没变、文字却变宽时，ResizeObserver 不会触发。
- **为什么不无限循环**：超过 5 秒、会自动开始的动态内容要有办法停下来（WCAG 2.2.2「暂停、停止、隐藏」），只认系统的「减少动态效果」不够。滚几轮是设计取舍（备选：点按文案区暂停/继续；或保持无限循环、记风险），**待设计负责人确认**。
- 不做：点击展开、多行、悬停或按住暂停、关闭滚动的开关（YAGNI）。

**速度、停顿、轮数是暂定值**：每秒 40 像素（`notice-bar.marquee-speed`，number 类型，值 40）、开头与末尾各停 1500ms（`notice-bar.marquee-hold`）、滚 3 轮（`notice-bar.marquee-rounds`，number 类型）。三条都是工程暂定值、不是设计稿取值，
设计负责人认可前暂定，描述里如实写明（见下方「间接使用的设计变量」）。一轮动画时长 = 2 × 停顿 + 滚动距离 ÷ 速度。

**实现**：`NoticeBarText.tsx`（同目录内部组件，不对外导出）。静态时文字是外层 span 的直接文本；溢出时外层加 `data-marquee`、文字包进内层，
用 Web Animations API 播放（关键帧的百分比不能引用设计变量，所以不用 CSS keyframes）。样式见 `notice-bar-marquee.css`。
截图基准：`marquee` 示例的两张（浅色、暗色）由专用用例暂停在第 0 帧后截取，通用的截图循环里排除了它。

## 决策：语义角色统一用 `role="status"`

「重要」类型同样不打断用户操作——它和「一般」一样是常驻展示在页面顶部的
静态通知条，不是弹出式的、需要立即处理的警报。`role="alert"`（assertive live region）语义上
是"打断屏幕阅读器当前朗读、立即宣读"，与"常驻通知条"的展示方式不匹配。三种类型统一使用
`role="status"`（polite live region），容器本身不可聚焦（没有 `tabIndex`）。

## 决策：颜色取值——尽量复用语义值，缺口才登记组件值

| 属性 | 设计取值 | 解析 |
|------|-----------|------|
| `general` 底色 | `#3C3C3C` | 无匹配语义值，登记 `notice-bar.bg-dark` |
| `general`/`green-card` 文字色 | `#FFFFFF`/`#1A1A1A` | 精确等于 `color.text.inverse`/`color.text.primary`，直接复用 |
| `important` 文字色 | 设计稿 `#FFB51C`；浅色实际取 `#8A650F` | 组件值 `notice-bar.important-text`：浅色 `#8A650F`、夜间 `color.status.warning`（`#FFB51C`）。设计稿的 `#FFB51C`（`color.status.warning`）在浅黄底上对比度约 1.68:1，2026-10-28 liujiayuan 决定浅色改深；`#8A650F` 对浅黄底约 5.05:1，与夜间专用原始色 `color.yellow.800` 同值，但夜间专用原始色不许被浅色取值引用，所以直接登记取值；夜间底是深色，深棕字看不清，保持警示黄 |
| `important` 底色 | `#FFFBE6` | 极近似 `color.status.warning-subtle`（`#FFF9E5`，ΔE2000=1.13），语义完全贴合（重要=警示），直接复用，不重复登记 |
| `general` 关闭图标 | `rgba(255,255,255,.6)` | 无匹配语义值（透明度阶梯只有 93/65/35/10/2），登记 `notice-bar.close-icon-inverse` |
| `important`/`green-card` 关闭图标 | `#B3B3B3` | 精确等于 `color.text.disabled`，直接复用 |
| CTA 按钮底色/文字色 | `#00B740`/`#FFFFFF` | 精确等于 `color.brand.default`/`color.text.inverse`，直接复用 |

逐行对照记录见历史报告 `task-9-report.md`。

## 示例

```tsx
// 一般通知（默认）
<NoticeBar text="12:06前您可在「我的订单」中追加商品" onClose={handleClose} />

// 重要通知带图标，不可关闭
<NoticeBar type="important" text="请在截止时间前完成支付" iconName="Notice" closable={false} />

// 绿卡续费
<NoticeBar
  type="green-card"
  text="剩28天到期，续费平均省1728元/年"
  imageSrc="/icons/greencard-logo.png"
  actionText="去续费"
  onAction={handleRenew}
  onClose={handleClose}
/>

// mockup：没有回调时 CTA 与关闭图标都不可交互，但仍然画出
<NoticeBar type="green-card" text="设计稿预览" actionText="去续费" closable />
```

## 常见误用

- 传很长的 `text` 期待自动换行：组件只做单行，超出时停顿滚动（或省略号），不会换行
- 用 `NoticeBar` 展示需要用户立即确认的重要操作（应用 `弹窗`）
- 把 `NoticeBar` 放在页面中部当作单行提示条使用（更轻量的场景用 `Notification`）
- 传了 `onAction`/`onClose` 却忘记传对应的 `actionText`/`closable`：不会画出任何东西，回调也就
  没有意义——两个 prop 要配对使用

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 需要用户确认的提示 | `弹窗`（尚未迁移） |
| 轻量自动消失反馈 | `Toast` |
| 页面内单行提示条 | `Notification` |

## 间接使用的设计变量

下面三条组件值本组件确实用到，但用法在组件目录之外，`pnpm manifest` 的静态扫描（只读组件目录里的代码）看不到，所以本页「设计变量」一节里没有它们（格式照 `menu/rules.md`）。两条都是工程暂定值，不是设计稿取值（2026-10-28 liujiayuan 决定做文案溢出时的停顿滚动）。

| 设计变量 | 取值 | 用在哪里 | 为什么「设计变量」一节列不出 |
|---|---|---|---|
| `notice-bar.marquee-speed` | `40` | `packages/ui/src/token-values.ts` 直接取数值（number 类型，按每秒 40 像素使用），`NoticeBarText` 用它按滚动距离算整段动画时长 | 滚动时长要在 JS 里按距离做数值运算，只能在 `token-values.ts`（允许导入 `@ddmc-ds/tokens/numeric`）里取数字 |
| `notice-bar.marquee-hold` | `1500ms` | `packages/ui/src/token-values.ts` 经 `durationToMs` 解析成 `NOTICE_BAR_MARQUEE_HOLD_MS`，`NoticeBarText` 用它算开头与末尾的停顿占整段动画的比例 | 同上，参与数值运算 |
| `notice-bar.marquee-rounds` | `3` | `packages/ui/src/token-values.ts` 直接取数值（number 类型），`NoticeBarText` 用它做动画的 `iterations`，滚满就停 | 同上，是 JS 里传给动画的数值 |
