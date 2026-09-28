# Task 13a 报告：Input、TextArea、Keyboard + Dialog 输入类结构切换

状态：**DONE_WITH_CONCERNS**（无阻塞性问题；concerns 见文末，主要是一处视觉决策缺少 Figma/ddds 强证据，已在 rules.md 里如实标注）

## 1. 实现内容

### Input（`packages/ui/src/input/`）
单行文本输入。受控 `value`+`onChange(value)`（位置参数）/ 非受控 `defaultValue`；`placeholder`；
`disabled`；`maxLength`；`type: 'text' | 'search'`（默认 `text`）；清除按钮（有值且未禁用时出现）；
`aria-label`/`id` 二选一提供无障碍名称。

### TextArea（`packages/ui/src/text-area/`）
多行文本输入，在 Input 的基础上加：`showCount`（需配合 `maxLength` 才渲染 `n/max` 字数统计，
`aria-describedby` 关联到 textarea）；清除按钮固定右上角（避免与右下角字数统计冲突）。

### Keyboard（`packages/ui/src/keyboard/`）
iOS 系统键盘弹出态 mockup，仅用于原型示意。`mode: 'upper' | 'lower' | 'symbol'`；`role="img"` +
`aria-label="键盘（示意）"` 暴露成单个 image-like 元素，内部整棵子树 `aria-hidden`，零 `<button>`/
`tabindex`，不可聚焦。底部复用既有 `<HomeIndicator mode="light">`，不重复实现。

### Dialog 切换
`dialog.demos.tsx` 的 `input` 示例改用 `<Input>`，移除原生 `<input>` 拼装与 "Task 13" 待办注记；
`Dialog.tsx`/`dialog.contract.ts`/`rules.md` 的相关注释同步更新。

### 新增图标
`Emoji`（`packages/ui/src/icon/svg/Emoji/`，12/16/24/32 四档），图标库从 203→204 个。

## 2. 关键决策

### 2.1 清除按钮出现规则
未禁用（`disabled !== true`）且当前值非空（`current.length > 0`）时出现，不需要单独的 prop 控制——
对应 task-13-rulings.md 13a 裁决 3「appears... typically when the value is non-empty」。是真正的
`Pressable`（`packages/ui/src/pressable/Pressable.tsx`），`aria-label="清除"`，图标
`<Icon name="circle-Close" size={16}>`（`packages/ui/src/icon/svg/circle-Close/`，已有全部 4 个
尺寸）。点击时：受控模式只调用 `onChange('')`；非受控模式额外更新内部 state；两种模式都把焦点还给
输入框（`inputRef.current.focus()` / `textareaRef.current.focus()`）。触控热区用
`touchTargetExpansion(16)`（`padding`+等量负 `margin`）扩到 `size.touch.min`（44px），与 NoticeBar
关闭按钮同一手法（`packages/ui/src/notice-bar/NoticeBar.tsx`）。

Input 中清除按钮贴右侧垂直居中（单行天然位置）；TextArea 中固定右上角（多行没有这个天然位置，且
右下角被字数统计占用），并给 textarea 元素在按钮出现时追加 `paddingRight: size.24`，避免长文本
换行后跑到图标下面。**这两处具体像素位置没有 ddds/Figma 依据**——ddds 没有 Input/TextArea 组件，
Figma「备注」屏也没有对应的清除交互（见下方 2.2），是本组件按通用输入框惯例做出的实现决策，已在
`input/rules.md`「决策：清除按钮」与 `text-area/rules.md`「决策：清除按钮位置（右上角）」如实说明。

### 2.2 备注屏证据节点
Figma 文件 `AJikPirZmrpaP59L6Gqhnn`（UI-Kits，与 `~/App/ddds` CLAUDE.md 记录的搜索栏/键盘所在
文件一致）。「备注」是一个全屏 mockup（node `25720:189272`，390×844，属于"提单"分类），内嵌的实际
可编辑文本框在其内部节点 `25720:189503`（372×241 面板）→ `25720:189511`（"右侧操作/国际版"
容器，354×80）——node `25720:189511` 就是 TextArea 视觉取值的证据节点。证据来源是
`.superpowers/material/2026-09-23-figma-dumps/fig.xml`，一份 `get_metadata`（geometry-only）
结构性导出，**只包含位置/尺寸，不含颜色/字体/圆角**（工具自身能力边界，`get_metadata` 工具描述
原文："it only includes node IDs, layer types, names, positions and sizes"）。

尝试过更丰富的取值来源：
- `census/proxy/dc/` 与 `.superpowers/material/2026-09-23-figma-dumps/dc/` 里搜索"备注"，只有
  `dc/002-x-agent-a2b81c.txt`（无关，"## 备注"是另一份集成报告的"备注"小节，主题是商品详情楼层）、
  `dc/041-x-agent-aade49.txt`（一条无关的 git log 摘要）、`dc/109-x-agent-a45e57.txt`（"商品信息
  列表"组件的备注字段说明，不是这个订单备注屏）——**census/material 目录下没有这个屏幕的
  `get_design_context` 富记录**。
- 尝试直接连 Figma 桌面应用（`mcp__Figma__get_metadata`、以及 `.claude` memory 记录的本地
  workaround `POST http://127.0.0.1:3845/mcp`）：MCP 包装工具返回 `Server Figma unavailable`；
  直连本地端点握手成功（`initialize`/`notifications/initialized` 正常），但 `tools/call
  get_metadata` 返回 `"The MCP server is only available if your active tab is a design or FigJam
  file."`——即当时 Figma 桌面应用没有打开设计文件标签页，无法取得更丰富的数据。

因此严格按 task-13-rulings.md 13a 裁决 5「dumps 没有就用 ddds 用法并说明」处理：**只采用
fig.xml 能给出的、可信的布局数值**（9px 内边距、80px 最小高度，见下方对照表），背景色/圆角没有
证据来源、不臆测，沿用 Dialog 输入类结构切换前的临时样式（`bg-page`+`rounded-6`，均为既有语义值，
不是本次新增），并在 rules.md 里逐条注明每个数值"是否有独立证据"。这是 concerns 里列出的、
本任务唯一没有 Figma/ddds 强证据支撑的视觉决策。

