# Task 3 报告：未知工具类检查、清单按 `source` 扫描

## 一、实现内容

### 1. TL_UNKNOWN（token-lint 新增规则）

- **判断机制**（裁决 1）：`tools/token-lint/src/known-classes.ts` 新文件，`loadKnownClasses(root, cfg)`：
  - 用 `@tailwindcss/node` 的 `__unstable__loadDesignSystem(css, { base })`，以 `packages/ui/src/styles.css`（主题入口，`@import 'tailwindcss'` + `@ddmc-ds/tokens/theme.css`/`tokens.css`）为源编译出真实的 Tailwind `DesignSystem`；`designSystem.candidatesToCss([token])[0] !== null` 判断某个完整候选是否会生成样式——覆盖核心 Tailwind 工具类，也覆盖本仓库自己在 `packages/tokens` 用 `@theme`/`@utility` 注册的主题工具类（`text-primary`、`rounded-card`、`bg-brand-subtle` 等）。
  - 只在整个 `lint()` 调用开始时加载一次（`lint.ts`），逐文件复用同一份 `KnownClasses`。
  - `packages/ui/src/styles.css` 在 `root` 下不存在时返回 `null`，与 `loadPrimitives`/`loadAppTier` 对"清单缺失"的处理方式一致；`scanTs` 对应地把 `knownClasses` 设计成可选参数，`null` 时完全跳过 TL_UNKNOWN。
  - `@tailwindcss/node` 加为 `tools/token-lint` 的 devDependency，版本 `^4.3.3`，与仓库其它包的 `tailwindcss`/`@tailwindcss/vite` 版本一致（仓库里已有 `@tailwindcss/node@4.3.3` 作为 `@tailwindcss/vite` 的间接依赖，加为直接依赖只是显式声明）。

- **"已知但不是 Tailwind 生成"的类**（裁决 2）：
  - 第一条——项目自己 CSS 里定义的类选择器算已知：`known-classes.ts` 的 `collectProjectClasses` 用 `tinyglobby` 扫 `packages/*/src/**/*.css`、`apps/*/src/**/*.css`，`classSelectorsIn` 先把 `/* ... */` 注释整体抹掉（否则像 `toast.css` 顶部注释里的 "Toast.tsx"、`sheet.css` 引用的字体文件名 "DdmcSans-Medium.otf" 这类文本会被误当成类名——`.` 后面恰好也跟着字母），再只看每条规则紧挨 `{` 前面的那一段文本（选择器列表；`@media`/`@font-face` 这类 at-rule 前导按 `^\s*@` 跳过），从里面提取 `.xxx` 形式的类名。
  - 第二条——第三方前缀：`config.ts` 新增 `knownClassPrefixes: { prefix, reason }[]` 字段。**实际检查结果：仓库里没有需要登记的第三方前缀**——专门 grep 过 antd-mobile 的 `adm-`（裁决给的例子）是否在 TS/TSX 的 className 相关字符串里以字面量形式出现，结果只出现在 CSS 选择器（`sheet.css`/`toast.css`，已经被第一条覆盖）和中文注释里，从未作为字符串字面量写进组件源码。所以 `exemptions.json` 的 `knownClassPrefixes` 目前是空数组 `[]`，字段本身连同"为什么是空的"写进了 `config.ts` 的注释。

