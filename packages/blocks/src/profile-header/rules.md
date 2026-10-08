# 个人中心头部（ProfileHeader）设计与实现规范

> 对应 ddds `src/dev/pages/我的.tsx` 的顶部通栏（第 179–246 行）与会员栏（第 248–370 行），过期会员态（文件第 1–4 行，Figma `AJikPirZmrpaP59L6Gqhnn` `12321:43156`）。

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3 建立，接手 T9 按 ddds 重做后整段改写；只写仓库里能核实的内容）：
- (a) API：符合。参数 `nickname`、`avatar`、`memberYears`、`phone`、`badge`（Badge 数据形状，CONVENTIONS §7）、`memberStatus`、`memberActionText`、`memberBubbleText`；事件 `avatarPress`（`{ nickname }`）、`settingsPress`、`notificationPress`、`memberCardPress`（后三个无载荷）。原来的 `memberType` 开关、`memberTitle`/`memberExpire` 与 black-gold（黑金）、regular（非会员）变体在 ddds 里没有来源，按治理项 `component.profileMemberStatesWithoutSource`（Q4 取 A，设计负责人授权按推荐执行）删除，3 个黑金设计变量一并删除（接手 T9，提交 `435a2af`）；
- (b) 视觉证据：按 ddds 逐项还原，计算样式与契约断言 `packages/blocks/test/browser/profile-blocks.test.tsx:52` 起 9 条（契约只剩过期会员态、顶栏渐变区 290、头像 48、昵称 18/22、会员年限角标、设置与通知 22×22 与角标、会员卡 180、「立即开通」渐变按钮、三张子卡），每条用例名写 ddds 行号；设计变量 `profile-header.*` 26 个，描述都写 ddds `src/…:行`（`packages/tokens/test/provenance.test.ts` 守着）。全局对照表由接手 T14 重做；逐项对照见对照表 `docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md` §4.6 共 18 行（一致 18、偏差 0），`verify-table.mjs` 0 失败、不能自动核对的行有人工结论（接手 T14，证据 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/`）；偏差逐行写在表的「结论」列；
- (c) 示例：契约变体 1 个（default），示例 1 个（`profile-header.demos.tsx:9`），一一对应；
- (d) 测试：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:103`–`:106`（`avatarPress` `{ nickname: '豆芽儿' }`、`settingsPress`、`memberCardPress`、`notificationPress`），由同文件「真实点击 → 事件与载荷」（`:221`）与「键盘触发」（`:231`）两组逐条执行；真实页面——`packages/page/test/browser/profile-page.test.tsx:48`（「立即开通」打开占位浮层「升级会员」）、`:60`（通知铃铛不绑定、渲染成不可交互）；无来源状态已删干净——`packages/blocks/test/browser/blocks.test.tsx:463`；
- 转为 stable 的条件：全局对照表按 ddds 逐行重做（接手 T14）；设计负责人确认组件值。

## 什么时候用
「我的」页最上方：状态栏、头像昵称与会员年限、设置与通知入口、绿卡会员卡（过期态：状态文案、「立即开通」、三张权益子卡）。页面骨架用 `header: "none"`，状态栏由本楼层自己渲染。

## 常见误用
- 不要再叠骨架自带的状态栏（`header: "standard"`），会出现两条状态栏；
- 会员卡只有 ddds 的过期会员态，不要用文案拼出「黑金」「有效绿卡」等没有设计来源的会员态。