### 2.3 Keyboard 图形处理
ddds `键盘.tsx` **没有 `assets/` 文件夹**——四个图形（Shift、删除、表情、听写）全部是 ddds 自己
手写的内联 SVG 子组件，不是导出的图片资产，P3-R19"逐字节搬运导出资产"的前提不成立，因此按新约定
重绘，同时必须遵守本仓库 `icon/rules.md`「禁止内联 SVG，无例外」：

| ddds 图形 | 处理方式 | 新增工作量 |
|---|---|---|
| 听写（麦克风） | 复用既有 `Microphone` 图标 | 零（形状本就一致） |
| Shift | 复用既有 `TriangleUp` 图标（segmented-filter 任务先例） | 零，但有已知简化（见下） |
| 删除 | 复用既有 `Close` 图标（简单叉号） | 零 |
| 表情（笑脸） | **新增** `Emoji` 图标，4 个尺寸 | 路径按 ddds 原始 27×27 geometry 等比缩放到 12/16/24/32（缩放系数 0.4444/0.5926/0.8889/1.1852），与库内 `Microphone`/`circle-Close` 等图标"每个尺寸单独等比缩放坐标"的既有做法一致 |

**已知简化**：ddds 用"实心=大写激活/描边=小写未激活"区分 Shift 状态，`TriangleUp` 只有实心一种
画法，图标库没有对应的描边三角形；本组件两种模式下都用同一个实心三角形，不再单独区分 Shift 的
激活视觉，模式变化主要靠字母大小写本身传达。已在 `keyboard/rules.md`「决策：功能键图标」如实记录。

底部横条：ddds 键盘内置了黑色 Home Indicator（`键盘.tsx` 第 196-203 行）；`home-indicator/rules.md`
"常见误用"一节已经预留了"与键盘（尚未迁移）同时手动添加"的说明，本次直接复用既有
`<HomeIndicator mode="light">`（渲染为黑色横条，与 ddds `#000` 一致），不重复实现坐标/颜色。

## 3. TDD 证据

每个组件：先写测试（unit + 部分 browser）→ 确认因模块不存在而失败（red）→ 实现 → 确认通过
（green）。以下是三次红色确认的原始输出摘录：

**Input**（`packages/ui/test/input.test.tsx`）：
```
Error: Cannot find module '../src/input/Input.js' imported from .../test/input.test.tsx
 Test Files  1 failed (1)
      Tests  no tests
```
实现后：`Test Files 1 passed (1)` / `Tests 13 passed (13)`。

**TextArea**（`packages/ui/test/text-area.test.tsx`）：
```
Error: Cannot find module '../src/text-area/TextArea.js' imported from .../test/text-area.test.tsx
 Test Files  1 failed (1)
      Tests  no tests
```
实现后：`Test Files 1 passed (1)` / `Tests 14 passed (14)`。

**Keyboard**（`packages/ui/test/keyboard.test.tsx`）：
```
Error: Cannot find module '../src/keyboard/Keyboard.js' imported from .../test/keyboard.test.tsx
 Test Files  1 failed (1)
      Tests  no tests
```
实现后：`Test Files 1 passed (1)` / `Tests 9 passed (9)`。

浏览器交互测试（`packages/ui/test/browser/components.test.tsx`）随后补充（写测试时组件已存在，
故不再单独走"先红后绿"，但每条断言都对应真实 DOM 行为，运行结果附在下方全量结果里）：
- Input：非受控/受控输入触发 `onChange`、清除按钮清空值+`onChange('')`+焦点归还、空值/禁用时不
  渲染清除按钮、`aria-label` 无障碍名称、清除按钮触控热区 ≥44×44——共 7 条。
- TextArea：以上同类 6 条 + 字数统计随输入变化且 `aria-describedby` 正确关联——共 7 条。
- Keyboard：暴露成单个 `role="img"` 元素、Tab 键完全跳过（前后各放一个真实按钮验证）、零
  `<button>`、内部 `aria-hidden`、三种模式各自渲染正确按键——共 5 条。

## 4. 全量测试结果（三次提交后的最终状态）

```
pnpm -r run typecheck   → 全部 11 个工作区包 Done，0 错误
pnpm -r run test        → 全部包通过：
  packages/tokens   4 files  / 124 tests
  tools/governance  4 files  / 70 tests
  tools/token-lint  6 files  / 124 tests
  packages/ui       38 files / 1062 tests   ← 含本任务新增 3 个 unit 文件 + browser 交互/截图
  packages/biz      4 files  / 86 tests
  tools/figma       22 files / 373 tests
  packages/blocks   8 files  / 138 tests
  tools/structure   2 files  / 589 tests
  packages/page     13 files / 236 tests
  apps/export       6 files  / 48 tests
  apps/docs         15 files / 292 tests
pnpm lint:tokens        → 检查了 273 个文件，没有发现写死的数值（含 TL_UNKNOWN）
pnpm check:pages        → 检查了 1 个页面，没有发现问题
pnpm manifest           → 602 个设计变量、36 个组件、10 个楼层/骨架、1 个页面
pnpm export product-detail → 720 KB / 2048 KB 预算，通过
pnpm docs:build         → exit 0（构建产物冒烟检查含首屏体积阈值，见下方“文档站体积”）
```

文档站首屏体积（`apps/docs/test/build-lazy.test.ts`）逐步测量：
| 阶段 | 实测字节 | 增量 | 阈值调整 |
|---|---|---|---|
| 任务 12 结束基线 | 732418 | — | 73.6 万 |
| + Input/TextArea | 737039 | +4621 | 上调至 74.1 万 |
| + Keyboard | 740379 | +3340 | 上调至 74.4 万 |
| + Dialog 切换到 Input | 740314 | −65（移除临时内联样式比新增引用还省） | 不变（74.4 万） |

