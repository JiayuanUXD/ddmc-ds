# 阶段 3「基础组件」Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 契约升级到 v2 并迁移全部现有契约，补齐工具遗留项，然后铺齐约 22 个基础组件（含 4 个 antd-mobile 封装），改造 4 个现有组件，代为决定候选组件，完成验收。

**Architecture:** 先改契约与工具（Task 1–4），再按组件族铺量（Task 5–13），最后收尾（Task 14–15）。每个新组件按阶段 1 定下的模式：`packages/ui/src/<kebab>/` 下四样东西 + `index.ts`，契约 v2，示例覆盖全部变体与状态（目录测试强制），浏览器交互测试含键盘操作，截图由「全部示例截图」机制自动覆盖，缺的取值登记为组件值。

**Tech Stack:** 同阶段 1/2（pnpm 11.7、Node 24、TypeScript 5.9、React 19.3、Vite 8.3、Tailwind 4.3、antd-mobile 5.43.0、zod 4、Vitest 4.1 浏览器模式、Style Dictionary 5.5）。

**Spec:** `docs/superpowers/specs/2026-09-27-phase3-ui-components-design.md`（阶段 3 方案，下称「阶段方案」），上位 `docs/superpowers/specs/2026-09-24-ds-architecture-design.md`（总体方案）。

## Global Constraints

- 仓库 `~/App/ddmc-ds`，分支 main；pnpm 11.7；Node 24；新依赖的构建脚本被拦截时加进 `pnpm-workspace.yaml` 的 `allowBuilds`
- **不要用 `timeout` 命令包装任何命令**（x86_64 程序，导致 Rosetta 与原生绑定错误）
- TypeScript strict、ESM；React 包 `tsconfig.react.json`；相对导入写 `.js` 后缀
- 命名：代码标识英文；所有面向人的输出中文；每个组件、参数、回调、事件、状态都有中文名
- 依赖方向单向：`tokens ← ui ← biz ← blocks ← page ← apps`；antd-mobile 只在 `packages/ui`（结构测试强制）
- **零写死数值**：`packages/*/src`、`apps/*/src` 不写颜色字面量、带单位长度、样式对象里的非 0 数字、Tailwind 任意值与裸值工具类；`pnpm lint:tokens` 是强制关卡；不加豁免、不用局部常量；缺的取值登记为组件值（`packages/tokens/src/component/<kebab>.json`，中文名 + 说明必填，`provisional: true`），`pnpm tokens:build` 后提交 `dist/`
- 可交互元素用 ui 的 `Pressable`/`OptionalPressable` 或语义正确的原生元素；禁止「点了没反应」的假按钮（P1-R11）
- 浮层挂到设备容器（`useDeviceContainer` / `getDeviceContainer`）；antd 封装组件的样式覆盖用复合选择器写在包装层作用域里（参照 `sheet.css`、`toast.css`）
- 视觉以旧仓库 `~/App/ddds/src/components/<中文名>/` 为准（只读；它们按 Figma 设计上下文 1:1 实现）；按新约定重写（英文命名、设计变量、契约），不要整段复制中文标识符；`rules.md` 以 ddds 的为素材改写
- 截图：Vitest 浏览器模式，`page.viewport(375, 812)`，1:1；新示例的基准图由全部示例截图的循环自动生成，打开抽查；已有基准图不应变化（有意变化逐张说明）
- 测试：node 单元测试 + 浏览器模式（**不要**运行 `playwright install`）；测试结束后 `git status` 干净、不遗留临时目录
- 提交信息中文、无署名行；只 `git add` 具体路径；不用 `git stash`
- 不创建 `.env.local`、不写任何令牌

## 共享接口

### B2. 契约 v2（`packages/ui/src/contract/`，Task 1 产出）

