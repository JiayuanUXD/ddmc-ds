# @ddmc-ds/page

DDMC 设计系统的页面引擎：页面配置格式（`content/pages/<id>/page.json`）的 zod 定义与 JSON Schema、
四种引用（`$mock`/`$asset`/`$var`/`$event`）的解析、8 种动作、状态应用、中文校验器与渲染器
（`PageView`）。三个入口：

- `@ddmc-ds/page`（`src/index.ts`）：主入口，导出 `PageView` 与 `core` 的全部内容。渲染要用到
  `@ddmc-ds/ui` 的 `DeviceProvider`/`showToast`，间接引入 antd-mobile，浏览器/Vite 环境用这个入口——
  具体来说是两个 app 里**真正把页面渲染出来**的部分：`apps/export/src/viewer/Viewer.tsx`（单文件
  导出产物里的查看器）、`apps/docs/src/preview/PreviewPage.tsx`（文档站的页面预览 iframe），两者都
  从这里导入 `PageView`。跟 `core` 一样，不含任何 `node:*` 导入（`test/no-node-imports.test.ts`
  钉住这件事）。
- `@ddmc-ds/page/core`（`src/core.ts`）：浏览器 + node 都安全的纯逻辑入口，不依赖
  `@ddmc-ds/ui`/`@ddmc-ds/blocks` 主入口、antd-mobile、任何 CSS，也不含任何 `node:*` 导入，导出
  `pageConfigSchema`、`resolveRefs`、`applyState`、`validatePage`，以及
  `Registry`/`ContractRegistry`/`ContentSource`/`Issue` 等类型、`collectContentRefs`（final-fix D2）。
  给不需要 `PageView`、只需要这些纯逻辑的场景用：纯 node/tsx 脚本 `pnpm check:pages`
  （`packages/page/scripts/check-pages.ts`）用它（`pnpm manifest` 不用本包入口，直接读页面 JSON）；`apps/export` 构建期的 Vite 插件
  （`apps/export/scripts/page-plugin.ts`，跑在 node 里做导出前校验与内容收集，不是打进浏览器
  bundle 的运行时代码）也用它。原理（为什么要拆出一个不含 antd-mobile 的入口）见
  `packages/blocks/README.md`。
- `@ddmc-ds/page/node`（`src/node.ts`，fix round 1 #1 新增）：只导出 `loadContent(root)`（用到
  `node:fs`/`node:path`），只对 node 安全。以前挂在 `core` 上连带导出，会导致每个浏览器端 bundle
  都夹带 `node:*`（被 Rolldown/Vite 打 "externalized for browser compatibility" 的警告，`vite dev`
  这类不摇树的场景还会直接报错）；现在拆成独立入口，`core`/主入口都不再碰它。真正要读文件系统
  （`check-pages`/`manifest`/`apps/export` 的导出期构建脚本）的地方改从这里拿。

## 模块划分（`src/`）

- `zod-zh.ts`：全局把 zod 的报错信息设为中文（`z.config(z.locales.zhCN())`）。全包所有模块都从这里
  导入 `z`，不直接从 `'zod'` 导入。
- `schema.ts`：页面配置格式（共享接口 D）的 zod 定义：`pageConfigSchema`、`actionSchema`（8 种动作）、
  `jsonValue`（页面 JSON 里任意合法值，四种引用结构上都是它的子集）。
- `refs.ts`：识别与解析四种引用。`$mock` 支持任意深度的点号路径（`file.a.b`、数组下标
  `file.list.0`），查到的数据会**递归展开它自己内部的引用**（`$mock`/`$asset`/`$var`，final-fix D2）
  ——mock 数据依赖这一点
  （如条目内部用 `$asset` 引用图片），`resolveRefs` 用 `resolving: ReadonlySet<string>` 记录当前展开链
  上的 `$mock` key，同一个 key 在链上重复出现（A→B→A、或直接自引用）报 `E_MOCK_CYCLE` 而不是死递归到
  栈溢出；`$asset` 先过 `isSafeAssetPath`（拒绝绝对路径与任意 `..` 段，防止路径穿越读到
  `content/assets` 之外的文件，任务 9 fix round 1 #1）再经 `content.assetUrl`；`$var` 取当前页面变量；
  `$event` 只在提供了事件载荷（动作执行时）才解析，否则原样保留；键为空字符串时取整个载荷，其余按 `.`
  逐级下钻（`lookupEvent`，与校验器 `E_EVENT_FIELD` 检查的路径一致），下钻不到取 undefined。解析失败抛 `RefResolutionError`
  （带 `E_MOCK_MISSING`/`E_MOCK_CYCLE`/`E_ASSET_MISSING`/`E_ASSET_PATH`/`E_VAR_UNKNOWN` 中的一个错误
  编号，校验器与 `PageView` 都复用它）。
