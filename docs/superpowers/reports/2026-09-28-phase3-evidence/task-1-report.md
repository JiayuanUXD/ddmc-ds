# Task 1 报告：契约 v2——类型、`defineContract`、全部现有契约迁移

状态：完成。全部测试、类型检查、`lint:tokens`、`check:pages`、`manifest`、`export`、`docs:build` 通过；`git status` 干净；截图基准除两张新增外全部字节级不变。

提交（5 个，按主题拆分）：

1. `4d8e4e5` `feat(ui): 契约 v2 类型与校验——回调/状态对象、事件载荷、source、嵌套参数中文名递归检查`
2. `7fcbf39` `feat(ui): 全部现有契约迁移到契约 v2`
3. `ec9e94a` `feat(biz): 全部现有契约迁移到契约 v2`
4. `6b9420e` `feat(blocks): 全部现有契约迁移到契约 v2`
5. `68f94b4` `fix(page,docs): 适配契约 v2 的消费方（最小改动，不提前做 Task 2 的范围）`

## 1. 契约 v2 框架改动（`packages/ui/src/contract/define-contract.ts`）

按共享接口 B2 实现：

- `ContractDef` 新增必填字段 `source: string`（组件/楼层/骨架目录，相对仓库根）。
- 新增 `ContractCallback { name, label, payload? }`，`ContractDef` 新增可选 `callbacks?: ContractCallback[]`。
- `states?: string[]` 改为 `states?: ContractState[]`（`ContractState { name, label, props? }`）。
- `ContractEvent` 增加可选 `payload?: ZodObject<ZodRawShape>`。
- 新增嵌套参数中文名递归检查 `checkNestedLabels`：对每个顶层字段剥开 `ZodOptional`/`ZodDefault`/`ZodNullable` 等包装找到核心类型（`coreOf`，特判 `ZodArray` 不能被通用 `.unwrap()` 逻辑误剥成元素类型），核心类型是 `ZodObject` 就递归检查其 `.shape`、是 `ZodArray` 就递归检查其 `.element`；缺失 `.meta({label})` 时抛错并指出完整路径（数组用 `字段名[]` 表示元素，如 `activities[].gifts[].name`）。

### RED → GREEN 证据

写在 `packages/ui/test/contract.test.ts` 的失败测试（新增 4 个正向 + 1 个反向用例）：

```
❯ |unit| test/contract.test.ts (21 tests | 3 failed)
  × 对象参数里嵌套字段缺少中文名时抛中文错误…
  × 数组参数的元素对象里缺少中文名时抛中文错误…
  × 多层嵌套（数组套对象套数组套对象）也能递归检查到最深层…
AssertionError: expected [Function] to throw an error
```

实现 `coreOf`/`checkNestedLabels` 并接入 `defineContract` 主循环后，同一批测试全部通过（`21 passed`）。

同时，在实现 `source`/`callbacks`/`states` 字段前跑 `tsc` 能看到明确的类型错误（`Property 'source' is missing…`、`Property 'callbacks' does not exist…`、`Type '{ name: string; label: string; }' is not assignable to type 'string'`），实现后 `pnpm --filter @ddmc-ds/ui typecheck` 清零。

## 2. 迁移的契约清单

全部 26 个契约 `status` 统一改为 `'draft'`（原来全部是 `'stable'`），等 Task 14 逐个核对后再改回。

### ui（12 个，`packages/ui/src/<kebab>/`）

| 契约 | callbacks（prop 名） | states | source |
|---|---|---|---|
| Button | onPress | default、disabled | packages/ui/src/button |
| Cell | onButtonPress、onPress | — | packages/ui/src/cell |
| HomeIndicator | — | — | packages/ui/src/home-indicator |
| Icon | — | — | packages/ui/src/icon |
| NavBar | onBack、onRightTextPress、onCartPress、onSharePress | — | packages/ui/src/nav-bar |
| Pressable | onPress | default、disabled | packages/ui/src/pressable |
| Sheet | onClose | — | packages/ui/src/sheet |
| Squircle | — | — | packages/ui/src/squircle |
| StatusBar | — | — | packages/ui/src/status-bar |
| Tag | — | — | packages/ui/src/tag |
| TitleTag | — | — | packages/ui/src/title-tag |
| Toast | onClose | — | packages/ui/src/toast |

### biz（4 个，`packages/biz/src/<kebab>/`）

