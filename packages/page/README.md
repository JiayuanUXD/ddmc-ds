# @ddmc-ds/page

DDMC 设计系统的页面引擎：页面配置格式（`content/pages/<id>/page.json`）的 zod 定义与 JSON Schema、
四种引用（`$mock`/`$asset`/`$var`/`$event`）的解析、8 种动作、状态应用、中文校验器与渲染器
（`PageView`）。三个入口：

- `@ddmc-ds/page`（`src/index.ts`）：主入口，导出 `PageView` 与 `core` 的全部内容。渲染要用到
  `@ddmc-ds/ui` 的 `DeviceProvider`/`showToast`，间接引入 antd-mobile，浏览器/Vite 环境用这个入口。
  跟 `core` 一样，不含任何 `node:*` 导入（`test/no-node-imports.test.ts` 钉住这件事）。
- `@ddmc-ds/page/core`（`src/core.ts`）：浏览器 + node 都安全的纯逻辑入口，不依赖
  `@ddmc-ds/ui`/`@ddmc-ds/blocks` 主入口、antd-mobile、任何 CSS，也不含任何 `node:*` 导入，导出
  `pageConfigSchema`、`resolveRefs`、`applyState`、`validatePage`，以及
  `Registry`/`ContractRegistry`/`ContentSource`/`Issue` 等类型。纯 node/tsx 脚本
  （`pnpm check:pages`/`pnpm manifest`，`packages/page/scripts/`）与会打进浏览器 bundle 的场景
  （`apps/export`、Task 11 文档站）都用这个入口，不用主入口，原理见 `packages/blocks/README.md`。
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
  `file.list.0`）；`$asset` 先过 `isSafeAssetPath`（拒绝绝对路径与任意 `..` 段，防止路径穿越读到
  `content/assets` 之外的文件，任务 9 fix round 1 #1）再经 `content.assetUrl`；`$var` 取当前页面变量；
  `$event` 只在提供了事件载荷（动作执行时）才解析，否则原样保留。解析失败抛 `RefResolutionError`
  （带 `E_MOCK_MISSING`/`E_ASSET_MISSING`/`E_ASSET_PATH`/`E_VAR_UNKNOWN` 中的一个错误编号，校验器与
  `PageView` 都复用它）。
- `content-node.ts`（经 `node.ts` 导出为 `@ddmc-ds/page/node`）：`loadContent(root)`，只用
  `node:fs`/`node:path`。读 `<root>/mocks/*.json` 拼成
  `ContentSource.mocks`；`assetUrl(path)` 用 `isSafeAssetPath` 挡掉不安全的 `path`，再 `resolve` 后
  确认结果落在 `<root>/assets` 内部（比较时带尾部分隔符，防止 `assets-evil` 这类同前缀兄弟目录被
  字符串前缀误判），最后才检查文件是否真实存在。
- `state.ts`：`applyState(config, stateName?)` 计算某个状态的 `{ vars, patch, overlay? }`——vars 是
  「初始值 + 状态自己的 vars」，patch/overlay 整体替换（不与当前运行时状态合并，一个状态描述的是一份
  完整快照）。`applyPatch` 按楼层 id 把 patch 浅合并进原始 props。
- `validate.ts`：中文校验器 `validatePage(config, registry, content): Issue[]`。做法参考只读的
  `~/App/ddds/src/page-engine/validate.ts`（先过 zod 结构校验，再逐个骨架/插槽/楼层/动作/状态检查
  目标是否存在，最后解析引用校验 props），但标识符、错误编号、数据形状都按共享接口 D 重写。错误编号
  见下方"错误编号"一节。