每一步都用真实 `vite build`（复用 `apps/docs` 自己的配置）+ 临时把阈值降到 1 逼出精确字节数的
方式测量，不是估算。

另外用 Vitest 浏览器模式跑通过后，还在真实 Vite dev server（`http://localhost:5173`，仓库里已有
的、非本次启动的开发服务器）里逐页打开 `/components/Input`、`/components/TextArea`、
`/components/Keyboard`、`/components/Dialog`（切到 `input` 示例）核对，控制台零报错，内容与契约/
示例/rules.md 渲染一致。

## 5. ddds/Figma 对照表

### Input（type="search"，参考 `~/App/ddds/src/components/搜索栏/搜索栏.tsx`）

| 属性 | ddds 值（file:line） | 新 token | 解析值 | 是否一致 |
|---|---|---|---|---|
| 背景色 | `bg-light-white`（搜索栏.tsx:25），`light.white`=`#FFFFFF`（`packages/tokens/src/primitive/color.json:114`） | `color.bg.card` | `#FFFFFF` | ✅ 精确一致 |
| 圆角 | `rounded-[16px]`（搜索栏.tsx:25） | `radius.16` | `16px` | ✅ 精确一致 |
| 高度 | `py-[2px]`+`h-[28px]`按钮撑出=32（搜索栏.tsx:25,34） | `size.32` | `32px` | ✅ 一致（推导值） |
| 水平内边距 | `pl-[9px]`（搜索栏.tsx:25） | `space.9` | `9px` | ✅ 左侧精确一致；右侧改用同一值而非 `pr-[2px]`，见 rules.md 说明 |
| 文字样式 | `text-[14px] leading-[16px]`（搜索栏.tsx:30） | `type-standard-14` | `14px/16px/regular` | ✅ 精确一致 |

### Input（type="text"，参考 Figma「备注」屏 fig.xml，node `25720:189511`）/ TextArea（同一节点）

| 属性 | Figma 值（fig.xml:line） | 新/复用 token | 解析值 | 是否一致 |
|---|---|---|---|---|
| 左/上内边距 | 占位文字节点 `25720:189512` 位于 `x=9,y=9`（fig.xml:12509） | `space.9` | `9px` | ✅ 精确一致 |
| 右内边距 | 字数节点 `25720:189514` 在 `x=301,w=35`，容器宽 354，`354-(9+301+35)=9`（fig.xml:12508,12511） | `space.9` | `9px` | ✅ 精确一致（推导） |
| 下内边距 | 无独立证据（字数行到容器底部几何差 6px，判断为文字行距余量非独立设计值） | `space.9`（对称假设） | `9px` | ⚠️ 无独立证据，见 concerns |
| TextArea 最小高度 | 容器 `25720:189511` `height=80`（fig.xml:12508） | `text-area.min-height`（新组件值） | `80px` | ✅ 精确一致 |
| 文字样式 | 占位文字 `height=16`（fig.xml:12509），与 `text.standard.14` 行高吻合，且与搜索栏独立来源互相印证 | `type-standard-14` | `14px/16px/regular` | ✅ 一致（交叉验证） |
| 字数统计文字 | 统计行 `height=14`（fig.xml:12510） | `type-standard-12` | `12px/14px/regular` | ✅ 一致（行高吻合） |
| 背景色/圆角 | **无 Figma 依据**（`get_metadata` 不含填充/描边） | `color.bg.page`+`radius.6`（复用既有语义值，非新增） | — | ⚠️ 无证据支撑，延续 Dialog 临时样式，见 concerns |

### Keyboard（参考 `~/App/ddds/src/components/键盘/键盘.tsx`，Figma node `248:72583`）

| 属性 | ddds 值（file:line） | 新/复用 token | 解析值 | 是否一致 |
|---|---|---|---|---|
| 背景色 | `KB_BG='rgba(209,213,219,0.9)'`（键盘.tsx:7） | `keyboard.bg`（新） | `rgba(209,213,219,0.9)` | ✅ 精确一致 |
| 背景模糊 | `blur(54px)`（键盘.tsx:135-136） | `keyboard.backdrop-blur`（新） | `54px` | ✅ 精确一致 |
| 字母键背景 | `KEY_WHITE='#FFFFFF'`（键盘.tsx:8） | `color.bg.card`（复用） | `#FFFFFF` | ✅ 精确一致 |
| 功能键背景 | `KEY_GRAY='#ADB3BC'`（键盘.tsx:9） | `keyboard.key-secondary-bg`（新） | `#ADB3BC` | ✅ 精确一致 |
| 按键文字色 | `color:'#000'`（键盘.tsx:84,107） | `keyboard.key-text`（新） | `#000000` | ✅ 精确一致（与 `color.text.primary`#1A1A1A 不同，未误复用） |
| 按键圆角 | `KEY_RADIUS=4.6`（键盘.tsx:11） | `keyboard.key-radius`（新） | `4.6px` | ✅ 精确一致 |
| 按键阴影 | `'0px 1px 0px rgba(0,0,0,0.3)'`（键盘.tsx:10） | `keyboard.key-shadow`（新） | 同值 | ✅ 精确一致 |
| 大写字母字号/字距 | `fontSize:22, letterSpacing:0.35`（键盘.tsx:83,85） | `keyboard.letter-upper`（新） | `22px`/`0.35px` | ✅ 精确一致 |
| 小写字母字号/字距 | `fontSize:26, letterSpacing:0.364`（键盘.tsx:83,85） | `keyboard.letter-lower`（新） | `26px`/`0.364px` | ✅ 精确一致 |
| 功能键短文案字号/字距 | `fontSize:13, letterSpacing:-0.078`（键盘.tsx:106,108） | `keyboard.fn-label-short`（新） | `13px`/`-0.078px` | ✅ 精确一致 |
| 功能键长文案字号/字距 | `fontSize:16, letterSpacing:-0.32`（键盘.tsx:106,108） | `keyboard.fn-label-long`（新） | `16px`/`-0.32px` | ✅ 精确一致 |
| 宽功能键宽度 | `width={85.5}`（键盘.tsx:182,184） | `keyboard.fn-key-wide-width`（新） | `85.5px` | ✅ 精确一致 |
| 键高/普通功能键宽 | `KEY_H=42`（键盘.tsx:12） | `size.42`（复用） | `42px` | ✅ 精确一致 |
| 表情/听写行上内边距 | `padding:'17px 24px 0'`（键盘.tsx:188） | `keyboard.emoji-row-padding-top`（新） | `17px` | ✅ 精确一致（24px 复用 `space.24`） |
| 各行间距/内边距（5/6/8/9/12/14/24） | 键盘.tsx:127,143,148,153,167,181 | `space.5/6/8/9/12/14/24`（全部复用既有） | 同值 | ✅ 精确一致，零新增 |
| Shift 图标 | 自绘 SVG（键盘.tsx:26-38），实心/描边区分状态 | 复用 `TriangleUp` | — | ⚠️ 形状近似替代，激活态视觉简化（见 2.3） |
| 删除图标 | 自绘 SVG（键盘.tsx:40-47） | 复用 `Close` | — | ⚠️ 形状替代（通用叉号，非气泡+叉号） |
| 表情图标 | 自绘 SVG，`viewBox 27×27`（键盘.tsx:49-58） | 新增 `Emoji`，路径按比例缩放 | — | ✅ 路径几何精确缩放，非重新设计 |
| 听写图标 | 自绘 SVG（键盘.tsx:60-69） | 复用 `Microphone` | — | ✅ 形状本就一致 |
| 底部横条 | 内置黑色横条（键盘.tsx:196-203） | 复用 `<HomeIndicator mode="light">` | — | ✅ 复用既有组件，未重复实现 |