- `content-node.ts`（经 `node.ts` 导出为 `@ddmc-ds/page/node`）：`loadContent(root)`，只用
  `node:fs`/`node:path`。读 `<root>/mocks/*.json` 拼成
  `ContentSource.mocks`；`assetUrl(path)` 用 `isSafeAssetPath` 挡掉不安全的 `path`，再 `resolve` 后
  确认结果落在 `<root>/assets` 内部（比较时带尾部分隔符，防止 `assets-evil` 这类同前缀兄弟目录被
  字符串前缀误判），最后才检查文件是否真实存在。
- `state.ts`：`applyState(config, stateName?)` 计算某个状态的 `{ vars, patch, overlay? }`——vars 是
  「初始值 + 状态自己的 vars」，patch/overlay 整体替换（不与当前运行时状态合并，一个状态描述的是一份
  完整快照）。`applyPatch` 按楼层 id 把 patch 浅合并进原始 props。
- `validate.ts`：中文校验器 `validatePage(config, registry, content, tokenManifest?): Issue[]`。
  先过 zod 结构校验，再逐个骨架/插槽/楼层/动作/状态检查目标是否存在，最后解析引用校验 props；
  标识符、错误编号、数据形状都按共享接口 D。错误编号见下方"错误编号"一节。也导出 `pointer(parts)`（JSON Pointer 转义，`PageView.tsx`
  复用，final-fix D5）与 `PathSegment` 类型。props 校验（`checkProps`）额外做几件事：
  解析后的 props 里有契约没声明的键给 `W_PROP_UNKNOWN`（final-fix D1）；props 通过契约校验后，用
  `@ddmc-ds/ui/contracts` 的 `walkTokenKindFields` 递归找出每一处标了 `tokenKind` 的字段
  （Tag 的 `tone.{bg,border,text}`/`gradient` 等），逐条用 `isTokenOfKind` 核对是否已登记、`$type`
  是否匹配，不匹配报 `E_TOKEN_PATH`（阶段 3 修复轮 Track D，final-review.md I4，见下方专门一段）；
  props 通过契约校验后，逐条跑契约声明的 `checks`（`false` 变成一条以 check 自己 `id` 为 code 的
  Issue，`ctx` 是 `page`/`entry`/解析后的 `props`/JSON Pointer）；状态的 `patch` 用 `state.ts` 的
  `applyPatch` 与楼层原有 props 浅合并、按"初始 vars ⊕ 该状态的 vars"解析引用后重新跑一遍同一套
  props 检查（路径 `/states/<name>/patch/<id>/…`，`E_PROPS`/`W_PROP_UNKNOWN`/`E_TOKEN_PATH` 都会
  重新跑，但不重复跑 checks——"最小 runner"，不把每个状态都当成一次完整渲染）。`E_VAR_TYPE`：
  `increment`/`toggle`/`set` 字面量/状态 `vars` 与变量声明时的初始值类型（按 `typeof`，数组单独归为
  `array`）不符时报错，只检查字面量，引用（`$var` 等）留到运行时。

  **`tokenManifest` 参数（Track D）**：`LiteTokenManifest`（`@ddmc-ds/tokens/path-utils`），可选，
  缺省时完全跳过 `E_TOKEN_PATH` 检查。之所以是"调用方传入已加载好的数据"而不是"`validate.ts` 自己
  读文件"，原因与 `content: ContentSource` 完全一致：这个函数（连同 `core.ts`、主入口 `src/index.ts`）
  必须对浏览器 bundle 安全（`apps/export`/文档站都从这两个入口引用 `validatePage`），而权威加载函数
  `loadLiteTokenManifest` 依赖 `node:fs`。真正调用 `loadLiteTokenManifest()` 的只有
  `scripts/check-pages.ts`、`apps/export/scripts/page-plugin.ts` 这类明确只在 node 里跑的脚本，
  读完之后把结果原样传进来。`isTokenOfKind` 本身（判断逻辑）阶段 3 修复轮 Track D 起定义在
  `@ddmc-ds/tokens/path-utils`（不依赖 `node:fs` 的纯函数），`@ddmc-ds/tokens/manifest` 继续
  `export *` 重新导出，既有 `from '@ddmc-ds/tokens/manifest'` 的导入方不用改。
- `registry.ts`：`ContractRegistry`（校验器用，只含契约）与 `Registry`（`PageView` 用，含 render）
  两种注册表形状。把 `@ddmc-ds/blocks` 导出的一堆具体 props 形状互不相同的楼层/骨架直接赋值给
  `Registry` 不需要任何转换——`Block`/`Template` 的 `render` 用方法简写语法声明
  （`packages/blocks/src/define.ts`），TypeScript 按双变检查，不会像属性箭头函数类型那样按参数逆变
  拒绝异构集合（fix round 1 #3；`test/registry-assignability.test.ts` 有编译期回归测试）。