- **覆盖的容器形状**（裁决 3 + 任务简报"数组拼接/clsx"）：`scan-ts.ts` 新增一套独立于现有 `visit` 的递归查找：
  - **根**（`collectClassNameRoots`）：JSX 属性名以 `className`/`ClassName` 结尾（含 `bodyClassName` 这类透传 prop）；变量声明名、对象属性键以 `Class`/`ClassName` 结尾（不区分大小写，覆盖 `wrapClassName`、`SIZE_CLASS`、`SizeSpec.textClass` 这几种真实写法）；函数声明名以 `ClassName` 结尾且有函数体（覆盖 react-router `NavLink` 的 `className` 可以是函数的写法，如 `function linkClassName({isActive}) {...}`）。
  - **展开**（`walkClassExpr`）：字符串/模板字面量、三元两分支、`&&`/`||`/`??` 只展开右侧、数组字面量逐元素、对象字面量当查表逐属性值展开、`.filter()/.join()` 链解开到底层数组、`clsx()/classNames()/cn()` 逐参数展开、括号/`as`/`satisfies`/`!` 直接透传。不认识的形状（标识符、属性/下标访问、其它函数调用）到此为止，不做跨语句数据流追踪。
  - **模板字面量的插值边界**（裁决 3）：`checks.ts` 新增 `boundedTokens(text, leftIsEdge, rightIsEdge)`，紧贴 `${}` 一侧又没有空白隔开的 token 是残片，丢弃（如 `` `text-${size}` `` 的 `text-`）；两侧都紧贴插值的单 token（如 `` `${a}mid${b}` `` 的 `mid`）整体丢弃。
  - **变体/!important/透明度修饰符**：整段候选原样传给 `isKnown`（进而传给 Tailwind 的 `candidatesToCss`），不自己剥离——`known-classes.test.ts` 验证过 `hover:flex`/`flex!`/`!flex` 都能被 Tailwind 正确识别。
  - **复用现有 tokenizer**（简报要求）：`checks.ts` 抽出 `splitClassTokens`，`findArbitrary`/`findBare`/`extractUtilityTokens` 改用它，`boundedTokens` 基于它实现——TL_UNKNOWN 没有另写一套分词。
  - **去重**：同一个字符位置可能被两条不同路径展开到（比如一个类名根的初始化对象里，某个属性键自己也命中 `looksLikeClassName`），`scanTs` 按绝对源码位置去重，只报一次。

- **消息格式**（裁决 5）：`TL_UNKNOWN: '未知的工具类，Tailwind 不会为它生成样式，请检查类名是否写错'`，走既有的 `reportAt` 管线，格式与其它 `TL_` 规则一致（文件:行:列 规则 消息（类名））。**没有实现"建议相近类名"**——裁决 5 明确写"optional"，时间有限先不做，见下方"关注点"。

- **`lint.ts`/`cli.ts` 改为 async**：`loadKnownClasses` 是异步的（要 `await` Tailwind 编译），`lint()`、`main()` 都改成 `async function`；`scanTs`/`scanCss` 本身保持同步——只接收一个已经加载好的 `KnownClasses | null`，不用为了一条新规则把整个同步的 AST 扫描链路都改成异步。

- **范围**：只覆盖 TS/TSX（`scan-ts.ts`），没有扩到 CSS 的 `@apply`（`scan-css.ts` 未改动）——任务简报第 1 条明确列的是"className 字面量、clsx/数组拼接里的字符串字面量"，这些都是 TS/TSX 侧的写法；`@apply` 已经有 TL_ARBITRARY/TL_BARE 覆盖任意值/裸值这两类错误。

### 2. 组件目录索引合并（阶段 1/2 遗留）