## 1. 结构与排版（ddds 行号均指 `src/dev/pages/我的.tsx`）
- 顶栏背景：高 290 的两层径向渐变（右上粉 `#FFE4E9`、左上绿 `#E1FCEC`，椭圆 300×220，60% 处淡出，`:182-189`），在内容之下、不接收指针，覆盖到会员卡上部。
- 状态栏 59（`:191-192`，`StatusBar theme="dark"`）。
- 头像行：内边距 8/15/12（`:196`），头像 48 圆形 + 右下 14 性别角标（`:203-208`，叠层位置写在 `assets/layers.ts`），昵称 18/22 字重 500（`:217`），会员年限灰色角标 48×18（`:218`，底图取自 `:92-134` 的内联 SVG，见 `assets/member-years-badge.svg`；「18年」用 HTML 文字叠在胶囊上），账号图标 13 + 手机号 12/14 次要文字（`:220-223`）。
- 右侧设置、通知两个 22×22 图标，不透明度 0.9，间距 15、底对齐（`:228-244`）；通知角标在铃铛右上 top 0 / right −7，红底 16 高、1px 白描边（`:234-241`，用 `Badge size="large" bordered`）。
- 会员栏：外边距 9 9 0（`:249`）；卡片 180 高、圆角 12，底图拉伸铺满（`:261-265`）。ddds 用卡片 `overflow: hidden` 裁圆角，这里把圆角做在底图上（「立即开通」44px 纵向热区上沿要伸出卡片 2px，卡片裁切会把它裁掉，CONVENTIONS §8.4），视觉相同。
- 卡片顶部信息行：top 5 / left 5 / right 9、间距 6（`:268-271`）；绿卡会员 logo 77×30（`:272`）、状态文案 12 字重 500 `#FFE3A0`（`:274`）、「立即开通」24 高、圆角 15、93deg 金色渐变、文字 `#55331D`（`:277-288`，箭头用 `<Icon name="Right 2" size={12}>`，ddds 是 5×8 的内联 SVG）。
- 气泡「送20元无门槛券」84×19.438，在卡片右上方上移 13（`:250-258`），画在卡片之上、不接收指针。
- 三张子卡：top 49、左右下 9、间距 6（`:292-296`）；绿卡会员日（flex 2，`:298-335`）、免费领菜（`:338-353`）两张是底部绿色渐变叠白底（`:300`、`:340`），商品图 60×60 圆角 12（`:314`）；免配送费（`:356-367`）是底图拉伸铺满。子卡的文字与图片是过期会员态的固定内容，写在楼层里，不做成参数。

## 2. 状态与交互
- 点头像与昵称区触发 `avatarPress`（`{ nickname }`）；点设置、通知分别触发 `settingsPress`、`notificationPress`；点「立即开通」触发 `memberCardPress`。没有绑定的事件渲染成不可交互元素。
- 「我的」页的绑定（接手 T5/T9，D-6）：`avatarPress` → 占位浮层 `memberBenefits`（会员特权），`settingsPress` → `settingsPanel`（设置），`memberCardPress` → `memberUpgrade`（升级会员）；通知铃铛没有去向，不绑定（P9）。

## 3. 设计变量
- 组件值 `profile-header.*`（`packages/tokens/src/component/profile-header.json`）：顶栏渐变区高与光晕色、头像尺寸、设置/通知图标尺寸与不透明度、通知角标偏移、会员卡高、气泡偏移、状态文字、按钮渐变与文字、子卡位置/渐变/标签/商品图尺寸、子卡标题与价格说明字、会员年限文字。
- 复用：`space.*`、`radius.card`/`radius.15`/`radius.3`、`size.16`/`size.24`、`color.text.*`、`color.member.default`（`#218F47`，子卡价格）、`color.bg.page`（商品图灰底，ddds `#f5f5f5`）、`text.header.18`、`text.standard.12`、`text.price.14`、`text.paragraph.11`、`text.header.10`。

## 触控热区
设置、通知都用 `hit-area-min`。两个 22px 图标只隔 15（`:228`），中心距 37，两个 44px 热区横向必然重叠，设置热区右侧 2 个探针落在通知按钮上（CONVENTIONS §8.3，登记在 `touch-targets.test.tsx` 与治理项 `rules.touchTargetExceptions`）。「立即开通」用 `hit-area-min-y`，探针全部命中。