## 6. 新增与变化的基准图

**新增（12 张，均已打开逐张检查，视觉符合预期）**：
- `input-{text,search,with-value,disabled,controlled}-chromium-darwin.png`（5 张，`components.test.tsx`）
- `text-area-{default,with-count,disabled,controlled}-chromium-darwin.png`（4 张，`components.test.tsx`）
- `keyboard-{upper,lower,symbol}-chromium-darwin.png`（3 张，`components.test.tsx`；曾放大裁切表情图标区域确认渲染正确）

**变化（1 张）**：
- `dialog-input-chromium-darwin.png`（`overlays.test.tsx`）：Dialog 卡片略变矮（内边距
  12px→9px），占位文字颜色由 `text-secondary` 改为 `Input` 自己的 `text-tertiary`（placeholder）/
  `text-primary`（value），无值状态下不显示清除按钮，视觉差异对应 Dialog rules.md「决策：输入类
  结构使用 Input 组件」一节。已用 `vitest run -u` 更新并逐像素对照旧图确认差异范围与预期一致。

**没有其它任何已有基准图变化**（已核对 `git status --porcelain` 只涉及上述 13 张 png）。

## 7. 文件变更清单

三次功能提交 + 一次引用修正提交：

**`4ad2e8f` feat(ui): 新增输入框 Input、多行输入 TextArea 两个组件**
- 新增：`packages/ui/src/input/{Input.tsx,index.ts,input.contract.ts,input.demos.tsx,rules.md}`
- 新增：`packages/ui/src/text-area/{TextArea.tsx,index.ts,text-area.contract.ts,text-area.demos.tsx,rules.md}`
- 新增：`packages/tokens/src/component/text-area.json`
- 新增：`packages/ui/test/{input.test.tsx,text-area.test.tsx}`
- 新增：9 张截图基准（见上）
- 修改：`packages/ui/src/{contracts.ts,index.ts}`（注册两个新契约/示例）
- 修改：`packages/ui/test/{contracts.test.ts,browser/components.test.tsx}`（名单/交互测试/截图注册）
- 修改：`packages/tokens/dist/*`（重新构建）
- 修改：`apps/docs/test/build-lazy.test.ts`（首屏体积阈值 73.6万→74.1万，含实测记录）

**`f4e6d01` feat(ui): 新增键盘 Keyboard 组件（仅用于原型示意）**
- 新增：`packages/ui/src/keyboard/{Keyboard.tsx,index.ts,keyboard.contract.ts,keyboard.demos.tsx,rules.md}`
- 新增：`packages/ui/src/icon/svg/Emoji/{12,16,24,32}.svg`
- 新增：`packages/tokens/src/component/keyboard.json`
- 新增：`packages/ui/test/keyboard.test.tsx`
- 新增：3 张截图基准（见上）
- 修改：`packages/ui/src/icon/{icon.contract.ts,names.ts,rules.md}`（图标数 203→204）
- 修改：`packages/ui/src/{contracts.ts,index.ts}`、`packages/ui/test/{contracts.test.ts,browser/components.test.tsx}`（注册 Keyboard）
- 修改：`packages/tokens/dist/*`（重新构建）
- 修改：`apps/docs/test/build-lazy.test.ts`（阈值 74.1万→74.4万）

**`101db6e` fix(ui): Dialog 输入类结构切换到 Input 组件**
- 修改：`packages/ui/src/dialog/{Dialog.tsx,dialog.contract.ts,dialog.demos.tsx,rules.md}`
- 修改：`packages/ui/test/browser/__screenshots__/overlays.test.tsx/dialog-input-chromium-darwin.png`

**`8f63587` docs(tokens): 修正 text-area.min-height 的 fig.xml 行号引用**
- 修改：`packages/tokens/src/component/text-area.json`（行号精确化，"12420 行附近"→"12508 行"）+ 重新构建的 `dist/*`

## 8. 自我审查

审查方式：`git diff` 通读三次提交的完整 diff（非摘要），逐文件检查。发现并处理的问题：
- `dialog.demos.tsx` 新注释里遗留了对 rules.md 旧标题「Task 13 交接」的引用，而该标题已改名为
  「决策：输入类结构使用 Input 组件」——已在提交前修正。