- `actions.ts`：动作执行器 `runActions`。`navigate.to` 可以写页面 id 或 `{ "$event": "<字段>" }`（整体评审 I-1：按事件载荷决定去向，例如一级页 `tabChange` 的 `{ "$event": "page" }`；校验器像 `set` 的 `value` 一样用 `E_EVENT_FIELD` 核对字段，运行时取不到非空字符串报 `E_ACTION_TARGET`）。`toast`/`navigate` 调用 `@ddmc-ds/ui` 的 `showToast`，
  所以不属于节点安全核心（`core.ts` 不导出它）。纯粹按顺序折叠：`setState` 在折叠中途执行时立刻用
  `applyState` 整体替换 vars/patch/overlay，之后的动作接着在新快照上继续生效。**从不抛异常**：
  `set` 的引用解析失败、`setState`/`openOverlay` 指向未声明的状态/浮层，都会被捕获成
  `ActionRunResult.error`（带下标，供调用方拼出精确路径），序列在出错处停下，出错之前的效果保留
  （fix round 1 #2）。`setState` 额外检查目标状态自己声明的 `overlay` 是否存在
  （`E_STATE_OVERLAY`，final-fix D5）：不存在时整个 `setState` 视为失败，不生效任何 vars/patch/overlay
  （与 `openOverlay` 目标不存在时的处理一致），不会静默地把 vars 换过去、只留下一个打不开的浮层名。
- `PageView.tsx`：渲染器。`DeviceProvider` 包裹，按骨架插槽渲染楼层，管理变量/当前状态/打开的浮层
  （单个"当前打开的浮层"，不是栈）。外部 `config`/`state` 变化时整体重挂载（重置全部运行时状态）；
  内部 `setState` 动作走组件自己的 `useState`，不重挂载。未知楼层/骨架/状态、props 解析或校验失败、
  初始 `state` prop 声明的浮层不存在（`E_STATE_OVERLAY`，final-fix D5）、动作序列执行失败，都通过
  `onIssue` 上报精确的 JSON Pointer 路径（用 `validate.ts` 的 `pointer()` 转义 `~`/`/`，final-fix D5
  第 2 条——事件名、楼层 id 理论上可以包含这两个字符，此前直接拼字符串模板会拼出错位的路径），
  不会让整棵树崩溃。**渲染期间发现的问题**（楼层/骨架未知、props 不合法、初始状态的浮层不存在）
  不会在渲染阶段直接调用 `onIssue`：先收集进一个每次渲染都清空重建的 ref，渲染提交到 DOM 之后用
  一个每次渲染后都跑一遍的 `useEffect` 统一上报，按 `` `${code}|${path}` `` 去重——同一个结构性
  问题只要 vars/patch 没变每次渲染都会被重新发现一遍，只在第一次出现时调用一次 `onIssue`
  （final-fix D5 第 3 条：消费方很自然地会在 `onIssue` 里把问题存进自己的 state，直接在渲染阶段调用
  会撞上 React"不要在渲染一个组件时触发另一个组件的更新"这条规则，实测确实会死循环）。**动作执行
  失败**（点击事件处理函数里发生，不是渲染阶段）刻意保持同步调用、不去重——每次点击都应该各自上报。
- `define.ts`（`@ddmc-ds/blocks`）的 `BlockContext.handler(event)`：`PageView` 在这里实现——只有
  `entry.on[event]` 非空时才返回一个回调，否则 `undefined`（final-fix D4，阶段方案 P1-R11）。
  返回的回调用 `(...args: [payload?: unknown]) => emit(event, ...args)` 转发而不是固定形参
  `(payload?: unknown) => emit(event, payload)`：后者会把"调用方到底传没传第二个参数"这个偶然细节
  从"0 个实参"改写成"1 个值为 undefined 的实参"，`emit` 内部读到的 `payload` 虽然还是
  `undefined`（对运行时行为没有影响），但依赖精确实参列表比较的断言（如 `toHaveBeenCalledWith`）
  会因此意外落空。

## 主题（组件暗黑模式 D3）

`PageView` 接受可选的 `theme?: 'light' | 'dark'`，原样交给 `DeviceProvider`，写到页面根节点（设备容器）的 `data-theme`：

- 传 `'dark'`：页面用暗黑模式；传 `'light'`：用浅色，系统是深色也压得住；
- 不传：不写这个属性——跟随系统（`@ddmc-ds/tokens` 的 `tokens.css` 有「跟随系统」块），或由宿主在外层元素上写的 `data-theme` 决定
  （就近的 `data-theme` 说了算，嵌套也成立）。

