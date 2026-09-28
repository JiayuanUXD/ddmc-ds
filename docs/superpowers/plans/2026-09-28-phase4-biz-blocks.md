# 阶段 4「业务组件与楼层」实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 完成叮咚买菜移动端设计系统的业务组件（`packages/biz`）、楼层与骨架（`packages/blocks`）重建，补齐商详页全量楼层并搭建首页全链路楼层与页面配置，打通页面骨架动作与显隐模型，达成阶段 4 全量验收。

**Architecture:** 
1. 依赖单向：`tokens ← ui ← biz ← blocks ← page ← apps`，`antd-mobile` 严禁穿透至 `ui` 以外。
2. 每个组件/楼层四样东西齐全：`<Name>.tsx`、`<kebab>.contract.ts`、`<kebab>.demos.tsx`、`rules.md`（附 ddds 源码文件:行号对照表），并在 `contracts.ts`（节点安全）与 `index.ts` 中注册。
3. 严格遵循 `packages/ui/CONVENTIONS.md`：回调统一为单一对象载荷、禁用态统一为 `disabled: boolean`、热区使用 `hit-area-min` 等工具类。
4. 全程 TDD 先行，无写死数值，强制通过 `lint:tokens`、`check:pages`、Vitest 浏览器 1:1 截图与交互测试。

**Tech Stack:** Node 24、pnpm 11.7、TypeScript 5.9、React 19.3、Vite 8.3、Tailwind 4.3、Style Dictionary 5.5、Vitest 4.1（Chromium 浏览器模式）、zod 4。

**Spec:** `docs/superpowers/specs/2026-09-28-phase4-biz-blocks-design.md`，上位 `docs/superpowers/specs/2026-09-24-ds-architecture-design.md`。

---

## Global Constraints

- **工作区与分支**：仓库 `~/App/ddmc-ds`，分支 `main`，直接提交；不修改 `packages/page/test/node-safe-core.test.ts`（归属其他会话）。
- **运行环境**：原生 arm64 架构；**绝不用 `timeout` 命令包装任何执行**；不运行 `playwright install`。
- **分层铁律**：`antd-mobile` 只能出现在 `packages/ui`，`biz` 与 `blocks` 只能依赖 `tokens` 与 `ui`。
- **零写死数值**：不得出现颜色字面量、带单位长度、非 0 样式数字、Tailwind 任意值（`w-[13px]`）或裸值工具类；`pnpm lint:tokens` 强制关卡，不加豁免。
- **设计变量维护**：落地组件在对应提交中移除 `plannedComponent` 标注；核对 kebab 组名与目录名一致；缺的取值登记为组件值并跑 `pnpm tokens:build`，提交 `dist/`。
- **视觉还原依据**：以旧仓库 `~/App/ddds/src/components/<中文名>/` 与 `src/blocks/<中文名>/`（只读）为基准 1:1 对照，按新规范重写，输出精准到文件:行号的对照表。
- **无障碍与热区**：触控元素热区不低于 44×44（使用 `hit-area-min` 工具类）；禁止无响应的假按钮。
- **Git 规范**：中文提交信息、无任何署名行、精确 `git add` 具体路径，禁止 `git add -A` 或 `git commit -a`。

---

## 任务拆解

### Task 1: 变量梳理与缺货遮罩解决（Tokens Maintenance）

**Files:**
- Modify: `packages/tokens/src/component/product-card.json`
- Test: `packages/tokens/test/freshness.test.ts`
- Run: `pnpm tokens:build`

**Interfaces:**
- Produces: `vars.component.productCard.outOfStockMask` (rgba(255,255,255,0.5))

- [ ] **Step 1: 在 `product-card.json` 中解决 P3-R9 遗留的缺货遮罩**
  将 `#FFFFFF@0.5` 正式登记为 `out-of-stock-mask`，标明来自 ddds `商品卡片` 的缺货公告遮罩。
- [ ] **Step 2: 执行 `pnpm tokens:build` 并验证**
  生成 CSS 变量与 TypeScript 访问器，确保 `dist/` 树结构无误。
- [ ] **Step 3: 运行 tokens 测试与 lint**
  `pnpm --filter @ddmc-ds/tokens test && pnpm lint:tokens`