```ts
import type { ZodObject, ZodRawShape } from 'zod'
export type Layer = 'ui' | 'biz' | 'block'
export interface ContractEvent { name: string; label: string; payload?: ZodObject<ZodRawShape> }
export interface ContractCallback { name: string; label: string; payload?: ZodObject<ZodRawShape> }
export interface ContractState { name: string; label: string; props?: Record<string, unknown> }
export interface ContractDef<S extends ZodRawShape> {
  name: string; label: string; layer: Layer; version: string
  status: 'draft' | 'stable' | 'deprecated'
  summary: string
  source: string                         // 组件目录，相对仓库根，如 'packages/ui/src/button'
  figma?: { file: string; node: string; props?: Record<string, { prop: string; values?: Record<string, string> }> }
  props: ZodObject<S>                    // 只放可序列化的数据参数；每个字段（含嵌套）.meta({ label })
  callbacks?: ContractCallback[]         // onPress、onChange 等
  variants?: { name: string; label: string; props: Record<string, unknown> }[]
  states?: ContractState[]
  events?: ContractEvent[]               // 楼层对页面发出的事件；组件一般用 callbacks
  base?: string
  checks?: PageCheck[]
  deprecated?: Record<string, string>
}
```

组件的 TypeScript props 仍包含回调与 `className`/`style`（实现需要），只是不写进契约的 `props`。

### 组件目录（沿用阶段 1）

`packages/ui/src/<kebab>/`：`<Name>.tsx`、`<kebab>.contract.ts`、`<kebab>.demos.tsx`、`rules.md`、`index.ts`；在 `packages/ui/src/contracts.ts`（节点安全入口）与 `src/index.ts`（demos）登记。

---

### Task 1: 契约 v2——类型、`defineContract`、全部现有契约迁移

**Files:**
- Modify: `packages/ui/src/contract/{define-contract,index}.ts`
- Modify: 全部现有契约 `packages/{ui,biz,blocks}/src/**/*.contract.ts`（及 blocks 的 `define.ts` 里骨架/楼层契约类型）
- Modify: 目录测试、结构测试、各包 `contracts.test.ts`
- Test: `packages/ui/test/contract.test.ts` 等

**Requirements:**
1. 按共享接口 B2 实现：`events`/`callbacks` 的载荷 schema、`states` 对象、`source`、嵌套参数中文名递归检查（缺 label 抛中文错误，指出路径）、变体 props 严格校验（阶段 1 已有）改为只校验 `props`。
2. 迁移：每个契约把回调移到 `callbacks`，删掉 `className`/`style`，`states` 改为带中文名的对象，补 `source`；楼层契约的 `events` 补 `payload`（按各楼层 `rules.md` 里写的载荷，如 CouponList `claim` → `{ couponId: string }`）。
3. `status` 按阶段方案 §3 的规则如实标注（本阶段先把现有组件全部标 `draft`，Task 14 再逐个核对后改 `stable`）。
4. 目录测试：状态的示例覆盖检查改为按 `states[].name`；回调组件的示例要传回调（阶段 1 已有约定）。
5. 所有测试、类型检查、全部示例截图保持通过（契约改动不影响视觉）。

- [ ] 写失败测试 → 实现与迁移 → 各包测试与类型检查 → 提交 `feat(ui): 契约 v2——事件与回调带载荷、状态带中文名、声明源码目录，全部现有契约迁移`

### Task 2: 契约 v2 的消费方——校验器、清单、文档站、JSON Schema

**Files:** `packages/page/src/{validate,schema}.ts`、`packages/page/scripts/{manifest,gen-schema}.ts`、`packages/page/schema/page.schema.json`、`apps/docs/src/pages/components/*`、`apps/docs/src/data/*`
**Requirements:**
1. 校验器：动作里 `$event` 引用的字段必须在该楼层事件的 `payload` 里声明，否则报 `E_EVENT_FIELD`（中文说明 + 可用字段提示）；更新 README 错误编号表。
2. 清单（`components.json`、`blocks.json`）写入回调、事件载荷（JSON Schema）、状态中文名、`source`。
3. 文档站组件页的参数表拆成「参数」「回调」「事件」三块，状态显示中文名。
4. 重新生成 `page.schema.json`（新鲜度测试通过）。
- [ ] 写失败测试 → 实现 → 测试与类型检查 → `pnpm check:pages && pnpm manifest && pnpm docs:build` → 提交