组件只认 CSS 变量，不需要 React 上下文；浮层（半屏面板、弹窗、轻提示）挂在设备容器里，跟着一起变。
**页面配置（`page.json`）不加主题字段**：深浅色是查看方式，不是页面内容，由宿主决定（文档站预览跟随站点的深浅色切换、
导出页面跟随系统并在查看器里提供切换，这两处的接线在暗黑模式计划的 D5）。

暗黑模式下页面骨架（一级页、二级页、半屏面板）在最上层统一叠一层 16% 黑蒙层（`@ddmc-ds/ui` 的 `NightDim`）：`PageView` 里由设备容器
只画一层——页面骨架与打开的半屏面板都请求时也不会叠两层——盖在半屏面板与它的遮罩之上，不接收指针、不进无障碍树，浅色下不渲染
（`test/browser/page-theme.test.tsx`）。

## `template.on` 与 `entry.visible`（阶段 4–5 修复波 Track 7 补写）

页面配置里有两处容易漏掉的声明，此前 README 没有写：

- **`template.on`**：顶层骨架（以及每个 `overlays.<name>.template`）与楼层一样，可以声明
  "事件名 → 动作列表"，`PageView` 在骨架 `emit(event, payload)` 时按同样的规则执行。
  典型用法是 `PrimaryTemplate` 的 `tabChange`：`set` 页面变量 `activeTab`，让底部导航的高亮
  真的跟着点击变化。校验器会检查事件名是否在该骨架契约的 `events` 里（与楼层用同一套检查）。
- **`entry.visible`**：楼层条目上的可选引用（通常是 `{ "$var": "..." }`），解析结果为假值时该楼层
  不渲染。它参与 `$var`/`$mock`/`$asset` 的引用解析与 `E_REF_*` 校验，可以按页面状态显隐楼层。

两者都写在 `packages/page/src/schema.ts` 的 `surfaceRefSchema`/`blockEntrySchema` 里，
文档站页面预览（`preview.html?kind=page&id=…&state=…`）可以直接验证。

## 错误编号

`validatePage` 返回的 `Issue.code`，以及 `PageView` 的 `onIssue` 复用同一套编号（运行时场景没有
静态编号可用时，用同样的构词法新增，见下表备注）：