- [ ] **Step 4: Commit**
  `git add packages/tokens/src/component/product-card.json packages/tokens/dist/`
  `git commit -m "feat(tokens): 登记商品卡片缺货遮罩设计变量（解决 P3-R9 遗留）"`

---

### Task 2: 基础业务标识组件（IngredientBadge & MemberBadge）

**Files:**
- Create: `packages/biz/src/ingredient-badge/IngredientBadge.tsx`
- Create: `packages/biz/src/ingredient-badge/ingredient-badge.contract.ts`
- Create: `packages/biz/src/ingredient-badge/ingredient-badge.demos.tsx`
- Create: `packages/biz/src/ingredient-badge/rules.md`
- Create: `packages/biz/src/ingredient-badge/index.ts`
- Create: `packages/biz/src/member-badge/MemberBadge.tsx`
- Create: `packages/biz/src/member-badge/member-badge.contract.ts`
- Create: `packages/biz/src/member-badge/member-badge.demos.tsx`
- Create: `packages/biz/src/member-badge/rules.md`
- Create: `packages/biz/src/member-badge/index.ts`
- Modify: `packages/tokens/src/component/ingredient-badge.json` (移除 plannedComponent)
- Modify: `packages/tokens/src/component/member-badge.json` (移除 plannedComponent)
- Modify: `packages/biz/src/index.ts`, `packages/biz/src/contracts.ts`
- Test: `packages/biz/test/browser/badges.test.tsx`

- [ ] **Step 1: 编写失败测试**
  在 `packages/biz/test/browser/badges.test.tsx` 中编写 `IngredientBadge`（有机/绿色/清洁标签）与 `MemberBadge`（绿卡/黑卡会员标识）的渲染与参数测试。
- [ ] **Step 2: 对照 ddds 编写契约与实现**
  - 对照 `~/App/ddds/src/components/配料标识/` 编写 `IngredientBadge`；
  - 编写 `MemberBadge`；
  - 移除对应 tokens 中的 `plannedComponent` 并运行 `pnpm tokens:build`。
- [ ] **Step 3: 编写示例与 rules.md（含文件与行号对照表）**
- [ ] **Step 4: 注册并运行测试**
  在 `packages/biz/src/index.ts` 与 `contracts.ts` 注册，运行测试与 lint 验证全绿。
- [ ] **Step 5: Commit**
  提交代码至 `main`。

---

### Task 3: 标题与引导原子组件（DividerTitle & ModuleTitle）

**Files:**
- Create: `packages/biz/src/divider-title/DividerTitle.tsx`
- Create: `packages/biz/src/divider-title/divider-title.contract.ts`
- Create: `packages/biz/src/divider-title/divider-title.demos.tsx`
- Create: `packages/biz/src/divider-title/rules.md`
- Create: `packages/biz/src/divider-title/index.ts`
- Create: `packages/biz/src/module-title/ModuleTitle.tsx`
- Create: `packages/biz/src/module-title/module-title.contract.ts`
- Create: `packages/biz/src/module-title/module-title.demos.tsx`
- Create: `packages/biz/src/module-title/rules.md`
- Create: `packages/biz/src/module-title/index.ts`
- Modify: `packages/biz/src/index.ts`, `packages/biz/src/contracts.ts`
- Test: `packages/biz/test/browser/titles.test.tsx`

- [ ] **Step 1: 编写失败测试**
  测试 `DividerTitle`（居中修饰线、两翼装饰）与 `ModuleTitle`（主标题、副标题、操作跳转回调 onPress）。
- [ ] **Step 2: 对照 ddds 编写实现与契约**
  - 对照 `~/App/ddds/src/components/分隔标题/` 还原 `DividerTitle`；
  - 对照 `~/App/ddds/src/components/模块标题/` 还原 `ModuleTitle`，使用 `ui` 的 `Icon`、`Pressable`。
- [ ] **Step 3: 补齐 demos、rules.md 与导出**
- [ ] **Step 4: 验证并通过全部测试**
- [ ] **Step 5: Commit**

---

### Task 4: 电商核心商品卡片（ProductCard）

**Files:**
- Create: `packages/biz/src/product-card/ProductCard.tsx`
- Create: `packages/biz/src/product-card/product-card.contract.ts`
- Create: `packages/biz/src/product-card/product-card.demos.tsx`
- Create: `packages/biz/src/product-card/rules.md`
- Create: `packages/biz/src/product-card/index.ts`
- Modify: `packages/tokens/src/component/product-card.json` (移除 plannedComponent)
- Modify: `packages/biz/src/index.ts`, `packages/biz/src/contracts.ts`
- Test: `packages/biz/test/browser/product-card.test.tsx`

