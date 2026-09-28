# Task 2 报告：契约 v2 的消费方——校验器、清单、文档站、JSON Schema

状态：DONE

## 实现内容

### 裁决 1：校验器新增 `E_EVENT_FIELD`

`packages/page/src/validate.ts`：

- 新增 `checkEventFieldRefs`（沿 `set.value` 的对象/数组结构递归找 `$event` 引用，与 `scanRefs`
  同构但只关心 `$event`）与 `checkEventField`（单个引用的字段路径核对）。
- 规则：裸引用（`{"$event":""}`）总是合法；事件不带 `payload` 时引用任何字段报错，`hint` 固定为
  `该事件不带载荷`；有 `payload` 时按 `.` 拆段逐层核对——第一段必须是 `payload` zod 形状的字段名，
  更深的段只在上一段字段本身（剥掉 `optional`/`nullable`/`default` 之后）是 `ZodObject` 时才继续
  核对，落在非对象字段（数组、叶子类型）上的更深段无法被证明是错的，不报告；每层不通过时的
  `hint` 列出**那一层自己**的字段（嵌套对象自己的字段，不是整个 payload 的字段）。
- 事件名本身未知（已报 `E_EVENT_UNKNOWN`）时不重复检查——载荷形状无从得知。
- 复用 `@ddmc-ds/ui` 契约层的 `coreOf`（新导出）做 `optional`/`nullable`/`default` 剥壳，与嵌套
  中文名检查共用同一条判断，没有重复实现。
- `packages/page/README.md` 错误编号表补一行；`PageView`/`refs.ts` 未改动（运行时行为不变）。

### 裁决 2：`ctx.handler`/`ctx.emit` 按事件契约类型化

`packages/blocks/src/define.ts`：

- `BlockContext`/`BlockDef`/`BlockContract`/`Block` 新增第二个类型参数 `E extends readonly
  ContractEvent[]`（`BlockDef`/`defineBlock`/`defineBlockContract` 默认 `readonly []`——没声明
  `events` 就是没有任何事件；`BlockContext`/`BlockContract`/`Block` 默认宽化的
  `readonly ContractEvent[]`——不指定时对任意事件名放行，供 demo 场景使用）。
- `EventNames<E>`/`EventPayloadOf<E,K>`/`EventArgs<E,K>` 三个类型工具：有 `payload` 的事件，
  `handler`/`emit` 的参数是恰好一个 `z.infer<payload>`；没有 `payload` 的事件是零参数函数；不存在
  的事件名是编译错误（`K extends EventNames<E>` 的约束直接拒绝）。
- `defineBlock`/`defineBlockContract` 用 TS 5 `const E` 类型参数，从调用方传入的字面量对象推导出
  字面量元组。但这只在参数本身是"新鲜"字面量时才有效——`<name>.contract.ts` 导出的 `xxxDef` 若
  用旧的 `satisfies` 写法，声明那一刻就已经把 `events` 宽化成 `ContractEvent[]`。因此新增
  `blockDef`/`templateDef` 两个 identity helper（同样用 `const` 类型参数，参数类型与原来
  `satisfies` 检查的目标一致），8 个楼层 + 2 个骨架的 `<name>.contract.ts` 全部改用
  `export const xxxDef = blockDef({...})`（骨架用 `templateDef`）取代
  `{...} satisfies Omit<BlockDef<S>, 'render'>`。
- `packages/ui/src/contract/define-contract.ts`：`ContractDef.events` 改为 `readonly
  ContractEvent[]`（`E` 的约束需要——可变数组类型拒绝任何 `readonly` 元组）。
- `packages/page/src/registry.ts`（`Registry`/`ContractRegistry`，`Block<any>`/
  `BlockContract<any>` 风格）**不需要任何改动**：`Block<any>` 靠 `E` 的默认值（宽化的
  `readonly ContractEvent[]`）已经能无 cast 接纳全部具体楼层——已通过
  `pnpm --filter @ddmc-ds/page exec tsc` 验证，不是假设。
- `demoBlockContext`：`handler` 内部转发给 `emit` 时插了一个精确（非 `any`）的函数类型断言
  ——泛型方法在未具体化的 `K` 上，`EventArgs<宽元组,K>` 是一个 TypeScript 无法化简的条件类型，
  没法验证固定形状的 `[payload?: unknown]` 落在某个分支里；这是 demo 场景本来就没有"这个事件有没有
  payload"的静态信息，不是运行时行为问题，转发逻辑本身没有变化。这是 `define.ts` 内部的基础设施
  代码，不是某个具体楼层的实现——没有在楼层里用 `any` 掩盖问题。