| 编号 | 含义 | 来源 |
|---|---|---|
| `E_SCHEMA` | 结构错误（含楼层实例 id 不是 camelCase，final-fix D6） | 校验器 |
| `E_DUP_ID` | 楼层 id 重复（含所有浮层） | 校验器 |
| `E_TEMPLATE_UNKNOWN` | 未知骨架 | 校验器、`PageView` |
| `E_SLOT_UNKNOWN` | 骨架没有这个插槽 | 校验器 |
| `E_BLOCK_UNKNOWN` | 未知楼层 | 校验器、`PageView` |
| `E_BLOCK_SLOT` | 楼层不能放进这个插槽 | 校验器、`PageView` |
| `E_PROPS` | 解析引用后，props 不符合契约（楼层与骨架共用） | 校验器、`PageView` |
| `E_TOKEN_PATH` | props 里标了 `tokenKind` 的字段（如 Tag 的 `tone.bg`/`gradient`），取值不是一个已登记、且 `$type` 匹配的设计变量路径（阶段 3 修复轮 Track D，final-review.md I4） | 校验器（仅当调用方传入 `tokenManifest` 时） |
| `W_PROP_UNKNOWN` | props 里有契约没有声明的键，会被静默忽略（警告，final-fix D1） | 校验器 |
| `E_MOCK_MISSING` | 模拟数据不存在（含 `$mock` 数据内部嵌套的引用，final-fix D2） | 校验器、`PageView`（含动作 `set.value`） |
| `E_MOCK_CYCLE` | `$mock` 展开链出现循环（A→B→A 或自引用，final-fix D2） | 校验器、`PageView`（含动作 `set.value`） |
| `E_ASSET_MISSING` | 资源不存在（含 `$mock` 数据内部嵌套的引用，final-fix D2） | 校验器、`PageView`（含动作 `set.value`） |
| `E_ASSET_PATH` | `$asset` 路径不合法：绝对路径或包含 `..` 段（路径穿越，任务 9 fix round 1 #1） | 校验器、`PageView`（含动作 `set.value`） |
| `E_VAR_UNKNOWN` | 引用了未声明的页面变量 | 校验器、`PageView`（含动作 `set.value`） |
| `E_VAR_TYPE` | 变量的运行时类型和初始值类型不符：`increment` 用在非数字上、`toggle` 用在非布尔值上、`set`/状态 `vars` 赋的字面量类型不对（final-fix D1，只检查字面量，引用要运行时才知道实际类型） | 校验器 |
| `E_EVENT_UNKNOWN` | 绑定了楼层契约没有声明的事件 | 校验器 |
| `E_EVENT_FIELD` | `set` 动作 `value` 里的 `$event` 引用，字段路径在触发这批动作的事件 payload 里找不到，或者这个事件本身不带载荷（阶段 3 任务 2 裁决 1） | 校验器 |
| `E_ACTION_TARGET` | 动作指向不存在的浮层或变量（`openOverlay`/`set`/`increment`/`toggle`） | 校验器、`PageView` |
| `E_STATE_OVERLAY` | 状态自己的 `overlay` 字段指向不存在的浮层——静态校验、初始 `state` prop、`setState` 动作三处都会检查（final-fix D5 补上后两处，此前运行时会静默不渲染任何东西） | 校验器、`PageView`（含初始 `state` prop 与 `setState` 动作） |
| `E_STATE_PATCH` | 状态的 `patch` 指向不存在的楼层 id | 校验器 |
| `E_STATE_UNKNOWN` | `setState` 或 `PageView` 的 `state` prop 指向不存在的状态 | `PageView`（运行时新增，无对应静态场景） |
| `E_TOAST_ONLY` | 事件绑定的动作全部是 `toast`（或为空：`"on": { "x": [] }` 这种空数组同样报出——没有真实动作，与只弹 toast 一样），没有任何真实动作：只弹 toast 冒充没有发生的结果（P9）。骨架、楼层、浮层骨架、浮层楼层的 `on` 都查；判定是 `src/bindings.ts` 的 `toastOnlyBindings`，`test/no-toast-only.test.ts` 用同一个函数扫仓库页面（接手整修 B） | 校验器（`check:pages`、AI 生成器的回传、导出都经过它） |
| `W_EVENT_REF` | `$event` 出现在动作之外（警告）；`set.value` 内部是唯一合法的位置，不会触发这条警告（final-fix D1） | 校验器 |
| `W_DESIGN_AMOUNT` | 同一个楼层里有算术关系的金额字段加不平（警告，优化清单 3.3）：购物车金额明细要「商品合计 = 商品现价 − 优惠共减」「优惠共减 = 活动立减 + 优惠券立减」；提单价格明细没有余额行时「各明细行相加 = 小计」。用的是通过契约校验后的 props（含默认值），所以省略金额字段、落到示例默认值上也会报。**只有 `designChecks: true` 才查** | 校验器 |
| `W_DESIGN_DUPLICATE` | 同一块面板（页面本身或某个浮层）里，页头、页脚、操作栏这类楼层（名字以 `Header`、`Footer`、`SettleBar`、`PayBar`、`ActionBar`、`TabBar`、`InputBar` 结尾）放了不止一个（警告，优化清单 3.3）。**只有 `designChecks: true` 才查** | 校验器 |
| 契约自定义 `checks[].id` | 契约声明的页面级规则未通过；`code` 就是这条 check 自己的 `id`，`level`/`message` 取自声明（最小 runner，final-fix D1） | 校验器 |

`E_ACTION_TARGET` 与 `E_STATE_OVERLAY` 的区分：前者专指*动作*（`{action:'openOverlay',…}` 等）
指向的目标；状态自己的 `overlay` 字段不是动作，用独立编号（fix round 1 #1）。

`check-pages.ts` 另有两个不在这张表里、脚本自己在调用 `validatePage` 之前做的预检查（见下一节）：
`E_JSON`（页面配置不是合法 JSON）与 `E_PAGE_ID`（final-fix D6：页面配置的 `id` 字段与它所在的
`content/pages/<目录名>/` 不一致）。

## `scripts/`：`check-pages`、`manifest`

两个纯 tsx/node 脚本（`pnpm check:pages`、`pnpm manifest`），不导入任何包的主入口（裁决 1）：
`check-pages.ts` 导入本包的 `core`/`node` 入口与 `@ddmc-ds/blocks/contracts`；`manifest.ts` 只导入
`@ddmc-ds/{ui,biz,blocks}/contracts`，页面配置直接按 JSON 读取。`manifest.ts` 的"每页用到的
组件"扫描（JSX 标签定点展开）抽在 `scripts/component-scan.ts`（`@ddmc-ds/page/component-scan`），
`apps/export` 的导出期图标子集插件复用同一份，不各写一份（fix round 1 #2）。都支持
`--root <content 目录>`
覆盖内容根（默认仓库根目录下的 `content/`），`manifest` 另支持 `--out <输出目录>`（默认
`dist-manifest/`）。两者都不会把原始 JS 异常堆栈打到终端（任务 9 fix round 1 #3）：