### Task 3: 工具——未知工具类检查、清单按 `source` 扫描

**Files:** `tools/token-lint/src/*`、`packages/page/scripts/{manifest,component-scan}.ts`、`apps/export/scripts/icon-subset.ts`
**Requirements:**
1. `TL_UNKNOWN`：用 Tailwind 的编译接口（主题入口 `@ddmc-ds/ui/styles.css`）判断类名字符串里的每个类会不会生成样式，不会的报错（中文，指出类名与位置）；覆盖 `className` 字面量、`clsx`/数组拼接里的字符串字面量；变体前缀（`hover:` 等）与 `!` 正确处理。现有代码必须零报错（若发现真实的写错类名，修掉并在报告里列出）。
2. 清单与图标子集的组件目录索引改用契约 `source`；`knownComponentNames` 只保留一处推导，删掉三处正则目录索引。
- [ ] 写失败测试 → 实现 → 测试 → `pnpm lint:tokens` → 提交

### Task 4: 工具——覆盖率归属、计划组件元数据、去重、文档站图标包

**Files:** `tools/figma/src/{coverage,color,compare-figma}.ts`、`tools/figma/src/proxy/design-context.ts`、`census/proxy/config.json`、`packages/tokens/scripts/build.ts`、`packages/tokens/src/component/*.json`、`packages/tokens/src/manifest.ts`、`apps/docs/src/**`
**Requirements:**
1. 覆盖率：组件值在间距、圆角、透明度、渐变类别也按 `componentMap` 归属；补全 `componentMap`；重算覆盖率后撤销两条例外 `exception.component-scoped-values-outside-category-matching`、`exception.insufficient-attribution-evidence`（用 `pnpm governance resolve … --status rejected --by 主会话（代为决定） --note …`），报告前后变化。
2. 预先登记的组件值加结构化元数据 `$extensions["com.ddmc"].plannedComponent = { name, phase }`（清单透出 `plannedComponent`），文档站「组件值」页改读这个字段。
3. 颜色解析合并为一处（`tools/figma/src/color.ts`），`coverage.ts`、`compare-figma.ts`、`design-context.ts` 复用；文档站的覆盖率类型与普查目录选择改为复用 `tools/figma` 导出的纯函数模块（浏览器可用，不含 `node:*`）。
4. 文档站：Icon 组件页按需加载全部图标，其他页面只打包用到的图标；报告首屏与共享包体积前后变化。
- [ ] 写失败测试 → 实现 → 测试 → `pnpm tokens:coverage`、`pnpm docs:build` → 提交

### Task 5: 徽标 `Badge`、购物车按钮 `CartButton`

参考 ddds `徽标`、`购物车按钮`。`Badge`：数字/圆点/文字类型、尺寸、描边，超过 99 显示 99+；标题栏（`NavBar`）与加购栏（`AddToCartBar`）改用 `Badge`，删掉各自的角标实现（阶段 1 遗留）。`CartButton`：商品卡片右下角首次加购入口，按 ddds 变体；用已登记的 `cart-button.*` 组件值（命名不一致时按弃用流程改名）。交互：点击与键盘触发 `onPress`，禁用态不触发。
- [ ] 写失败测试 → 实现 → 测试与类型检查 → `pnpm lint:tokens` → 提交

### Task 6: 加减号 `QuantityControl`、步进器 `Stepper`