- `packages/page/scripts/component-scan.ts`：删除 `listComponentDirs`（遍历文件系统找含 `*.contract.ts` 的目录）与 `buildContractDirIndex`（读文件内容用正则找 `name: 'Xxx'`），新增 `buildComponentDirIndex(contracts: {name, source}[], repoRoot)`——直接对每个契约做 `index.set(c.name, join(repoRoot, c.source))`，纯数据推导，不碰文件系统。
- `packages/page/scripts/manifest.ts`：`dirIndex` 改用 `buildComponentDirIndex([...uiContracts, ...bizContracts, ...Object.values(blockContracts), ...Object.values(templateContracts)], REPO_ROOT)`；删掉不再需要的 `UI_SRC`/`BIZ_SRC`/`BLOCKS_SRC` 常量。
- `apps/export/scripts/icon-subset.ts`：同样改用 `buildComponentDirIndex`；新增导入 `@ddmc-ds/ui/contracts`、`@ddmc-ds/biz/contracts`、`@ddmc-ds/blocks/contracts`（node 安全入口，不拖入 antd-mobile）。`apps/export/package.json` 补上 `@ddmc-ds/biz` 依赖（之前没有——旧实现靠扫文件系统绕过了包边界，新实现要真的 `import` 契约就必须声明依赖；`apps/export` 不在依赖方向表里，加这个依赖不违反 `tokens ← ui ← biz ← blocks ← page ← apps`）。
- **回归修复**：`readDirSourceText`（`component-scan.ts`）原来没有对 `readdirSync` 做 try/catch（`readImplementationSourceText` 有）。旧的 `buildContractDirIndex` 是靠文件系统扫描出来的，一个目录不存在就根本不会进索引，`jsxTagsIn` 的 `if (!dir) return found` 天然接住了"目录不存在"的情况，从没真的调用到 `readDirSourceText` 传一个不存在的目录。新的索引直接从契约推导，永远有值，`apps/export` 两个用临时目录搭最小夹具（不含全部真实组件目录）的测试（`tree-shaking.test.ts`、`mock-chain.test.ts`）因此在 `pnpm -r run test` 里报 `ENOENT`。修复：给 `readDirSourceText` 补上与 `readImplementationSourceText` 一致的 try/catch，目录不存在时返回空文本而不是抛异常——这是"组件目录索引现在总有值"这个设计改动的直接、必要的配套修复，不是范围外的改动。
- `apps/docs/src/data/rules.ts`、`apps/export/test/tree-shaking.test.ts` 里提到 `buildContractDirIndex`/`listComponentDirs` 的注释同步改写，避免留下指向已删除函数的说明。
- **没有改动**：`apps/docs/src/data/rules.ts` 自己按契约名找 `rules.md` 的机制（`import.meta.glob`，浏览器/Vite 环境，拿到的是文件内容不是文件系统路径）——这是运行环境不同的另一套实现，任务简报明确点的"三处"是 `manifest.ts`、`icon-subset.ts`、`component-scan.ts`，不含这里。

## 二、TDD 证据

### checks.ts（TL_UNKNOWN 规则 ID/消息、`boundedTokens`）

RED（`pnpm exec vitest run test/checks.test.ts`，实现前）：
```
FAIL  test/checks.test.ts > boundedTokens：... > 右边界是插值...
TypeError: boundedTokens is not a function
...
Test Files  1 failed (1)
     Tests  7 failed | 15 passed (22)
```

GREEN（实现后）：
```
Test Files  1 passed (1)
     Tests  22 passed (22)
```

### scan-ts.ts（AST 找类名表达式的逻辑，假 `KnownClasses`）

RED（`pnpm exec vitest run test/scan-ts.test.ts`，实现前）：
```
FAIL test/scan-ts.test.ts > TL_UNKNOWN：未知工具类检查 > ...
（scanU 全部返回 []，或 v undefined 读 .text 报错）
Test Files  1 failed (1)
     Tests  12 failed | 20 passed (32)
```

GREEN（实现后）：
```
Test Files  1 passed (1)
     Tests  32 passed (32)
```

### known-classes.ts（真实仓库、真实 Tailwind 编译）

RED（`pnpm exec vitest run test/known-classes.test.ts`，文件不存在前）：
```
Error: Cannot find module '../src/known-classes.js' imported from .../test/known-classes.test.ts
Test Files  1 failed (1)
     Tests  no tests
```

GREEN（实现后，含一次修正——`bg-brand-subtle/50` 最初断言透明度修饰符对我们自己手写的 `@utility` 类也生效，实测为 `false`：本设计系统的语义色是手写 `@utility`，不是 `@theme` 的 `--color-*` 主题键，Tailwind 原生就不会为它生成透明度修饰变体，这是"不自己剥离修饰符、按 Tailwind 真实判断"这条裁决本身的正确行为，不是 bug，改成断言 `false` 并在测试里写清楚原因）：
```
Test Files  1 passed (1)
     Tests  10 passed (10)
```