新增 `packages/blocks/test/block-context-types.test.ts`：直接用三个真实契约
（`couponListContract`/`productGalleryContract`/`priceEstimateContract`，node 安全入口）覆盖
裁决要求的三个反例（事件名不存在、payload 字段写错、无 payload 事件传参数）+ 两个正例（有/无
payload 的 handler 返回类型），真正的断言在 `pnpm typecheck`，运行时只做占位——已逐一验证去掉
每条 `@ts-expect-error` 都会让 `tsc` 报出对应的具体错误（见下方 TDD 证据）。

### 裁决 3：`description` 字段

`ContractEvent`/`ContractCallback` 新增 `description?: string`；`label` 只放简短展示名。
Grep 全部 `callbacks:`/`events:` 数组，找到 7 处把说明折进 label 括注的地方并拆开：
`toast.onClose`、`sheet.onClose`、`mind-belt.onPress`、`product-summary.specPress`、
`coupon-list.claim`/`scopePress`、`product-gallery.anchorPress`。`shared-interfaces.md` B2
（git-ignored 工作区文件）同步更新。

### 需求 2：清单

`packages/page/scripts/manifest.ts`：`ManifestEntry` 新增 `source`、`callbacks`；`events`/
`callbacks` 统一序列化成 `{name,label,description,payloadSchema}`（`payloadSchema` 是
`z.toJSONSchema(payload)`，不是原始 zod 实例——原来的代码把 `ContractEvent[]` 整个塞进
`JSON.stringify`，带 `payload` 的事件会序列化出 zod 内部实现细节）；`states` 改为原样写入带
中文名的 `ContractState[]`（Task 1 的最小改动只搬了状态英文名，见 68f94b4）。

### 需求 3：文档站

`apps/docs/src/pages/components/PropsTable.tsx` 新增 `EventLikeTable`（回调/事件共用，因为
结构相同）；`ComponentPage.tsx` 新增「状态」「回调」「事件」三节，没有对应数据时整块隐藏（沿用
「变体」一节已有的隐藏方式），「参数」保持现状（0 个参数时展示"该组件没有参数"，不在这次调整
范围）。状态按中文名展示、英文名括注在后，与「用到的设计变量」一节现有约定一致。全部复用
`PropsTable.tsx`/`ComponentPage.tsx` 已有的 Tailwind 类名，`pnpm lint:tokens` 通过。

## TDD 证据

### 验证器 `E_EVENT_FIELD`

RED（`packages/page/test/validate.test.ts` 新增 12 个用例，实现之前）：

```
$ pnpm exec vitest run test/validate.test.ts
 ❯ |unit| test/validate.test.ts (68 tests | 4 failed)
     × 事件不带载荷时引用具体字段报错，hint 是"该事件不带载荷"
       AssertionError: expected undefined to be defined
     × 第一段字段名不在 payload 里报错，hint 列出可用字段
       AssertionError: expected undefined to be defined
     × 深一段落在嵌套对象字段（scope）里但不存在时报错，hint 列出该对象自己的字段…
       AssertionError: expected undefined to be defined
     × 嵌套对象字段带 optional 时，剥掉 optional 后仍按对象核对更深一段——无效字段报错
       AssertionError: expected [] to include 'E_EVENT_FIELD'
```

（其余 8 个"不应该报错"的用例本来就会通过，不构成 RED 信号，但实现后仍全部保持通过，
确认没有引入假阳性。）

GREEN（实现之后）：

```
$ pnpm exec vitest run test/validate.test.ts
 Test Files  1 passed (1)
      Tests  68 passed (68)
```

### 清单形状

RED（`packages/page/test/manifest.test.ts` 新增/改写 5 个用例，实现之前）：

```
$ pnpm exec vitest run test/manifest.test.ts
 ❯ |unit| test/manifest.test.ts (21 tests | 4 failed)
     × components.json/blocks.json 条目带 states（契约声明的状态列表，带中文名——任务 2 需求 2）
       expected [ 'default', 'disabled' ] to deeply equal [ {label: '默认', name: 'default'}, … ]
     × components.json/blocks.json 条目带 source（组件目录，任务 2 需求 2）
       expected undefined to be 'packages/ui/src/button'
     × components.json 条目带 callbacks（…）
       expected undefined to deeply equal [ { name: 'onPress', … } ]
     × blocks.json 条目带 events（…）
       TypeError: Cannot read properties of undefined (reading 'properties')
```

GREEN：

```
$ pnpm exec vitest run test/manifest.test.ts
 Test Files  1 passed (1)
      Tests  21 passed (21)
```