- `registry.ts`：`ContractRegistry`（校验器用，只含契约）与 `Registry`（`PageView` 用，含 render）
  两种注册表形状。把 `@ddmc-ds/blocks` 导出的一堆具体 props 形状互不相同的楼层/骨架直接赋值给
  `Registry` 不需要任何转换——`Block`/`Template` 的 `render` 用方法简写语法声明
  （`packages/blocks/src/define.ts`），TypeScript 按双变检查，不会像属性箭头函数类型那样按参数逆变
  拒绝异构集合（fix round 1 #3；`test/registry-assignability.test.ts` 有编译期回归测试）。
- `actions.ts`：动作执行器 `runActions`。`toast`/`navigate` 调用 `@ddmc-ds/ui` 的 `showToast`，
  所以不属于节点安全核心（`core.ts` 不导出它）。纯粹按顺序折叠：`setState` 在折叠中途执行时立刻用
  `applyState` 整体替换 vars/patch/overlay，之后的动作接着在新快照上继续生效。**从不抛异常**：
  `set` 的引用解析失败、`setState`/`openOverlay` 指向未声明的状态/浮层，都会被捕获成
  `ActionRunResult.error`（带下标，供调用方拼出精确路径），序列在出错处停下，出错之前的效果保留
  （fix round 1 #2）。
- `PageView.tsx`：渲染器。`DeviceProvider` 包裹，按骨架插槽渲染楼层，管理变量/当前状态/打开的浮层
  （单个"当前打开的浮层"，不是栈）。外部 `config`/`state` 变化时整体重挂载（重置全部运行时状态）；
  内部 `setState` 动作走组件自己的 `useState`，不重挂载。未知楼层/骨架/状态、props 解析或校验失败、
  动作序列执行失败，都通过 `onIssue` 上报精确的 JSON Pointer 路径，不会让整棵树崩溃。

## 错误编号

`validatePage` 返回的 `Issue.code`，以及 `PageView` 的 `onIssue` 复用同一套编号（运行时场景没有
静态编号可用时，用同样的构词法新增，见下表备注）：

| 编号 | 含义 | 来源 |
|---|---|---|
| `E_SCHEMA` | 结构错误 | 校验器 |
| `E_DUP_ID` | 楼层 id 重复（含所有浮层） | 校验器 |
| `E_TEMPLATE_UNKNOWN` | 未知骨架 | 校验器、`PageView` |
| `E_SLOT_UNKNOWN` | 骨架没有这个插槽 | 校验器 |
| `E_BLOCK_UNKNOWN` | 未知楼层 | 校验器、`PageView` |
| `E_BLOCK_SLOT` | 楼层不能放进这个插槽 | 校验器、`PageView` |
| `E_PROPS` | 解析引用后，props 不符合契约（楼层与骨架共用） | 校验器、`PageView` |
| `E_MOCK_MISSING` | 模拟数据不存在 | 校验器、`PageView`（含动作 `set.value`） |
| `E_ASSET_MISSING` | 资源不存在 | 校验器、`PageView`（含动作 `set.value`） |
| `E_ASSET_PATH` | `$asset` 路径不合法：绝对路径或包含 `..` 段（路径穿越，任务 9 fix round 1 #1） | 校验器、`PageView`（含动作 `set.value`） |
| `E_VAR_UNKNOWN` | 引用了未声明的页面变量 | 校验器、`PageView`（含动作 `set.value`） |
| `E_EVENT_UNKNOWN` | 绑定了楼层契约没有声明的事件 | 校验器 |
| `E_ACTION_TARGET` | 动作指向不存在的浮层或变量（`openOverlay`/`set`/`increment`/`toggle`） | 校验器、`PageView` |
| `E_STATE_OVERLAY` | 状态自己的 `overlay` 字段指向不存在的浮层 | 校验器 |
| `E_STATE_PATCH` | 状态的 `patch` 指向不存在的楼层 id | 校验器 |
| `E_STATE_UNKNOWN` | `setState` 或 `PageView` 的 `state` prop 指向不存在的状态 | `PageView`（运行时新增，无对应静态场景） |
| `W_EVENT_REF` | `$event` 出现在动作之外（警告） | 校验器 |