- 初版 `keyboard.json` 里 `fn-key-wide-width` 的 `$description` 用了字面量 `width={85.5}`，被
  style-dictionary 的引用解析器误当成 token 引用（`{85.5}`）导致构建报"1 个引用找不到"——排查后
  改成不含花括号的表述（"width 参数（85.5）"），并因此顺带确认了同类问题不存在于其它新增字段
  （逐条 grep 过文件里所有 `{...}` 片段）。
- `text-area.json` 里 `min-height` 的 fig.xml 行号引用最初写成"12420 行附近"（不精确），复核时
  发现真实行号是 12508，已单独提交修正（`8f63587`）。
- Dialog 撤回—重做的过程中，手动核对过 `git diff --stat` 确认恢复的内容与撤回前逐字节一致
  （`diff` 命令空输出），避免"复原时手滑漏改一处"的风险。
- 确认过三次提交各自独立可用：每次提交前都在该次提交对应的中间状态跑过
  `pnpm -r run typecheck`（仅 ui 包）+ `pnpm --filter @ddmc-ds/ui exec vitest run`（全量）+
  `pnpm --filter @ddmc-ds/docs run test`+ `pnpm lint:tokens`，全部通过后才提交，不是"先全量实现
  再一次性放进三个提交"。

## 9. Concerns

1. **TextArea/Input(type=text) 的背景色与圆角没有 Figma/ddds 强证据**——`get_metadata`（fig.xml）
   不含填充/描边信息，ddds 也没有对应组件，延续了 Dialog 输入类结构切换前的临时样式
   （`bg-page`+`rounded-6`）。这是本任务范围内唯一一处"没有独立证据、按既有惯例继续"的视觉决策，
   已在两个组件的 rules.md 里明确标注为待核实项。如果之后拿到这个屏幕的富 Figma 数据（重新连上
   Figma 桌面应用、或有新的 `get_design_context` 记录），应该重新核实这两个值。
2. **TextArea 下内边距（9px）是对称假设，不是独立测得的证据**——fig.xml 测得的字数行到容器底部
   几何差是 6px 而非 9px，判断为文字行高余量、不是独立设计值，因此统一取 9px 与其余三边对称。
   概率上合理，但严格说不是"测量值"，已在 rules.md 说明推理过程。
3. **Keyboard 的 Shift 图标丢失了"激活/未激活"的视觉区分**——复用现有 `TriangleUp`（只有实心
   画法）代替 ddds 的实心/描边切换，已在 rules.md 记录为已知简化。Keyboard 全程 mockup/
   aria-hidden，功能影响为零，纯视觉保真度的轻微妥协。
4. **13b（Swiper/ImageViewer/InfiniteScroll 的 antd 封装）不在本次范围内**，按 P3-R21 裁决是
   独立的后续 dispatch，本报告/本次提交完全没有触碰。

## Fix round 1

依据 `task-13a-fix1-brief.md`（4ad2e8f..8f63587 走查的两个 Important + 一个 Minor），处理三件事：
引用修正、Shift/Shift filled 图标族、Backspace 图标族。三件事都不需要 NEEDS_CONTEXT——brief 给的
路径/取值与代码库现状一致，没有发现矛盾。

### 1. 引用修正：Input/TextArea 的背景色/圆角确有 ddds 依据

原报告 concerns #1 与两份 rules.md 都把 `bg-page`+`rounded-6` 标成"没有 Figma/ddds 强证据支撑"。
这个结论是错的：ddds `~/App/ddds/src/components/弹窗/弹窗.tsx:212-214` 的输入类结构包裹层写着

```
212	              backgroundColor: dark.black4,
213	              borderRadius: 6,
214	              padding: 12,
```

`dark.black4`（`~/App/ddds/src/tokens/colors.ts:24`）是 `#F5F5F5`，`packages/tokens/src/primitive/color.json:4-13`
的 `$description` 明确写着"旧仓库 dark.black4 (#F5F5F5)"，即精确等于本仓库 `color.bg.page`；
`borderRadius: 6` 精确等于 `rounded-6`。`get_metadata`（fig.xml）确实不含颜色/圆角，这一点原文
没错，但结论下早了——证据不在 Figma dumps 里，而在 ddds 源码里，且已经在场（Input/TextArea 的
背景/圆角本来就是"沿用 Dialog 输入类结构切换前的实现"，只是没人把这处实现挖出来对照）。

修正范围：只改了两处被点名的段落（`input/rules.md:56`、`text-area/rules.md:38-42`），去掉"没有
依据/待核实"的表述，加上 弹窗.tsx:212-214 + colors.ts:24 + color.json:4-13 的完整引用链。**没有
改动 padding**（12px→9px 的差异本来就已经用 Figma「备注」屏证据单独解释，brief 明确说"leave
it"）；也没有改动 TextArea 下内边距的对称假设（原报告 concerns #2，是另一件独立的事，brief 没有
要求处理）。task-13a-report.md 本文档的 §5 对照表与 §9 concerns 保留原样，不倒填历史——这次修正
的完整说明就在这个 Fix round 1 小节里。

### 2. Shift / Shift filled 图标族（P3-R22 裁决）

**问题**：原实现复用既有 `TriangleUp`（一个简单实心三角形）代替 ddds 的 Shift 键图形，既不是
ddds 的"房子/箭头"形状（缺挡板/stem），也丢失了 ddds 用实心/描边区分大写激活/小写未激活的状态
视觉——大小写两种模式渲染同一个图标。

**推导方法**：ddds `ShiftIcon`（`~/App/ddds/src/components/键盘/键盘.tsx:26-38`）：

```tsx
<svg width="19" height="16" viewBox="0 0 19 16" fill="none">
  <path
    d="M9.5 0.5L18.5 9.5H13.5V15.5H5.5V9.5H0.5L9.5 0.5Z"
    fill={active ? '#000' : 'none'}
    stroke={active ? 'none' : '#000'}
    strokeWidth="1.4"
    strokeLinejoin="round"
  />
</svg>
```