参考 ddds `加减号`、`步进器`。`QuantityControl`：购物车内数量调整，到下限时减号变删除或禁用（按 ddds）；`Stepper`：大/小两种，状态「默认 / 无法减少 / 无法增加 / 禁用」，数值受控（`value`、`onChange`、`min`、`max`、`step`）。交互：点击加减、键盘（上下方向键或 Enter/Space 在按钮上）、边界不越界。
- [ ] 写失败测试 → 实现 → 测试与类型检查 → `pnpm lint:tokens` → 提交

### Task 7: 选择按钮 `SelectButton`、开关 `Switch`

参考 ddds `选择按钮`、`开关`。`SelectButton`：互斥单选（地址、配送时段、规格），选中/未选中/禁用；组内键盘导航（方向键）与 `role="radio"` 语义。`Switch`：三种尺寸，`checked`/`onChange`，`role="switch"` + `aria-checked`，Space/Enter 切换。
- [ ] 写失败测试 → 实现 → 测试与类型检查 → `pnpm lint:tokens` → 提交

### Task 8: 标签族——`ProductImageTag`、`FrenzyPriceTag`、`PriceTextTag`，扩展 `Tag`

参考 ddds `商品图标签-单`、`疯抢价标签`、`价格文字标签`。用已登记的 `product-image-tag-single.*`、`frenzy-price-tag.*` 组件值。扩展 `Tag`：支持自定义色调（背景、描边、文字各取设计变量）与渐变背景，促销栏（`packages/blocks/src/promo-bar/`）手写的标签样式改用 `Tag`（阶段 1 遗留；促销栏截图应保持不变，有变化逐张说明）。
- [ ] 写失败测试 → 实现 → 测试与类型检查 → `pnpm lint:tokens` → 提交

### Task 9: 通知条 `NoticeBar`、页内提示 `Notification`

参考 ddds `NoticeBar`（一般/重要/绿卡三种类型，可关闭、可带箭头）、`Notification`（默认/一般/重要，支持图标与标签）。用已登记的 `notice-bar.*`。关闭按钮与箭头区域用 `OptionalPressable`（没传回调就不可交互）。
- [ ] 写失败测试 → 实现 → 测试与类型检查 → `pnpm lint:tokens` → 提交

### Task 10: 弹窗 `Dialog`（封装 antd-mobile）、菜单 `Menu`

`Dialog`：`base: 'antd-mobile/Dialog'`，参考 ddds `弹窗` 的三种结构（反馈类、确认类、输入类）；挂到设备容器；设计变量映射到 antd CSS 变量，结构差异用包装层作用域的复合选择器覆盖；如需大面积覆盖内部结构，按总体方案 §5.3 退出条件改为自研并在报告说明；用已登记的 `dialog.*`；交互测试：打开、按钮回调、遮罩行为、Escape 关闭、焦点。`Menu`：参考 ddds `Menu`，标题栏右上角弹出、深色半透明、顶部三角箭头（三角用设计变量表达，不用 CSS 边框技巧的写死数值）、`items`（图标 + 文案）；Escape 与点外部关闭；键盘可在菜单项间移动。
- [ ] 写失败测试 → 实现 → 测试与类型检查 → `pnpm lint:tokens` → 提交

### Task 11: 底部导航 `TabBar`、定位栏 `LocationBar`

参考 ddds `底部导航`（选中/未选中、角标用 `Badge`、中间可有特殊按钮，按 ddds）、`定位`（首页顶部地址栏，用已登记的 `location-bar.*`，注意它对应 ddds `src/components/定位`，不是楼层 `定位栏`）。`TabBar` 用 `role="tablist"`/`tab` 语义与方向键导航。
- [ ] 写失败测试 → 实现 → 测试与类型检查 → `pnpm lint:tokens` → 提交

### Task 12: 选项卡 `Tabs`、分段筛选器 `SegmentedFilter`