- [ ] **Step 1: 编写失败测试**
  测试 `ProductCard` 的单列横滑布局、双列瀑布流布局、多状态（正常、降价、缺货售罄遮罩、加购按钮回调 `onAddToCart`、卡片点击 `onPress`）。
- [ ] **Step 2: 对照 ddds 编写实现**
  - 对照 `~/App/ddds/src/components/商品卡片/`，组合 `ui` 的 `Price`、`CartButton`、`Tag`、`Badge`、`Pressable`；
  - 运用 `outOfStockMask` 实现缺货状态遮罩；
  - 移除 `product-card.json` 中的 `plannedComponent` 并运行 `pnpm tokens:build`。
- [ ] **Step 3: 编写完备 demos 与逐项对照表**
- [ ] **Step 4: 运行交互测试与截图验证**
- [ ] **Step 5: Commit**

---

### Task 5: 首页核心业务组件（SearchBar & IconGrid）

**Files:**
- Create: `packages/biz/src/search-bar/SearchBar.tsx`
- Create: `packages/biz/src/search-bar/search-bar.contract.ts`
- Create: `packages/biz/src/search-bar/search-bar.demos.tsx`
- Create: `packages/biz/src/search-bar/rules.md`
- Create: `packages/biz/src/search-bar/index.ts`
- Create: `packages/biz/src/icon-grid/IconGrid.tsx`
- Create: `packages/biz/src/icon-grid/icon-grid.contract.ts`
- Create: `packages/biz/src/icon-grid/icon-grid.demos.tsx`
- Create: `packages/biz/src/icon-grid/rules.md`
- Create: `packages/biz/src/icon-grid/index.ts`
- Modify: `packages/tokens/src/component/icon-grid.json` (移除 plannedComponent)
- Modify: `packages/biz/src/index.ts`, `packages/biz/src/contracts.ts`
- Test: `packages/biz/test/browser/home-nav.test.tsx`

- [ ] **Step 1: 编写失败测试**
  测试 `SearchBar` 的输入/占位提示滚动、扫码点击、搜索触发；测试 `IconGrid` 5 列/10 宫格网格布局、图标与文字、角标定位、点击事件。
- [ ] **Step 2: 对照 ddds 编写实现**
  - 对照 `~/App/ddds/src/components/搜索栏/` 编写 `SearchBar`；
  - 对照 `~/App/ddds/src/components/金刚位/` 编写 `IconGrid`；
  - 移除 `icon-grid.json` 的 `plannedComponent` 并执行 `pnpm tokens:build`。
- [ ] **Step 3: 完善 demos 与 rules.md**
- [ ] **Step 4: 运行测试并验证**
- [ ] **Step 5: Commit**

---

### Task 6: 营销特色业务组件（TodayFrenzy, DingdongFeatures, ProductInfoList）

**Files:**
- Create: `packages/biz/src/today-frenzy/TodayFrenzy.tsx`
- Create: `packages/biz/src/today-frenzy/today-frenzy.contract.ts`
- Create: `packages/biz/src/today-frenzy/today-frenzy.demos.tsx`
- Create: `packages/biz/src/today-frenzy/rules.md`
- Create: `packages/biz/src/today-frenzy/index.ts`
- Create: `packages/biz/src/dingdong-features/DingdongFeatures.tsx`
- Create: `packages/biz/src/dingdong-features/dingdong-features.contract.ts`
- Create: `packages/biz/src/dingdong-features/dingdong-features.demos.tsx`
- Create: `packages/biz/src/dingdong-features/rules.md`
- Create: `packages/biz/src/dingdong-features/index.ts`
- Create: `packages/biz/src/product-info-list/ProductInfoList.tsx`
- Create: `packages/biz/src/product-info-list/product-info-list.contract.ts`
- Create: `packages/biz/src/product-info-list/product-info-list.demos.tsx`
- Create: `packages/biz/src/product-info-list/rules.md`
- Create: `packages/biz/src/product-info-list/index.ts`
- Modify: `packages/tokens/src/component/today-frenzy.json`, `packages/tokens/src/component/dingdong-features.json` (移除 plannedComponent)
- Modify: `packages/biz/src/index.ts`, `packages/biz/src/contracts.ts`
- Test: `packages/biz/test/browser/features.test.tsx`