`manifest.ts`「用到的设计变量」（final-fix D3 修订，`component-scan.ts` 的
`isImplementationSourceFile`/`readImplementationSourceText` 与 `apps/export` 的图标子集扫描共用
同一个过滤器）：只读组件/楼层/骨架目录下的**实现代码**（排除 `*.demos.tsx`/`*.stories.tsx`/
`*.test.ts(x)`/`*.contract.ts`——这四类都不是渲染时会执行到的代码，混进来会把示例专属的背景装饰
误算成组件自己用到的变量），按类名精确匹配 `utilities`（颜色/排版/圆角单值等）、按 `vars.a.b['c-d']`
访问链匹配 `path`（组件值）之外，新增第三条路径：数值阶梯类变量（`space.*`/`size.*`/`radius.*`/
`shadow.*`/`blur.*`/`font.family.*`）没有固定类名，靠 Track A 的 `themeKey` 反查——候选类名先去掉
变体前缀（`hover:`等 `xxx:` 段、`!`、负值的前导 `-`），按最长匹配一张类名前缀→`themeKey.namespace`
表（数据来自 `packages/tokens/README.md`），命中后剩余部分当 `themeKey.key` 去查
（`p-9`→spacing/9、`rounded-t-12`→radius/12、`w-icon-24`→spacing/icon-24）。`space.<n>`/`size.<n>`
是同一个 `dimension.<n>` 的别名、`themeKey` 完全相同，两者都命中时按 path 字母序取第一个
（"size" < "space"，两者取值/cssVar 完全一样，只是清单里显示哪个名字的问题）。2026-10-09（舍弃文档站「设计变量 · 组件值」页，
组件值从此只在组件页的「设计变量」一节与使用规则里出现）补了三处漏看：`vars.*` 访问链改为按 `pathToAccessor` 算出的访问路径匹配
（原来把驼峰还原成连字符再按 `path` 查，`vars.qualityTraceability.cardBgGradient1`、`vars.shadow.level1` 这类带数字段的访问对不上）；
实现代码里值恰好等于某条变量 `path` 的字符串字面量（用 TypeScript 解析，注释不算）算用到——`Tag` 的 `tone`/`gradient` 收的就是
设计变量路径；组件目录里 `.css` 文件的 `var(--…)` 引用按 `cssVar` 匹配（antd-mobile 包装层 Toast、Swiper、Sheet）。`components.json`/
`blocks.json` 条目新增 `states`（契约声明的状态列表）；`pages.json` 每个页面新增 `tokens`
（页面用到的每个骨架/楼层/ui/biz 组件各自「用到的设计变量」的并集）。

- `check-pages.ts`：某个 `page.json` 不是合法 JSON 时，打印一行 `<页面 id>  E_JSON  <文件路径>
  页面配置不是合法的 JSON：<原因>` 并继续检查其余页面（这个 `E_JSON` 是脚本自己在调用
  `validatePage` 之前的预检查，不在上面的 `Issue.code` 表里）；其余任何意外错误也会被顶层捕获，
  打成一行中文 `出错：...`，而不是让脚本崩溃。两种情况都返回退出码 1。另一个预检查
  `E_PAGE_ID`（final-fix D6）：`page.json` 里的 `id` 字段必须与它所在的目录名（`content/pages/<目录名>/`）
  一致，不一致时打印 `<目录名>  E_PAGE_ID  <文件路径>  页面配置里的 id「<声明的 id>」与所在目录名
  「<目录名>」不一致，请改成一致（建议以目录名为准）`，跳过对这个页面剩余的 `validatePage` 检查
  （id 本身就对不上时，跑出来的其它诊断没有意义），退出码 1。
- `manifest.ts`：`packages/tokens/dist/tokens.json` 不存在（忘记先 `pnpm tokens:build`，或
  `--tokens` 指向了错误路径）时，打印 `出错：找不到设计变量清单：<路径>，请先运行 pnpm
  tokens:build`，退出码 1。

`manifest.ts` 的 `components.json`/`blocks.json` 条目带 `rules`：`<source>/rules.md` 全文，没有这个文件时为
`null`（接手 T6，供页面生成上下文读取使用规则）。

## AI 生成（DeepSeek）

`pnpm page:generate "<需求描述>"`（`scripts/generate-page.ts` → `src/ai/generator.ts`）。按设计负责人决定 D-1，大模型只接
DeepSeek（OpenAI 兼容协议，`POST <DEEPSEEK_BASE_URL>/chat/completions`）；环境里有其它厂商的密钥也不会启用。

| 变量 | 是否必需 | 说明 |
|------|----------|------|
| `DEEPSEEK_API_KEY` | 必需 | 没有时不调用大模型，走离线关键词兜底，输出里标明「未使用大模型」 |
| `DEEPSEEK_MODEL` | 有密钥时必需 | 模型名由设计负责人给，代码里不写默认值；有密钥、缺模型名时输出 `[配置错误] …` 并退出 1 |
| `DEEPSEEK_BASE_URL` | 可选 | 默认 `https://api.deepseek.com/v1`（厂商官方端点） |