### 类型级 handler 测试

`pnpm typecheck`（tsc）本身就是断言；额外逐条验证每个 `@ts-expect-error` 确实在压制一个真实错误
（临时删掉该行的注释，跑 `tsc`，看到报错，再恢复）：

```
# 删掉"事件名不存在"那一行的 @ts-expect-error 注释：
test/block-context-types.test.ts(35,23): error TS2345: Argument of type '"anything"'
  is not assignable to parameter of type 'never'.

# 删掉"payload 字段写错"那一行：
test/block-context-types.test.ts(39,13): error TS2353: Object literal may only specify
  known properties, and 'wrongField' does not exist in type '{ couponId: string; }'.

# 删掉"无 payload 事件传参数"那一行：
test/block-context-types.test.ts(43,20): error TS2554: Expected 0 arguments, but got 1.

# 三处都恢复注释后：
$ pnpm exec tsc -p tsconfig.json --noEmit    # 无输出，clean
$ pnpm exec vitest run test/block-context-types.test.ts
 Test Files  1 passed (1)
      Tests  1 passed (1)
```

### 文档站渲染

RED/GREEN 循环体现在调试过程本身：先按 `getByText('回调')`/`getByText('状态')`/`getByText('事件')`
写断言，实测触发 Playwright "strict mode violation"（这些标题字面量在 rules.md 里也出现，不唯一），
改成先等一个具体内容再用 `textContent.toContain` 断言其余内容，或用 `exact:true` 的 `h1` 定位：

```
$ pnpm exec vitest run test/browser/docs.test.tsx
 ❯ |browser (chromium)| test/browser/docs.test.tsx (6 tests | 3 failed)
     × 参数表展示中文参数名；回调（onPress）单独在「回调」一栏展示…
       Error: strict mode violation: page.getByText('回调') resolved to 3 elements
     × 状态一节按中文名展示…
       Error: strict mode violation: page.getByText('状态') resolved to 5 elements
     × 事件一节展示事件名、中文名、载荷字段与说明…
       Error: strict mode violation: page.getByText('事件') resolved to 10 elements
```

GREEN（换用更精确的锚点后）：

```
$ pnpm exec vitest run test/browser/docs.test.tsx
 Test Files  1 passed (1)
      Tests  6 passed (6)
```

## 全量验证（自我审查修正后，最新一次）

```
pnpm -r run typecheck   # 11/11 workspace 全部 Done，0 错误
pnpm -r run test        # 11/11 workspace 全部 passed，共 1863 个测试，0 失败
  packages/tokens 96 · tools/governance 70 · tools/token-lint 90 · packages/ui 288 ·
  tools/figma 348 · packages/biz 86 · packages/blocks 136 · tools/structure 393 ·
  packages/page 229 · apps/export 48 · apps/docs 79
pnpm lint:tokens         # 检查了 203 个文件，没有发现写死的数值
pnpm check:pages         # 检查了 1 个页面，没有发现问题
pnpm manifest            # 已生成 tokens/components(16)/blocks(10)/pages(1)
pnpm export product-detail  # ✅ 导出完成，预算检查通过（696KB/2048KB）
pnpm docs:build          # 构建成功（一条既有的 chunk-size 警告，与本次改动无关，未触碰图标打包）
pnpm exec tsx scripts/gen-schema.ts && git status（schema/）  # 无 diff，page.schema.json 未过时
git status               # 全程干净，无残留临时目录
```

截图基准图：全程 `git status` 干净，没有任何已提交的 `__screenshots__/*.png` 被修改——没有基准图
变化。调试 `docs.test.tsx` 时 Playwright 在失败时自动生成的诊断截图（`apps/docs/test/browser/
__screenshots__/`）已确认从未被 git 跟踪并删除，不是遗留目录。

## 文件改动

提交（`68f94b4`..`HEAD`，5 个提交，25 个文件，+649/-98）：

- `22ff315` 契约事件类型化 handler/emit，回调/事件补充说明拆出 description
  - `packages/ui/src/contract/define-contract.ts`（`description?`、`events` 改 readonly、导出
    `coreOf`）
  - `packages/ui/src/sheet/sheet.contract.ts`、`packages/ui/src/toast/toast.contract.ts`、
    `packages/biz/src/mind-belt/mind-belt.contract.ts`（label 括注拆出 description）
  - `packages/ui/test/contract.test.ts`（新测试）
  - `packages/blocks/src/define.ts`（`BlockContext`/`BlockDef`/`BlockContract`/`Block` 第二个
    类型参数，`blockDef`/`templateDef` helper）
  - 8 个楼层 + 2 个骨架的 `<name>.contract.ts`（改用 `blockDef`/`templateDef`；其中
    `coupon-list`/`product-gallery`/`product-summary` 同时拆出 description）
  - `packages/blocks/test/block-context-types.test.ts`（新文件）