- [ ] **Step 1: 编写失败测试**
  测试 `TodayFrenzy` 时段切换与横滑卡片，`DingdongFeatures` 频道矩阵展示，`ProductInfoList` 规格参数排版。
- [ ] **Step 2: 对照 ddds 逐项实现**
  - 对照 `今日疯抢`、`叮咚特色`、`商品信息列表`；
  - 移除对应 tokens 的 `plannedComponent` 并编译 tokens。
- [ ] **Step 3: 编写 demos 与 rules.md**
- [ ] **Step 4: 运行测试并验证**
- [ ] **Step 5: Commit**

---

### Task 7: 商详补充楼层（ReviewArea, Faq, QualityTraceability）

**Files:**
- Create: `packages/blocks/src/review-area/ReviewArea.tsx`
- Create: `packages/blocks/src/review-area/review-area.contract.ts`
- Create: `packages/blocks/src/review-area/review-area.demos.tsx`
- Create: `packages/blocks/src/review-area/rules.md`
- Create: `packages/blocks/src/review-area/index.ts`
- Create: `packages/blocks/src/faq/Faq.tsx`
- Create: `packages/blocks/src/faq/faq.contract.ts`
- Create: `packages/blocks/src/faq/faq.demos.tsx`
- Create: `packages/blocks/src/faq/rules.md`
- Create: `packages/blocks/src/faq/index.ts`
- Create: `packages/blocks/src/quality-traceability/QualityTraceability.tsx`
- Create: `packages/blocks/src/quality-traceability/quality-traceability.contract.ts`
- Create: `packages/blocks/src/quality-traceability/quality-traceability.demos.tsx`
- Create: `packages/blocks/src/quality-traceability/rules.md`
- Create: `packages/blocks/src/quality-traceability/index.ts`
- Modify: `packages/tokens/src/component/review-area.json`, `packages/tokens/src/component/faq.json`, `packages/tokens/src/component/quality-traceability.json`
- Modify: `packages/blocks/src/index.ts`, `packages/blocks/src/contracts.ts`
- Test: `packages/blocks/test/browser/pdp-blocks-1.test.tsx`

- [ ] **Step 1: 编写失败测试**
  通过 `defineBlockContract` 校验契约事件与渲染。
- [ ] **Step 2: 对照 ddds 实现楼层**
  - 对照 `~/App/ddds/src/blocks/评价区/`、`常见问题/`、`品控溯源/`；
  - 清理对应 tokens 的 `plannedComponent`。
- [ ] **Step 3: 补齐示例与 rules.md**
- [ ] **Step 4: 验证并通过测试**
- [ ] **Step 5: Commit**

---

### Task 8: 商详特色楼层（SoulRecipe, IngredientNutrition, RichTextDetail）与商详页面配置更新

**Files:**
- Create: `packages/blocks/src/soul-recipe/SoulRecipe.tsx`
- Create: `packages/blocks/src/soul-recipe/soul-recipe.contract.ts`
- Create: `packages/blocks/src/soul-recipe/soul-recipe.demos.tsx`
- Create: `packages/blocks/src/soul-recipe/rules.md`
- Create: `packages/blocks/src/soul-recipe/index.ts`
- Create: `packages/blocks/src/ingredient-nutrition/IngredientNutrition.tsx`
- Create: `packages/blocks/src/ingredient-nutrition/ingredient-nutrition.contract.ts`
- Create: `packages/blocks/src/ingredient-nutrition/ingredient-nutrition.demos.tsx`
- Create: `packages/blocks/src/ingredient-nutrition/rules.md`
- Create: `packages/blocks/src/ingredient-nutrition/index.ts`
- Create: `packages/blocks/src/rich-text-detail/RichTextDetail.tsx`
- Create: `packages/blocks/src/rich-text-detail/rich-text-detail.contract.ts`
- Create: `packages/blocks/src/rich-text-detail/rich-text-detail.demos.tsx`
- Create: `packages/blocks/src/rich-text-detail/rules.md`
- Create: `packages/blocks/src/rich-text-detail/index.ts`
- Modify: `packages/tokens/src/component/soul-recipe.json`, `packages/tokens/src/component/ingredient-nutrition.json`
- Modify: `content/pages/product-detail/page.json`
- Modify: `packages/blocks/src/index.ts`, `packages/blocks/src/contracts.ts`
- Test: `packages/blocks/test/browser/pdp-blocks-2.test.tsx`