| 契约 | callbacks | states | source |
|---|---|---|---|
| AddToCartBar | onAdd、onCart、onFavorite、onAssistant | default、out-of-stock | packages/biz/src/add-to-cart-bar |
| CouponCard | onButtonPress、onScopePress | — | packages/biz/src/coupon-card |
| MindBelt | onPress | — | packages/biz/src/mind-belt |
| Price | — | — | packages/biz/src/price |

### blocks（8 个楼层 + 2 个骨架，`packages/blocks/src/`）

| 契约 | events（含 payload） | source |
|---|---|---|
| BottomActionBar | add、cart、favorite、assistant（均无 payload） | packages/blocks/src/bottom-action-bar |
| CouponList | claim → `{ couponId: string }`；scopePress → `{ couponId: string }` | packages/blocks/src/coupon-list |
| PriceEstimate | （无事件） | packages/blocks/src/price-estimate |
| ProductGallery | anchorPress → `{ anchor: string }`；careGuidePress 无 payload | packages/blocks/src/product-gallery |
| ProductSummary | beltPress 无 payload；specPress → `{ spec: string }` | packages/blocks/src/product-summary |
| PromoActivities | viewAll 无 payload | packages/blocks/src/promo-activities |
| PromoBar | press 无 payload | packages/blocks/src/promo-bar |
| ServiceBar | press 无 payload | packages/blocks/src/service-bar |
| SecondaryTemplate | （骨架不含 events） | packages/blocks/src/templates/secondary |
| SheetTemplate | （骨架不含 events） | packages/blocks/src/templates/sheet |

所有 payload 都用一个 `z.object({ ... })` 常量定义并在 `blocks.test.tsx` 新增的"契约：楼层事件的 payload"一组测试里用 `.safeParse()` 校验样例数据（合法/缺字段两种用例），不是断言 JSON Schema 的具体形状。

### 迁移细节

- **回调命名**：`callbacks[].name` 用组件 TypeScript props 里的真实属性名（如 `"onPress"`），不是抽象事件名——依据共享接口 B2 的注释 `callbacks?: ContractCallback[] // onPress、onChange 等`。`label` 直接取该回调 prop 原有的 `.meta({label})` 文案。
- **`events` 从 ui/biz 契约整体删除**：v1 里 ui/biz 契约的 `events` 数组（如 Button 的 `events: [{name:'press',...}]`）内容与同一个契约的回调 prop 完全对应，是重复信息。共享接口 B2 注释 `events?: ContractEvent[] // 楼层对页面发出的事件；组件一般用 callbacks` 说明这是楼层概念，因此把 ui/biz 契约的 `events` 整体去掉，只保留 `callbacks`。**这是一个解释性决定，设计负责人可以推翻**——如果 `events` 字段本来是想在 ui/biz 层也保留（比如给未来某种"组件也可以被当块用"的场景），需要另行说明。
- **状态命名规范化为 kebab-case**：v1 的 `AddToCartBar.states` 是 `['default', 'outOfStock']`（驼峰），与本仓库变体/示例统一用 kebab-case 命名（如 `out-of-stock`）的约定不一致。迁移时改成 `out-of-stock`，正好与已有的同名变体/示例复用，不需要新增示例；如果改成驼峰 `outOfStock` 则需要额外建一个视觉重复的示例。
- **Sheet 的 `onClose` 从 props 移出后，两个变体字面量里各自的 `onClose: () => {}` 也一并删除**（否则会被 `props.strict()` 当成契约里不存在的字段拒绝）。
- **CouponList 的优惠券项 schema 简化**：`couponCardContract.props.shape` 在契约 v2 之后天然不再包含 `onButtonPress`/`onScopePress`/`className`，原来手工解构排除这三个键的代码变成多余的，改为直接 `...couponCardContract.props.shape`。

## 3. 目录测试新增两条检查（契约 v2 需求 4）

在 `packages/ui/test/catalog.test.ts`、`packages/biz/test/catalog.test.ts` 新增：

- **状态覆盖**：`contract.states[].name` 每一个都要有一个同名示例。
- **回调覆盖**：`contract.callbacks[].name` 至少要被一个示例传入——在 `demo.render()` 返回的（渲染前的）React 元素对象上递归找函数类型的 prop，不需要真实 DOM 或事件模拟。

用手工制造反例的方式验证了这两条检查真的会失败（不是摆设）：临时把 Pressable 的 `default` 状态改名、临时把 Button 的 `onPress` 回调改名，两次都各自精确触发一条新测试失败，改回后恢复绿；过程中未产生任何遗留文件。

现有 26 个契约里，只有 Button、Pressable 缺一个名为 `default` 的示例（其余组件的状态/回调都已被已有变体示例覆盖），各补了一个最小示例，产生两张新截图基准（`button-default-chromium-darwin.png`、`pressable-default-chromium-darwin.png`），其余全部既有基准图字节不变。