- 放在哪：进程环境变量，或仓库根目录 `.env.local`（已被 git 忽略）；两处都有时进程环境优先。读取由
  `src/ai/env.ts` 的 `loadLlmEnv` 完成，只挑这三个键，`.env.local` 里的其它键（如 `FIGMA_TOKEN`）不读出。
- 安全：不提交、不打印（不要 `echo`、`env`、`cat .env.local`）；报错信息里的密钥会被替换成 `***`，日志里的模型标识只有
  `deepseek:<模型名>`。
- 上下文：系统提示词读 `dist-manifest/blocks.json`（楼层参数定义与 rules.md 的「什么时候用」「常见误用」摘要）与
  `components.json`（ui/biz 组件清单，只用来理解楼层）；没生成清单时生成结果会提示「先运行 pnpm manifest」。
  系统提示词上限 `SYSTEM_PROMPT_MAX_CHARS`（`src/ai/prompt.ts`），超出时按该常量注释里的顺序压缩。
- 可用图片：系统提示词末尾的「可用图片」一节由 `src/ai/assets.ts` 的 `loadAssetCatalog` 在构建上下文时从
  `<内容目录>/assets/PROVENANCE.json` 读出（按目录分组，每件一行「路径｜内容」，没有 subject 的写「装饰图」），模型只能从里面选；
  校验报 `E_ASSET_MISSING` 时，回传给模型的那一条附上同目录（或按关键词最接近的）最多 10 个可用路径（`findAssetCandidates`）。
- 事件绑定（P9，接手整修 B）：系统提示词写明 `EVENT_BINDING_RULE`（`src/ai/prompt.ts`）——每条绑定至少一个真实动作（navigate、openOverlay、
  set/increment/toggle、setState），toast 只作附带提示，没有去向的事件不绑定；「可跳转的页面」一节列出内容目录 `pages/` 下真实存在的页面 id
  （`loadPageCatalog`）。只弹 toast 的绑定由 `validatePage` 报 `E_TOAST_ONLY`，和其它校验错误一样逐条回传给模型；修复轮里这一种错误允许只删掉
  那一个事件（确实没有去向时）。
- 离线兜底只按 `OFFLINE_KEYWORDS`（`src/ai/generator.ts`）里的关键词拼页面，不是大模型生成；不绑定任何事件（不知道去向，P9）。

## 页面生成评测（`pnpm eval:pages`）

改了使用规则、SDK 目录或楼层契约之后，生成页面的质量是变好还是变差，靠这组评测来量。`eval/cases.json` 里有 24 条典型需求
（21 条复刻现有页面、3 条是仓库里没有的新页面），每条写明骨架、必须出现的楼层、不该出现的楼层、顶层楼层数范围；
`scripts/eval-pages.ts` 对页面逐项打分：校验通过、骨架符合、每个必须楼层各一项、没有禁用楼层、楼层数在范围内。

- `pnpm eval:pages`：**自检**，离线、不花钱。复刻类用例用仓库里对应的页面打分，21 条应当全部通过；改了 `cases.json` 先跑这个，确认用例本身成立。
- `pnpm eval:pages --generate`：让生成管道（同 `pnpm page:generate`）按每条需求真的生成一遍再打分，需要 DeepSeek 配置。没有配置时走离线关键词兜底，
  每条都会标出「离线关键词兜底」，分数不能当大模型的水平。可加 `--case <id>`（可重复）、`--limit <n>`、`--json <文件>`（改动前后各存一份来比较）、
  `--min-pass <0~1>`（通过率低于该值时以非 0 退出）。
- 用例怎么写：`mustUse` 只写「定义这个页面」的楼层，不写可选的点缀；`mustNotUse` 写最容易混用的邻居楼层（如收银页里的购物车结算栏）。
  新增页面时顺手补一条用例，把页面 id 填进 `reference`。
- 评测目前只量结构（能不能渲染、选对了骨架和楼层），不量视觉和文案；页面级设计规则见下一节「页面级设计检查」。

## 页面级设计检查

校验器原来只查「能不能渲染」。`validatePage(config, registry, content, tokenManifest, { designChecks: true })` 多查两类「设计上说不说得通」的问题，结果都是警告（`W_DESIGN_*`），不挡渲染，规则与取舍写在 `src/design-checks.ts` 开头：

- `W_DESIGN_AMOUNT`：金额合计对不上（购物车金额明细、提单价格明细）。
- `W_DESIGN_DUPLICATE`：同一块面板里重复放页头、页脚、操作栏。

**默认关。** 现有的 21 个页面配置用的是设计稿示例数据，示例金额本身对不上（购物车的金额明细浮层「优惠共减 6」≠「活动立减 1 + 优惠券立减 3」），对它们开检查只会报警。所以只对 AI 生成的页面开：`src/ai/generator.ts` 的三处调用都传了 `designChecks: true`，结果出现在返回的 `issues` 里，**不会触发生成器的修复回合**（回传给模型的只有错误）。`pnpm check:pages`、导出、评测不传，行为不变。