选 24 作为基准尺寸：19×16 的框居中放进 24×24——水平方向 `(24-19)/2=2.5`px 留白，垂直方向
`(24-16)/2=4`px 留白，即把原始路径的每个坐标整体加上 `(+2.5, +4)`：

| 原始顶点（19×16） | +offset (2.5, 4) → 24×24 基准 |
|---|---|
| (9.5, 0.5) | (12, 4.5) |
| (18.5, 9.5) | (21, 13.5) |
| (13.5, 9.5) | (16, 13.5) |
| (13.5, 15.5) | (16, 19.5) |
| (5.5, 15.5) | (8, 19.5) |
| (5.5, 9.5) | (8, 13.5) |
| (0.5, 9.5) | (3, 13.5) |

24 基准路径：`M12 4.5L21 13.5H16V19.5H8V13.5H3L12 4.5Z`，描边宽度直接取 ddds 的 `1.4`（未缩放）。
验证过居中后仍然保持 ddds 原有的左右/上下对称（原始框本身左右各留 0.5px、上下各留 0.5px，等比例
平移后 24 框内左右各留 3px、上下各留 4.5px，两侧相等）。

12/16/32 三档在这个 24 基准上整体等比缩放（坐标与描边宽度一起乘，round 到 3 位小数，与图标库
`Emoji`/`Microphone` 等既有图标"每个尺寸单独等比缩放坐标"的惯例一致）：

| 尺寸 | 缩放比 | path | stroke-width |
|---|---|---|---|
| 12 | 0.5 | `M6 2.25L10.5 6.75H8V9.75H4V6.75H1.5L6 2.25Z` | 0.7 |
| 16 | 0.667 | `M8 3L14 9H10.667V13H5.333V9H2L8 3Z` | 0.933 |
| 24（基准） | 1 | `M12 4.5L21 13.5H16V19.5H8V13.5H3L12 4.5Z` | 1.4 |
| 32 | 1.333 | `M16 6L28 18H21.333V26H10.667V18H4L16 6Z` | 1.867 |

`Shift`（描边/未激活，对应 ddds `active=false`）四个尺寸文件，`fill="none"` 继承自 `<svg>`，路径
只写 `stroke`+`stroke-width`+`stroke-linejoin="round"`：

```
12: <path d="M6 2.25L10.5 6.75H8V9.75H4V6.75H1.5L6 2.25Z" stroke="#1A1A1A" stroke-width="0.7" stroke-linejoin="round"/>
16: <path d="M8 3L14 9H10.667V13H5.333V9H2L8 3Z" stroke="#1A1A1A" stroke-width="0.933" stroke-linejoin="round"/>
24: <path d="M12 4.5L21 13.5H16V19.5H8V13.5H3L12 4.5Z" stroke="#1A1A1A" stroke-width="1.4" stroke-linejoin="round"/>
32: <path d="M16 6L28 18H21.333V26H10.667V18H4L16 6Z" stroke="#1A1A1A" stroke-width="1.867" stroke-linejoin="round"/>
```

`Shift filled`（实心/激活，对应 ddds `active=true`）四个尺寸文件，同一组路径改成纯 `fill`、不写
`stroke`（与库内既有纯实心图标 `TriangleUp` 同一写法）：

```
12: <path d="M6 2.25L10.5 6.75H8V9.75H4V6.75H1.5L6 2.25Z" fill="#1A1A1A"/>
16: <path d="M8 3L14 9H10.667V13H5.333V9H2L8 3Z" fill="#1A1A1A"/>
24: <path d="M12 4.5L21 13.5H16V19.5H8V13.5H3L12 4.5Z" fill="#1A1A1A"/>
32: <path d="M16 6L28 18H21.333V26H10.667V18H4L16 6Z" fill="#1A1A1A"/>
```

`Keyboard.tsx` 切换：小写模式渲染 `<Icon name="Shift" size={16} />`，大写模式渲染
`<Icon name="Shift filled" size={16} />`（`symbol` 模式本来就不渲染 Shift，改用 `#+=` 文字键，
不受影响）。

### 3. Backspace 图标族（与 Shift 同批修复，同一套推导方法）

**问题**：原实现复用既有 `Close`（简单叉号）代替 ddds 标志性的"气泡+叉号"退格符号，形状不保真。

**推导方法**：ddds `DeleteIcon`（`~/App/ddds/src/components/键盘/键盘.tsx:40-47`）：

```tsx
<svg width="24" height="17" viewBox="0 0 24 17" fill="none">
  <path d="M8.5 1H23V16H8.5L1 8.5L8.5 1Z" stroke="#000" strokeWidth="1.3" strokeLinejoin="round" />
  <path d="M12 5.5L18.5 11.5M18.5 5.5L12 11.5" stroke="#000" strokeWidth="1.5" strokeLinecap="round" />
</svg>
```

ddds 原始宽度已经是 24，与图标尺寸阶梯天然吻合，直接选 24 作为基准；17 高的框在 24×24 里居中，
垂直方向 `(24-17)/2=3.5`px 留白（水平方向 offset=0，宽度已经匹配）。两条路径的每个坐标整体加上
`(+0, +3.5)`：

24 基准：气泡 `M8.5 4.5H23V19.5H8.5L1 12L8.5 4.5Z`（描边 1.3，未缩放），叉号
`M12 9L18.5 15M18.5 9L12 15`（描边 1.5，未缩放）。居中后气泡水平方向左右各留 1px、垂直方向
上下各留 4.5px，与 ddds 原图（水平各留 1px、垂直各留 1px）的水平留白完全一致，垂直留白因为框高
从 17 变成 24 而按比例放大，两侧仍然相等。

12/16/32 三档整体等比缩放：