- [ ] **Step 1: 编写失败测试**
- [ ] **Step 2: 对照 ddds 实现楼层**
  - 对照 `灵魂菜谱/`、`配料营养/`、`图文详情/`；
  - 移除对应 tokens 的 `plannedComponent`。
- [ ] **Step 3: 扩充 `content/pages/product-detail/page.json` 配置**
  加入新增楼层，执行 `pnpm check:pages` 验证无误。
- [ ] **Step 4: 运行测试并验证**
- [ ] **Step 5: Commit**

---

### Task 9: 首页核心楼层与首页页面配置（Home Blocks & Page）

**Files:**
- Create: `packages/blocks/src/home-header/HomeHeader.tsx`
- Create: `packages/blocks/src/home-header/home-header.contract.ts`
- Create: `packages/blocks/src/home-header/home-header.demos.tsx`
- Create: `packages/blocks/src/home-header/rules.md`
- Create: `packages/blocks/src/home-header/index.ts`
- Create: `packages/blocks/src/home-banner/HomeBanner.tsx`
- Create: `packages/blocks/src/home-banner/home-banner.contract.ts`
- Create: `packages/blocks/src/home-banner/home-banner.demos.tsx`
- Create: `packages/blocks/src/home-banner/rules.md`
- Create: `packages/blocks/src/home-banner/index.ts`
- Create: `packages/blocks/src/home-icon-grid/HomeIconGrid.tsx`
- Create: `packages/blocks/src/home-today-frenzy/HomeTodayFrenzy.tsx`
- Create: `packages/blocks/src/home-features/HomeFeatures.tsx`
- Create: `packages/blocks/src/product-waterfall/ProductWaterfall.tsx`
- Create: `content/pages/home/page.json`
- Modify: `packages/tokens/src/component/home-hero-info.json`
- Modify: `packages/blocks/src/index.ts`, `packages/blocks/src/contracts.ts`
- Test: `packages/blocks/test/browser/home-blocks.test.tsx`

- [ ] **Step 1: 编写首页楼层契约与失败测试**
- [ ] **Step 2: 实现首页各楼层组件**
  组合 `LocationBar`、`SearchBar`、`Swiper`、`IconGrid`、`TodayFrenzy`、`DingdongFeatures`、`ProductCard`。
- [ ] **Step 3: 创建 `content/pages/home/page.json` 首页配置**
  通过 `pnpm check:pages` 校验。
- [ ] **Step 4: 运行测试并验证**
- [ ] **Step 5: Commit**

---

### Task 10: 页面模型增强与全链路单文件导出

**Files:**
- Modify: `packages/page/src/` (骨架动作分发、楼层显隐支持)
- Modify: `apps/export/` (支持导出 home 页面)
- Test: `packages/page/test/browser/`
- Test: `apps/export/test/`

- [ ] **Step 1: 支持楼层条件显隐与动作分发**
- [ ] **Step 2: 验证 `pnpm export home`**
  单文件 HTML 导出体积在 2 MB 预算内。
- [ ] **Step 3: 运行 `pnpm export product-detail` 与全站构建**
- [ ] **Step 4: Commit**

---

### Task 11: 阶段 4 验收记录、终审与路线图更新

**Files:**
- Create: `docs/superpowers/reports/2026-09-28-phase4-acceptance.md`
- Modify: `docs/superpowers/roadmap.md`
- Modify: `README.md`
- Modify: `census/proxy/config.json` (`componentMap` 完整性更新)

- [ ] **Step 1: 运行全量 7 项验证**
  - `pnpm -r run typecheck`
  - `pnpm -r run test`
  - `pnpm lint:tokens`
  - `pnpm check:pages`
  - `pnpm manifest`
  - `pnpm export product-detail && pnpm export home`
  - `pnpm docs:build`
- [ ] **Step 2: 撰写阶段 4 验收报告**
  记录全部组件/楼层清单与状态、命令摘录、决定汇总（P4-R1...）。
- [ ] **Step 3: 更新路线图与 README**
  将阶段 4 标记为完成，开启阶段 5。
- [ ] **Step 4: Commit**