- `1448c68` 校验器新增 `E_EVENT_FIELD`
  - `packages/page/src/validate.ts`、`packages/page/test/validate.test.ts`、
    `packages/page/README.md`
- `f807353` 清单写入 source/回调/事件载荷 JSON Schema/状态中文名
  - `packages/page/scripts/manifest.ts`、`packages/page/test/manifest.test.ts`
- `9dd0c89` 组件页拆出回调/事件表格，状态一节按中文名展示
  - `apps/docs/src/pages/components/ComponentPage.tsx`、`PropsTable.tsx`、
    `apps/docs/test/browser/docs.test.tsx`
- `fbfe949` 自我审查修正（参数命名、一处失效的注释引用、`unknown | null` 类型冗余）
  - `packages/page/src/validate.ts`、`packages/page/scripts/manifest.ts`、
    `packages/page/test/manifest.test.ts`

工作区（git-ignored，非提交）：`.superpowers/sdd/2026-09-27-phase3-ui-components/
shared-interfaces.md`（B2 补 `description?`）。

## 自我审查发现（已修正）

1. `validate.ts` 里 `checkActionTarget`/`checkEventFieldRefs`/`checkEventField` 的事件契约参数
   原来叫 `event`，与外层按事件名（字符串）命名的 `event` 循环变量在阅读时容易混淆——改名
   `eventContract`。
2. `manifest.ts` 里 `states` 字段的注释引用了"本函数下方 Task 1 遗留注释"，但那条注释在这次改动
   里被删掉了，留下一个指向不存在内容的引用——改成直接指向提交 `68f94b4`。
3. `ManifestEventLike.payloadSchema` 写成 `unknown | null`——`unknown` 本身已经涵盖 `null`，
   这个联合类型没有带来任何额外的类型检查，只是看起来像在区分两种情况——改成 `unknown`
   （与既有的 `propsSchema: unknown`/`jsonSchema: unknown` 用同一套约定）。

其余未发现需要修正的问题：8 个楼层 + 2 个骨架的 `<name>.contract.ts` 改动逐一比对过，
没有残留的 `BlockDef`/`TemplateDef` 类型引用；`apps/docs/src/data/manifest.ts`/`coverage.ts`/
`TokenRow.tsx`（其余读 `dist-manifest/*.json` 的消费方）确认只读 `name/label/layer/tokens`，
不受 `states`/`events`/`callbacks` 形状变化影响；`apps/export` 未读取 `.events`/`.callbacks`。

## 关注点

- 契约 v2 的 `$event` 引用语法（`refs.ts` 的 `resolveRefs`）本身只做**扁平**属性访问
  （`ctx.event[ref.key]`），不像 `$mock` 那样对多段路径做真正的逐层下钻——`E_EVENT_FIELD` 按裁决 1
  的描述实现了"多段路径、逐层核对对象字段"的静态检查语义，这与运行时 `resolveRefs` 现在的行为
  之间存在一个理论上的落差（多段 `$event` 引用在运行时不会被正确解析出嵌套值，只会去查一个字面上
  带点的属性名）。裁决明确"校验器只管检查，PageView 运行时行为不变"，所以我没有改
  `resolveRefs`；现有 3 个真实的带 payload 事件（`claim`/`scopePress`/`anchorPress`/`specPress`）
  的 payload 都是单层扁平字段，暂时不会触发这个落差。如果以后有嵌套 payload 字段需要真的在动作里
  按路径取值，`resolveRefs` 的 `$event` 分支需要补上与 `lookupMock` 类似的逐段下钻——这是运行时
  的事，不在本任务范围内，值得记在阶段验收记录里。
- `defineBlockContract`/`defineBlock` 返回值末尾各有一处 `as BlockContract<S,E>`/隐式沿用同类
  转换：`defineContract` 的签名只知道 `S`，不知道 `E`，返回值的静态类型必然把 `events` 宽化回
  `readonly ContractEvent[] | undefined`。这两处断言是在还原一个运行时确实成立、但类型系统没法
  从 `defineContract` 的签名里推出来的事实，不是掩盖错误——但如果以后有人想更彻底地消除这两处
  断言，可以考虑让 `defineContract` 本身也带一个"事件元组"类型参数（本任务判断没有必要：那样
  会让 `@ddmc-ds/ui` 这个不该认识"楼层事件"概念的基础包被迫认识它）。