| 尺寸 | 缩放比 | 气泡 path | 气泡 stroke-width | 叉号 path | 叉号 stroke-width |
|---|---|---|---|---|---|
| 12 | 0.5 | `M4.25 2.25H11.5V9.75H4.25L0.5 6L4.25 2.25Z` | 0.65 | `M6 4.5L9.25 7.5M9.25 4.5L6 7.5` | 0.75 |
| 16 | 0.667 | `M5.667 3H15.333V13H5.667L0.667 8L5.667 3Z` | 0.867 | `M8 6L12.333 10M12.333 6L8 10` | 1 |
| 24（基准） | 1 | `M8.5 4.5H23V19.5H8.5L1 12L8.5 4.5Z` | 1.3 | `M12 9L18.5 15M18.5 9L12 15` | 1.5 |
| 32 | 1.333 | `M11.333 6H30.667V26H11.333L1.333 16L11.333 6Z` | 1.733 | `M16 12L24.667 20M24.667 12L16 20` | 2 |

四个尺寸文件（气泡+叉号都不填色，只描边，与 ddds 一致）：

```
12: <path d="M4.25 2.25H11.5V9.75H4.25L0.5 6L4.25 2.25Z" stroke="#1A1A1A" stroke-width="0.65" stroke-linejoin="round"/>
    <path d="M6 4.5L9.25 7.5M9.25 4.5L6 7.5" stroke="#1A1A1A" stroke-width="0.75" stroke-linecap="round"/>
16: <path d="M5.667 3H15.333V13H5.667L0.667 8L5.667 3Z" stroke="#1A1A1A" stroke-width="0.867" stroke-linejoin="round"/>
    <path d="M8 6L12.333 10M12.333 6L8 10" stroke="#1A1A1A" stroke-width="1" stroke-linecap="round"/>
24: <path d="M8.5 4.5H23V19.5H8.5L1 12L8.5 4.5Z" stroke="#1A1A1A" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="M12 9L18.5 15M18.5 9L12 15" stroke="#1A1A1A" stroke-width="1.5" stroke-linecap="round"/>
32: <path d="M11.333 6H30.667V26H11.333L1.333 16L11.333 6Z" stroke="#1A1A1A" stroke-width="1.733" stroke-linejoin="round"/>
    <path d="M16 12L24.667 20M24.667 12L16 20" stroke="#1A1A1A" stroke-width="2" stroke-linecap="round"/>
```

`Keyboard.tsx` 切换：三种模式统一渲染 `<Icon name="Backspace" size={16} />`（原来的 `Close`
在三种模式下都被替换，删除键的位置/存在与模式无关，本来就不受 `isSymbol`/`isUpper` 条件影响）。

### 4. 图标库注册

新增 3 个图标目录（`Shift`、`Shift filled`、`Backspace`，各 4 个尺寸文件，共 12 个 SVG），
`pnpm --filter @ddmc-ds/ui gen:icons` 重新扫描后图标总数 204→207，自动重写
`packages/ui/src/icon/names.ts`（生成器脚本本身没有改动）。手工同步两处写死的计数：
`packages/ui/src/icon/icon.contract.ts` 的 `name` 字段 `description`、`packages/ui/src/icon/rules.md`
顶部说明。`IconGallery`（`apps/docs/src/pages/components/IconGallery.tsx`）的"共 N 个图标"文案和
搜索过滤测试都用 `ICON_NAMES.length`/动态断言，不需要改；新图标名都不含"cart"子串，
`apps/docs/test/browser/icon-gallery.test.tsx` 里"搜索 cart 恰好 2 个结果"的断言不受影响
（已跑过，仍然通过）。

### 5. `keyboard/rules.md`「决策：功能键图标」表格与「常见误用」同步更新

Shift 行、删除行按上面两节的推导方法重写，不再是"复用 TriangleUp/Close 的简化说明"；删掉了
「常见误用」里"期待 Shift 图标能像 ddds 一样区分实心/描边"这条——这个限制已经不存在了。听写/表情
两行未改动。

### 6. 截图基准：Keyboard 三张（预期变化，逐张开图确认）

按 brief 要求只更新 Keyboard 的 3 张基准（`vitest run --project browser -t keyboard -u`），改前先
跑无 `-u` 的版本确认失败原因确实是图标差异（3 pixel-diff 均落在两个功能键的图标区域，其余像素
0 差异）。更新后 `git status --porcelain` 只有这 3 张 png 在 `M`，没有牵连任何其它组件的基准
（Input/TextArea/Dialog/Icon 等契约示例截图 0 变化）。

用 `sips`/Python·PIL 把三张新基准里的两个功能键区域裁剪放大 8× 逐张开图核对（zoom-check）：

- **`keyboard-upper`**：左侧功能键——**实心**黑色房子/箭头形状（`Shift filled`），与 ddds 大写
  激活态一致；右侧功能键——气泡+X 形状（`Backspace`），指向左侧的"尖角"清晰可见。
- **`keyboard-lower`**：左侧功能键——同一个房子/箭头形状，但只有**描边**、内部透空（`Shift`），
  与 ddds 小写未激活态一致，和 upper 的实心版本形成清楚的视觉区分；右侧功能键——同一个
  `Backspace` 图形（删除键不随大小写变化）。
- **`keyboard-symbol`**：左侧功能键渲染文字 `#+=`（不受本次改动影响，符号模式本来就不显示
  Shift 图标）；右侧功能键——同一个 `Backspace` 图形。

三张图整体版式（字母/功能键排布、间距、颜色）与改动前逐像素一致，diff 只集中在两个功能键图标
本身。

### 7. 测试结果