### component-scan.ts（`buildComponentDirIndex` 与全部契约 `source` 一致）

未严格按 RED→GREEN（这部分是纯数据推导的机械重构，先写实现后立刻配测试验证；用运行现有的 `manifest.test.ts`/`icon-subset.test.ts` 集成测试作为行为保持不变的证据，另外新写了直接单测）：
```
pnpm exec vitest run test/component-scan.test.ts
Test Files  1 passed (1)
     Tests  4 passed (4)
```
断言内容：对仓库里全部真实契约（ui/biz/blocks/模板），`buildComponentDirIndex(...).get(c.name)` 恰好等于 `REPO_ROOT + c.source`；索引条目数等于契约数；具体验证 `Button`→`packages/ui/src/button`、`CouponList`→`packages/blocks/src/coupon-list`；空列表得到空索引。

## 三、全量验证结果

```
pnpm -r run typecheck   # 11/11 workspace 项目全部 Done，无报错
pnpm -r run test        # 11/11 workspace 项目全部通过，合计 1903 个测试：
                         #   tokens 96、governance 70、token-lint 123、ui 288、
                         #   figma 348、biz 86、blocks 136、structure 393、
                         #   page 236、export 48、docs 79
pnpm lint:tokens         # 检查了 204 个文件，没有发现写死的数值（含 TL_UNKNOWN，0 处）
pnpm check:pages         # 检查了 1 个页面，没有发现问题
pnpm manifest            # tokens.json 519、components.json 16、blocks.json 10、pages.json 1
pnpm export product-detail  # 构建成功，预算检查 696KB/2048KB（余量 1352KB）
pnpm docs:build          # 构建成功（有一条 chunk 体积超 500KB 的警告，构建前就存在，与本任务无关）
```

## 四、发现并修的问题

- **`packages/ui/src/sheet/Sheet.tsx:61` / `packages/ui/src/sheet/sheet.css`**：`bodyClassName="ddmc-sheet-body flex flex-col overflow-hidden rounded-t-card"` 里的 `ddmc-sheet-body` 是全仓库唯一一处 TL_UNKNOWN 命中。判断：**不是拼写错误**（命名规整，与同组件的 `ddmc-sheet-header`/`ddmc-sheet-close`/`ddmc-sheet-content` 是同一套命名习惯，这三个都各自有对应的 CSS 规则）；根因是 `sheet.css` 原来只用 antd-mobile 内部类 `.adm-popup-body` 选中这个节点（`.ddmc-sheet .adm-popup-body`），从没有一条规则显式用到我们自己声明的 `.ddmc-sheet-body`。
  - 修复：把 `.ddmc-sheet-body` 并列写进 `sheet.css` 的两条既有规则的选择器（`.ddmc-sheet .adm-popup-body, .ddmc-sheet .ddmc-sheet-body { ... }`，`max85` 高度那条同理），让样式不完全依赖 antd-mobile 的内部命名（那是它的实现细节，版本升级可能变），同时让这个类通过"项目自有 CSS 类"这条机制变成已知——这既是修复 lint 命中，也是组件本身更健壮的改动，两个目的一致，不是单纯为了消除报错而凑理由。
  - **截图基线**：没有变化，不需要重新生成。这条改动只是给同一个元素多加了一个选择器（该元素本来就同时带 `adm-popup-body` 和 `ddmc-sheet-body` 两个类），渲染结果完全不变；`packages/ui/test/browser/overlays.test.tsx`（含 Sheet 的截图对比测试）15/15 全部通过，验证过零视觉差异。

## 五、已知类的来源与前缀