`packages/blocks/test/catalog.test.ts` **没有**加同样两个 describe 块：blocks/templates 目前没有任何契约声明 `states`/`callbacks`（楼层用 `events`+`ctx.handler` 表达交互），加上会是空的 `describe()`（Vitest 视为失败套件）。楼层事件 payload 的覆盖改在 `blocks.test.tsx` 单独一组测试里做（见上）。

## 4. 消费方的最小适配

- **`packages/page/scripts/manifest.ts`**：`ManifestEntry.states` 保持 `string[]` 不变，`manifestEntryFor` 改成 `(c.states ?? []).map((s) => s.name)`。跑 `pnpm manifest` 验证过：`components.json` 里 `Button.states` 仍是 `["default","disabled"]`，`Button.propsSchema.properties` 已经不含 `onPress`/`className`；`CouponList.events` 带上了 `payload`。状态中文名/回调/事件载荷真正写进清单是 Task 2 的范围（阶段方案 §3 明确写了这一点）。
- **`packages/page/src/validate.ts`**：未改动。它只读 `event.name`，`ContractEvent` 新增的可选 `payload` 不影响现有逻辑；`$event` 字段按载荷校验（`E_EVENT_FIELD`）是 Task 2 的范围。
- **测试夹具补 `source`**：`packages/page/test/validate.test.ts`（4 处）、`node-safe-core.test.ts`（2 处）、`test/browser/page-view.test.tsx`（6 处）、`packages/blocks/test/blocks.test.tsx`（2 处 `defineTemplate` 假骨架）——`source` 是 `ContractDef` 新增的必填字段，这些用 `defineBlock`/`defineBlockContract`/`defineTemplate`/`defineTemplateContract` 现场构造契约的测试夹具都需要补上，否则类型检查不过。
- **`apps/docs`**：`ComponentPage.tsx`/`PropsTable.tsx` 未改动——它们只读 `contract.props`/`contract.jsonSchema`/`contract.variants`，回调移出 props 后参数表自动不再显示回调这一行，符合任务简报"参数表可以先只渲染 props，回调之后再展示"的要求。但 `apps/docs/test/browser/docs.test.tsx` 原有一条断言"Button 参数表包含‘点击回调’"会因此失真，改成断言参数表包含仍在 props 里的"按钮文案"、且确认"点击回调"不再出现。
- **`apps/export`**：无需改动，`pnpm export product-detail` 与其自身测试套件（含摇树测试）全部通过。

## 5. 验证

- `pnpm -r run typecheck`：11/11 全过。
- `pnpm -r run test`：11/11 全过，共 1844 个测试（tokens 96、governance 70、token-lint 90、ui 287、figma 348、biz 86、blocks 135、structure 393、page 214、export 48、docs 77）。
- `pnpm lint:tokens`：203 个文件，未发现写死数值。
- `pnpm check:pages`：product-detail 页面无问题。
- `pnpm manifest`：正常生成，抽查 Button/AddToCartBar/CouponList 的字段形状符合预期。
- `pnpm export product-detail`：导出成功，预算检查通过。
- `pnpm docs:build`：构建成功（现有的 chunk 体积告警与本任务无关，是 Task 4"文档站图标包"的范围）。
- `git status`：干净，无遗留临时目录。

## 6. 待设计负责人复核的决定

1. **ui/biz 契约的 `events` 字段整体删除**（回调统一用 `callbacks` 表达）——依据共享接口 B2 的注释推断，共享接口没有给出反例，但这是本任务在没有更明确规格时做的解释性决定。
2. **`callbacks[].name` 用真实 prop 名（`onPress`）而不是抽象事件名（`press`）**——同样依据 B2 注释里的示例 `onPress、onChange`，与楼层 `events[].name` 的抽象命名风格不同，两者不能混用同一套命名假设。
3. **状态命名规范化为 kebab-case**（`outOfStock` → `out-of-stock`）——不是纯粹的形状迁移，是为了与已有变体/示例复用；如果设计负责人希望 states 的英文名与 props 字段名（驼峰）保持一致，需要改回并新增一个视觉重复的示例。
4. **`packages/blocks/test/catalog.test.ts` 未加状态/回调覆盖检查**——纯粹因为目前没有楼层声明这两个字段，Vitest 空 `describe()` 会失败；不是遗漏，等以后有楼层用到这两个字段时再补。

以上决定均未影响任何视觉表现或运行时行为，只影响契约的数据形状与文档呈现。