```
pnpm --filter @ddmc-ds/ui run typecheck        → 0 错误
pnpm --filter @ddmc-ds/ui exec vitest run --project unit
    test/keyboard.test.tsx test/icon.test.tsx test/icon-names-freshness.test.ts
    test/icon-node-safety.test.ts test/contracts.test.ts   → 5 files / 20 tests 全过
pnpm --filter @ddmc-ds/ui exec vitest run --project browser -t keyboard（改前）
    → 3 个截图基准按预期失败（仅图标区域像素差异），交互/无障碍测试仍然全过
pnpm --filter @ddmc-ds/ui exec vitest run --project browser -t keyboard -u（改后）
    → 3 passed，基准已更新

提交前跑的全量列表（component-standard.md §9）：
pnpm -r run typecheck        → 全部 11 个工作区包 Done，0 错误
pnpm -r run test             → 全部包通过，测试数与 Task 13a 报告一致（无回归、无新增）：
  packages/tokens   4 files  / 124 tests
  tools/governance  4 files  / 70 tests
  tools/token-lint  6 files  / 124 tests
  packages/ui       38 files / 1062 tests
  packages/biz      4 files  / 86 tests
  tools/figma       22 files / 373 tests
  packages/blocks   8 files  / 138 tests
  tools/structure   2 files  / 589 tests
  packages/page     13 files / 236 tests
  apps/export       6 files  / 48 tests
  apps/docs         15 files / 292 tests
pnpm lint:tokens              → 检查了 273 个文件，没有发现写死的数值
pnpm check:pages              → 检查了 1 个页面，没有发现问题
pnpm manifest                 → 602 个设计变量、36 个组件、10 个楼层/骨架、1 个页面（与 Task 13a 一致，
                                  本轮不涉及任何组件/token 新增）
pnpm export product-detail    → 720 KB / 2048 KB 预算，图标 12 个，与 Task 13a 报告完全一致
                                  （product-detail 页面不引用 Keyboard，导出子集不受影响）
pnpm docs:build                → exit 0
```

首屏体积阈值（`apps/docs/test/build-lazy.test.ts`）未受影响、未调整：本轮只新增图标 SVG 资产与
改写 Keyboard 内部图标引用，没有新增/修改任何组件契约（中文名/说明/变体），而阈值只对契约清单的
体积敏感（图标本身走 lazy/子集加载，不进首屏入口），`apps/docs` 测试全过（292/292，含该阈值
断言）证实了这一点。

### 8. 文件变更清单

**新增**：
- `packages/ui/src/icon/svg/Shift/{12,16,24,32}.svg`
- `packages/ui/src/icon/svg/Shift filled/{12,16,24,32}.svg`
- `packages/ui/src/icon/svg/Backspace/{12,16,24,32}.svg`

**修改**：
- `packages/ui/src/icon/names.ts`（生成产物，204→207 个图标，`Backspace`/`Shift`/`Shift filled`
  三个新条目按字母序插入）
- `packages/ui/src/icon/icon.contract.ts`（`description` 计数 204→207）
- `packages/ui/src/icon/rules.md`（顶部计数 204→207）
- `packages/ui/src/keyboard/Keyboard.tsx`（Shift 图标按 `isUpper` 切换 `Shift`/`Shift filled`；
  删除键图标从 `Close` 换成 `Backspace`）
- `packages/ui/src/keyboard/rules.md`（「决策：功能键图标」表格 Shift/删除两行重写；「常见误用」
  删掉一条已解决的限制说明）
- `packages/ui/src/input/rules.md`（背景/圆角引用修正，见上方第 1 节）
- `packages/ui/src/text-area/rules.md`（同上）
- `packages/ui/test/browser/__screenshots__/components.test.tsx/keyboard-{upper,lower,symbol}-chromium-darwin.png`
  （3 张基准更新，见上方第 6 节）

没有改动任何 `packages/tokens/src/**`（本轮不涉及组件值/token 新增或改名，Shift/Backspace 是纯
图标几何，不走 token 系统），没有改动任何契约的 props/states/variants（`packages/ui/src/contracts.ts`、
`src/index.ts` 均不需要改，因为没有新组件，只有新图标+已有组件内部的图标引用切换）。

### 9. 自我审查

- `git diff` 逐文件通读：`Keyboard.tsx` 的改动只有两行（Shift 图标名三元表达式、Backspace
  图标名），没有牵连其它逻辑；`icon.contract.ts`/`icon/rules.md` 的改动只有计数数字。
- 逐一 `cat` 过新增的 12 个 SVG 文件，核对 path 坐标与 stroke-width 和上面的推导表格逐项一致，
  颜色统一 `#1A1A1A`（`Icon` 组件的 `toCurrentColor` 正则 `/(?:stroke|fill)="#[0-9A-Fa-f]{3,8}"/`
  能命中，`icon.test.tsx` 断言过替换后不残留任何十六进制颜色，已跑过验证）。
- 确认 `Shift filled` 目录名带空格（不是连字符）是 brief 原文的字面要求（"Shift" / "Shift
  filled" 两个粗体名字），图标库现有目录名本来就大量使用空格（如 `Alarm clock`、`Down Left`），
  `gen-icon-names.ts` 的扫描逻辑对空格没有特殊处理，`names.ts` 生成结果确认正常（`"Shift filled"`
  作为一个完整的联合类型字符串字面量）。
- 确认没有把这次修正之外的任何"待核实"标记一并抹掉——`text-area/rules.md` 下内边距对称假设
  （原 concerns #2）和 Trash can 不是清除按钮证据的说明都原样保留，brief 没有要求处理。
- `git status --porcelain` 结束前确认：只有上方「文件变更清单」列出的路径，没有 `dist-manifest/`、
  `dist-html/`、`apps/docs/dist/`（均 gitignored，构建验证后未提交），没有 `.vitest-attachments/`
  下的失败截图残留（改动前失败留下的 `keyboard-*-actual/diff` 已手动清理；该目录本身是
  gitignored，不影响 `git status`，但按 brief「delete stray failure PNGs」要求仍手动清理了）。
- P3-R22 裁决明确点名 Shift 用 "Ruling P3-R22"；Backspace 的处理方式相同但 brief 本身没有给出
  单独的 ruling 编号，rules.md 与本节都写成"与 Shift 同批修复"而不是编造一个不存在的裁决号。

### Status

DONE。三个 Important/Minor 都已处理，无 NEEDS_CONTEXT——brief 里的每一条路径、行号、取值都与
当前代码库/ddds 只读引用完全对得上，没有发现需要用户澄清的矛盾。