`test/design-checks.test.ts` 钉住两件事：规则本身（含「认不出的金额不猜」）；开了检查之后，现有 21 个页面只在购物车的金额明细浮层出现这一条已知的警告、没有任何重复。示例数据改成自洽之后，把那一条从测试里去掉。

**没做的规则：**
- 「各类页面必须有的楼层」：要先定页面类型（首页、列表页、详情页……）和每类的必备楼层，是设计负责人和页面负责人的决定。
- 「任何楼层都不许重复」：不成立，购物车有 14 个商品分组，商品详情的优惠券浮层有 2 个优惠券列表。

## Schema 生成

`schema/page.schema.json` 由 `pnpm gen:schema`（`scripts/gen-schema.ts`）从 `pageConfigSchema` 用
`z.toJSONSchema` 生成并提交，页面 JSON 的 `$schema` 字段指向它。改了 `src/schema.ts` 之后必须重新
运行这个脚本——`test/schema.test.ts` 有一个新鲜度用例会比对已提交文件与重新生成的输出。

## 测试

- node：`test/schema.test.ts`（含楼层 id 必须是 camelCase，final-fix D6）、`test/refs.test.ts`
  （含 `$mock` 数据内部嵌套引用递归解析、`E_MOCK_CYCLE`，final-fix D2）、`test/state.test.ts`、
  `test/validate.test.ts`（含 `W_PROP_UNKNOWN`、状态 patch/vars 类型检查、`E_VAR_TYPE`、`set.value`
  里 `$event` 不再误报、契约 `checks` 最小 runner、`$mock` 数据内部的递归扫描与
  `E_MOCK_CYCLE`——final-fix D1、D2）、`test/actions.test.ts`（用 `vi.mock('@ddmc-ds/ui', …)` 隔离
  `showToast`，含动作失败不抛异常、按 `error` 上报的用例，以及 `setState` 目标状态浮层不存在的
  `E_STATE_OVERLAY`，final-fix D5）、`test/manifest.test.ts`（Button/NavBar/SheetTemplate 的设计变量
  列表按显式清单/包含关系断言准确性，`states`/每页 `tokens` 并集，final-fix D3）、
  `test/check-pages.test.ts`（含页面 id 与目录名不一致的 `E_PAGE_ID`，final-fix D6）、
  `test/node-safe-core.test.ts`（用 `pnpm exec tsx` 在纯 node 环境验证 `@ddmc-ds/page/core` 与
  `@ddmc-ds/page/node`，做法与 `packages/blocks/test/node-safe-contracts.test.ts` 一致）、
  `test/no-node-imports.test.ts`（静态遍历 `src/index.ts`/`src/core.ts` 可达的相对导入模块图，
  断言没有任何 `node:` 说明符，fix round 1 #1）、`test/registry-assignability.test.ts`（纯编译期
  断言：`@ddmc-ds/blocks` 的 `blocks`/`templates` 不需要转换即可赋值给 `Registry`）。这几个跑真实
  脚本子进程/建临时目录的测试文件（`content`/`manifest`/`check-pages`/`node-safe-core`）都有
  `afterEach`/`finally` 配对清理每个 `mkdtempSync` 创建的目录（final-fix D7；此前不成对，长期跑测试
  会在系统临时目录下累积成百上千个空目录）。
- 浏览器：`test/browser/page-view.test.tsx`，用现场定义的夹具楼层/骨架（`defineBlock`/
  `defineTemplate`，不依赖 `@ddmc-ds/blocks` 的真实楼层）验证点击触发动作、`$var` 响应式更新、
  `openOverlay`/`closeOverlay`、`setState` 应用 patch 并自动打开浮层、`toast`/`navigate` 在设备容器
  内出现文字，以及动作失败时 `onIssue` 收到精确路径且页面照常可用；`BlockContext.handler`
  未绑定事件的控件不渲染 `<button>`（final-fix D4）；状态声明的浮层运行时不存在时上报
  `E_STATE_OVERLAY`（初始 `state` prop 与 `setState` 动作两处，final-fix D5）；事件名含
  `~`/`/` 时上报路径正确转义；把 `onIssue` 接到消费方自己的 `useState` 上，验证渲染期间发现的
  持续性问题（未知楼层类型）不会随重渲染次数增长、只按 `code+path` 上报一次（final-fix D5，
  回归此前"消费方存 issue 到 state 会死循环"的问题）。


`navigate` 可带 `back: true`，宿主通过 `onNavigate(to, { back: true })` 返回来源页，`to` 是无来源记录时的兜底目标；普通跳转仍仅调用 `onNavigate(to)`。文档站预览保存页面来源，返回不恢复演示状态，避免重新弹出已关闭的首页券弹窗。