| 机制 | 来源 | 说明 |
|---|---|---|
| Tailwind 编译 | `packages/ui/src/styles.css`（`@import 'tailwindcss'` + `@ddmc-ds/tokens/theme.css`/`tokens.css`） | 核心工具类 + 本仓库 `@theme`/`@utility` 注册的主题工具类 |
| 项目自有 CSS 类 | `packages/*/src/**/*.css`、`apps/*/src/**/*.css` 的类选择器 | 覆盖 `ddmc-sheet*`、`ddmc-toast`、`markdown-body` 等 |
| 第三方前缀（配置） | `tools/token-lint/exemptions.json` 的 `knownClassPrefixes` | **当前为空数组**——检查过 antd-mobile 的 `adm-`（裁决 2 举的例子），在本仓库 TS/TSX 源码里从未以字符串字面量形式出现在 className 相关位置，只出现在 CSS 选择器（已被上一条覆盖）与中文注释里，不需要登记 |

## 六、文件改动清单

新增：
- `/Users/liujiayuan/App/ddmc-ds/tools/token-lint/src/known-classes.ts`
- `/Users/liujiayuan/App/ddmc-ds/tools/token-lint/test/known-classes.test.ts`
- `/Users/liujiayuan/App/ddmc-ds/packages/page/test/component-scan.test.ts`

修改：
- `/Users/liujiayuan/App/ddmc-ds/tools/token-lint/src/checks.ts`（`TL_UNKNOWN` 规则 ID/消息、`splitClassTokens`、`boundedTokens`）
- `/Users/liujiayuan/App/ddmc-ds/tools/token-lint/src/scan-ts.ts`（类名表达式递归查找、`scanTs` 新参数与 TL_UNKNOWN 报告）
- `/Users/liujiayuan/App/ddmc-ds/tools/token-lint/src/config.ts`（`knownClassPrefixes` schema 字段）
- `/Users/liujiayuan/App/ddmc-ds/tools/token-lint/src/lint.ts`（改 async，加载并传递 `knownClasses`，`unknownClassCheck` 字段）
- `/Users/liujiayuan/App/ddmc-ds/tools/token-lint/src/cli.ts`（改 async，跳过提示）
- `/Users/liujiayuan/App/ddmc-ds/tools/token-lint/exemptions.json`（`knownClassPrefixes: []`）
- `/Users/liujiayuan/App/ddmc-ds/tools/token-lint/package.json`（`@tailwindcss/node` devDependency）
- `/Users/liujiayuan/App/ddmc-ds/tools/token-lint/test/checks.test.ts`、`test/scan-ts.test.ts`、`test/lint.test.ts`（新增用例；`lint.test.ts` 全文件补 `async`/`await`）
- `/Users/liujiayuan/App/ddmc-ds/packages/page/scripts/component-scan.ts`（`buildComponentDirIndex` 替代 `buildContractDirIndex`/`listComponentDirs`；`readDirSourceText` 补 try/catch）
- `/Users/liujiayuan/App/ddmc-ds/packages/page/scripts/manifest.ts`（dirIndex 改用新函数）
- `/Users/liujiayuan/App/ddmc-ds/apps/export/scripts/icon-subset.ts`（dirIndex 改用新函数，导入契约）
- `/Users/liujiayuan/App/ddmc-ds/apps/export/package.json`（`@ddmc-ds/biz` 依赖）
- `/Users/liujiayuan/App/ddmc-ds/apps/export/test/tree-shaking.test.ts`（注释更新）
- `/Users/liujiayuan/App/ddmc-ds/apps/docs/src/data/rules.ts`（注释更新）
- `/Users/liujiayuan/App/ddmc-ds/packages/ui/src/sheet/sheet.css`（`ddmc-sheet-body` 修复）
- `/Users/liujiayuan/App/ddmc-ds/pnpm-lock.yaml`

## 七、自我审查