参考 ddds `选项卡`（横向 2–4 等分列、竖向分类左栏；用已登记的 `tab.*`）、`分段筛选器`（`items`，`sortable` 项在默认/升序/降序间切换，显示方向图标）。键盘：Tabs 方向键移动选中；SegmentedFilter 每项可 Enter/Space 触发。
- [ ] 写失败测试 → 实现 → 测试与类型检查 → `pnpm lint:tokens` → 提交

### Task 13: 输入框 `Input`、多行输入 `TextArea`、键盘 `Keyboard`；antd 封装 `Swiper`、`ImageViewer`、`InfiniteScroll`

`Input`/`TextArea`：受控、占位、清除按钮、字数统计（TextArea）、禁用；视觉参考 ddds 搜索栏与 Figma「备注」屏的输入样式（取值登记为组件值）。`Keyboard`：参考 ddds `键盘`，只用于 mockup（契约 `summary` 写明）。`Swiper`（`base: 'antd-mobile/Swiper'`，指示器样式映射设计变量）、`ImageViewer`（挂到设备容器，打开/关闭/切换）、`InfiniteScroll`（`hasMore`、`loadMore`，加载中/没有更多文案中文）。每个封装组件有交互测试。
- [ ] 写失败测试 → 实现 → 测试与类型检查 → `pnpm lint:tokens` → 提交（可分两次提交：自研三件、antd 封装三件）

### Task 14: 现有组件改造与状态核对

1. `Cell`：`trailing="button"` 时的交互结构按 P1-R11 重做（整行与尾部按钮不能同时可交互，没有回调不可聚焦，不嵌套无意义的 div）。
2. `Sheet`：关闭按钮触控面积扩到 `size.touch.min`，视觉不变（截图不变）。
3. 预先登记的 7 组阶段 3 组件值与最终契约核对，命名不一致的按弃用流程改名（`pnpm tokens:migrate`），清单与文档站随之更新。
4. 逐个核对 ui 层组件：视觉与 ddds 对照过、示例覆盖全部变体与状态、交互与键盘测试齐全的标 `stable`，其余保持 `draft` 并在 `rules.md` 写明原因。
- [ ] 写失败测试 → 实现 → 测试 → 提交

### Task 15: 候选组件代为决定、阶段 3 待确认项、验收

1. 候选组件：代理普查没有产生候选组件（`structures.json` 的 `candidates` 为空）——在 `governance/evidence/phase-3-candidates.md` 记录原因与替代做法（按 53 屏使用频次排序，见阶段方案 §2、§6），并作为 `SEEDS[3]` 的一条待确认项。重新提请确认的 5 条 `scale.*`（`governance/pending/phase-2.json`）依据最终普查与覆盖率数据用 `pnpm governance resolve … --by 主会话（代为决定）` 重新决定，note 写依据。
2. `SEEDS[3]`：契约 v2 迁移确认、antd 封装组件名单与退出条件、组件 `status` 标注规则、未做的 antd 封装（日期选择、级联选择、选择器、下拉刷新、索引栏）留到页面需要时。
3. 验收记录 `docs/superpowers/reports/<日期>-phase3-acceptance.md`：各命令输出摘录（`pnpm test && pnpm typecheck`、`pnpm lint:tokens`、`pnpm check:pages`、`pnpm manifest`、`pnpm export product-detail`、`pnpm docs:build`、`pnpm governance check --phase 3`）、组件清单与状态、截图基准数量、决定汇总（主会话提供）。
4. `README.md` 与 `docs/superpowers/roadmap.md` 更新。
- [ ] 实现 → 运行验收 → 提交

---

## 规格对照

| 阶段方案 | 任务 |
|---|---|
| §2 组件清单 | Task 5–13 |
| §3 契约 v2 | Task 1–2 |
| §4 工具改进 | Task 3–4 |
| §5 现有组件改造 | Task 5（角标）、Task 8（Tag）、Task 14 |
| §6 候选组件 | Task 15 |
| §1 验收 | Task 15 |