`E_ACTION_TARGET` 与 `E_STATE_OVERLAY` 的区分：前者专指*动作*（`{action:'openOverlay',…}` 等）
指向的目标；状态自己的 `overlay` 字段不是动作，用独立编号（fix round 1 #1）。

## `scripts/`：`check-pages`、`manifest`

两个纯 tsx/node 脚本（`pnpm check:pages`、`pnpm manifest`），只导入本包的 `core`/`node` 入口与
`@ddmc-ds/{blocks,ui,biz}/contracts`，不导入任何包的主入口（裁决 1）。`manifest.ts` 的"每页用到的
组件"扫描（JSX 标签定点展开）抽在 `scripts/component-scan.ts`（`@ddmc-ds/page/component-scan`），
`apps/export` 的导出期图标子集插件复用同一份，不各写一份（fix round 1 #2）。都支持
`--root <content 目录>`
覆盖内容根（默认仓库根目录下的 `content/`），`manifest` 另支持 `--out <输出目录>`（默认
`dist-manifest/`）。两者都不会把原始 JS 异常堆栈打到终端（任务 9 fix round 1 #3）：

- `check-pages.ts`：某个 `page.json` 不是合法 JSON 时，打印一行 `<页面 id>  E_JSON  <文件路径>
  页面配置不是合法的 JSON：<原因>` 并继续检查其余页面（这个 `E_JSON` 是脚本自己在调用
  `validatePage` 之前的预检查，不在上面的 `Issue.code` 表里）；其余任何意外错误也会被顶层捕获，
  打成一行中文 `出错：...`，而不是让脚本崩溃。两种情况都返回退出码 1。
- `manifest.ts`：`packages/tokens/dist/tokens.json` 不存在（忘记先 `pnpm tokens:build`，或
  `--tokens` 指向了错误路径）时，打印 `出错：找不到设计变量清单：<路径>，请先运行 pnpm
  tokens:build`，退出码 1。

## Schema 生成

`schema/page.schema.json` 由 `pnpm gen:schema`（`scripts/gen-schema.ts`）从 `pageConfigSchema` 用
`z.toJSONSchema` 生成并提交，页面 JSON 的 `$schema` 字段指向它。改了 `src/schema.ts` 之后必须重新
运行这个脚本——`test/schema.test.ts` 有一个新鲜度用例会比对已提交文件与重新生成的输出。

## 测试

- node：`test/schema.test.ts`、`test/refs.test.ts`、`test/state.test.ts`、`test/validate.test.ts`、
  `test/actions.test.ts`（用 `vi.mock('@ddmc-ds/ui', …)` 隔离 `showToast`，含动作失败不抛异常、按
  `error` 上报的用例）、`test/node-safe-core.test.ts`（用 `pnpm exec tsx` 在纯 node 环境验证
  `@ddmc-ds/page/core` 与 `@ddmc-ds/page/node`，做法与
  `packages/blocks/test/node-safe-contracts.test.ts` 一致）、`test/no-node-imports.test.ts`
  （静态遍历 `src/index.ts`/`src/core.ts` 可达的相对导入模块图，断言没有任何 `node:` 说明符，
  fix round 1 #1）、`test/registry-assignability.test.ts`（纯编译期断言：`@ddmc-ds/blocks` 的
  `blocks`/`templates` 不需要转换即可赋值给 `Registry`）。
- 浏览器：`test/browser/page-view.test.tsx`，用现场定义的夹具楼层/骨架（`defineBlock`/
  `defineTemplate`，不依赖 `@ddmc-ds/blocks` 的真实楼层）验证点击触发动作、`$var` 响应式更新、
  `openOverlay`/`closeOverlay`、`setState` 应用 patch 并自动打开浮层、`toast`/`navigate` 在设备容器
  内出现文字，以及动作失败时 `onIssue` 收到精确路径且页面照常可用。