- 通读了完整 diff（`git diff`）：确认没有遗留 `console.log`/调试代码，注释里没有留下指向已删除函数（`buildContractDirIndex`/`listComponentDirs`）的悬空引用（逐个改写了 `component-scan.ts` 自己、`manifest.ts`、`icon-subset.ts` 之外，`apps/docs/src/data/rules.ts` 与 `apps/export/test/tree-shaking.test.ts` 里的相关注释也一并更新）。
- 跑了一遍 `pnpm -r run typecheck`/`pnpm -r run test` 发现了一个真实回归（`readDirSourceText` 缺 try/catch），已定位根因并修复，不是绕过或忽略失败测试。
- `classSelectorsIn` 最初的实现会把 CSS 注释里的文件名（"Toast.tsx"）、`url()` 里的文件扩展名（".otf"）误当成类名候选，虽然这只会让已知类集合"偏宽"（不会导致真正的错误被放过——这些误判的字符串不太可能恰好和某处真实类名相同），但不够精确；补了"先去注释、只看选择器段"的处理，用真实的 `toast.css`/`sheet.css` 内容手工验证过抽出的类名列表干净。
- 用 TypeScript 编译器直接跑了一遍 AST，逐字节验证过模板字面量 `TemplateMiddle`/`TemplateTail`（TS 内部叫 `LastTemplateToken`）节点的 `getStart()` 确实落在 `}` 上，"1 个前导分隔符字符"这条位置换算假设对全部相关节点类型都成立，不是只测了最常见的 `TemplateHead` 情形。
- 特意加了一条"变量名匹配的初始化对象内部，属性键本身也匹配"的用例，验证同一个字符位置被两条独立路径展开到时只报一次（`reportedPositions` 去重），不是理论上可能有问题但没验证。
- 检查过 `scanTs`/`scanCss` 是否需要一起改成 async——判断不需要：只有加载 `KnownClasses`（一次性、在 `lint()` 顶层）是异步的，逐文件的 AST 扫描本身保持同步，改动面收得比较小，`scan-ts.test.ts`/`scan-css.test.ts` 里已有的、跟 TL_UNKNOWN 无关的测试一行都没改。
- 最终提交前把 `pnpm -r run typecheck`、`pnpm -r run test`、`pnpm lint:tokens`、`pnpm check:pages`、`pnpm manifest`、`pnpm export product-detail`、`pnpm docs:build` 完整跑了一遍（不是只跑受影响的子集），`git status` 干净，没有遗留临时目录。

## 八、关注点（供设计负责人/评审判断）

1. **TL_UNKNOWN 不做跨语句数据流追踪**：`className={someIdentifier}` 只有在 `someIdentifier` 的声明本身命中"变量名以 Class/ClassName 结尾"时才会被检查；如果某处把拼好的类名字符串赋给一个不遵循这个命名习惯的变量（比如就叫 `cls`、`wrapper`），TL_UNKNOWN 不会追踪到它。这是刻意的保守选择（避免因为"猜错"而误报不相关字符串，比如 icon 的 `name`、`aria-label`、普通文案），本仓库实际跑一遍全量真实代码验证过：现有全部 className 组合写法都遵循 Class/ClassName 命名习惯，零假阴性；但这是一个真实存在的覆盖边界，值得知情。
2. **`@apply`（CSS 文件）不受 TL_UNKNOWN 覆盖**：任务简报第 1 条列的容器是 className/clsx/数组拼接，都是 TS/TSX 侧写法；`scan-css.ts` 未改动。如果设计负责人希望 `@apply` 里的类名也做同等检查，需要另开范围。
3. **"建议相近类名"未实现**：裁决 5 把这一项标为 optional，因为时间关系没做；如果需要，可以在 `isKnown` 返回 false 时，用设计系统的 `getClassList()`（`DesignSystem` 已经暴露这个方法）算一个简单的编辑距离/前缀匹配提示。
4. **`ddmc-sheet-body` 的修复方式是我的判断**（认定为"命名规整、值得被 CSS 选择器覆盖"而不是"删掉这个类"或"加一条豁免"）——如果设计负责人认为这个类本来就该删掉（比如它其实是历史遗留、从未真正需要），欢迎推翻这个决定，改起来很小（回退 `sheet.css` 那两行选择器 + 去掉 `bodyClassName` 里的这个类名）。
