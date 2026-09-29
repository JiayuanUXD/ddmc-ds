# 阶段 5「页面与 AI 生成」Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建一级页骨架模板 `PrimaryTemplate`；迁入分类（Category）、购物车（Cart）、我的（Profile）、结算提单（Checkout）与订单详情（OrderDetail）5 个完整核心页面及相应业务楼层；构建并打通基于 `dist-manifest/` 与轻量自愈循环的 AI 页面配置生成链路与命令行工具；支持全量页面单文件 HTML 导出；通过全套 7 门禁验证。

**Architecture:**
1. 骨架与模板层：`packages/blocks/src/templates/primary/`（`PrimaryTemplate`，集成底部 TabBar 交互与角标）。
2. 楼层扩展层：分类导航（`CategoryNav`、`CategorySubFilter`、`CategoryProductList`）、购物车（`CartHeader`、`CartItemGroup`、`CartSettleBar`）、个人中心（`ProfileHeader`、`ProfileOrderBelt`、`ProfileServiceGrid`）、提单结算与履约（`CheckoutAddressDelivery`、`CheckoutPayBar`、`OrderTimeline`）。
3. 页面配置与 Mock 层：`content/mocks/*.json` 与 `content/pages/<id>/page.json`。
4. AI 链路层：`packages/page/src/ai/`（上下文提炼、基于模板的生成器、自愈修复管道）及 CLI 驱动脚本 `scripts/generate-page.ts`。
5. 应用层：`apps/export` 单文件导出全覆盖，`apps/docs` 页面预览集成。

**Tech Stack:**
同阶段 1–4（TypeScript 5.9 strict ESM、React 19.3、Tailwind 4.3、Style Dictionary 5.5、Vitest 4.1、Vite 8.3、singlefile 插件）。

---

## 任务拆解（Tasks）

- [x] **Task 1: 一级页骨架模板 `PrimaryTemplate`**
  - 在 `packages/blocks/src/templates/primary/` 下实现 `PrimaryTemplate`：
    - `primary.contract.ts`：定义 `activeTab`、`cartBadge` 等 props，声明 `tabChange` 契约事件
    - `index.tsx`：状态栏 + 可滚动容器（联动 `useDeviceScrollLocked`）+ 底部 TabBar（配置 6 个 iconAsset）+ 底部横条
    - `primary.demos.tsx`：4 个 Tab 选中态示例
    - `rules.md`：设计规范与视觉对照
  - 导出并注册到 `packages/blocks/src/contracts.ts` 与 `packages/blocks/src/index.ts`
  - 编写模板测试并确保 `tools/structure` 通过

- [x] **Task 2: 分类页（Category）楼层与端到端页面配置**
  - **【2026-09-29 修复波更正】** 计划里原本写的是"实现 3 个分类业务楼层
    （`category-nav`/`category-sub-filter`/`category-product-list`）"，但那三个目录从来不存在，
    勾选是错的。实际实现是两个楼层，职责如下（文件名即 `packages/blocks/src/<dir>/`）：
    - `category-header/`：一级分类横向滑动导航（含搜索栏与右侧「全部」入口，对应原计划的 `category-nav`）
    - `category-view/`：左侧二级分类竖向导航 + 右侧三级标签/排序 + 商品单列流
      （对应原计划的 `category-sub-filter` + `category-product-list`）
  - 编写各楼层 4 个标准文件并在 contracts/index 导出
  - 创建 `content/mocks/category.json` 与 `content/pages/category/page.json`
  - 验证 `pnpm check:pages`

- [x] **Task 3: 购物车页（Cart）楼层与端到端页面配置**
  - 实现 3 个购物车业务楼层：
    - `packages/blocks/src/cart-header/`：免运费门槛进度条与配送站点提示
    - `packages/blocks/src/cart-item-group/`：商品选择列表（勾选框、主图、步进器联动、失效商品）
    - `packages/blocks/src/cart-settle-bar/`：常驻底栏（全选、合计金额、明细、去结算）
  - 编写各楼层 4 个标准文件并在 contracts/index 导出
  - 创建 `content/mocks/cart.json` 与 `content/pages/cart/page.json`
  - 验证 `pnpm check:pages`

- [x] **Task 4: 「我的」个人中心页（Profile）楼层与页面配置**
  - 实现 3 个个人中心业务楼层：
    - `packages/blocks/src/profile-header/`：用户头像昵称、设置、绿卡/黑金会员特权卡
    - `packages/blocks/src/profile-order-belt/`：订单状态快捷金刚区（待支付、待发货、待评价、退款售后）
    - `packages/blocks/src/profile-service-grid/`：常用服务九宫格网格
  - 编写各楼层 4 个标准文件并在 contracts/index 导出
  - 创建 `content/mocks/profile.json` 与 `content/pages/profile/page.json`
  - 验证 `pnpm check:pages`

- [x] **Task 5: 履约提单与订单页面（Checkout & OrderDetail）**
  - 实现核心楼层：
    - `packages/blocks/src/checkout-address-delivery/`：地址选择与送达时效
    - `packages/blocks/src/checkout-pay-bar/`：提单支付吸底栏
    - `packages/blocks/src/order-timeline/`：订单履约时间轴状态条
  - 创建 `content/mocks/checkout.json`、`content/pages/checkout/page.json`、`content/mocks/order-detail.json`、`content/pages/order-detail/page.json`
  - 验证 `pnpm check:pages`

- [x] **Task 6: AI 页面配置生成链路与命令行工具**
  - 实现 `packages/page/src/ai/` 模块：
    - `context.ts`：自动读取 `dist-manifest/` 提取 blocks 清单、props 与动作 schema
    - `prompt.ts`：格式化系统 Prompt，定义结构化生成指南与常见组合规范
    - `generator.ts`：AI 生成引擎（支持规则生成器 + LLM 提示词组装器，内置自愈修复循环）
  - 编写 CLI 脚本：`packages/page/scripts/generate-page.ts`，支持 `pnpm page:generate <prompt> [--output <id>]`
  - 编写回归与端到端测试：`packages/page/test/ai-generate.test.ts`，验证不同 prompt 均能输出 100% 通过 `validatePage` 的页面配置

- [x] **Task 7: 单文件 HTML 导出全覆盖与体积预算守卫**
  - 运行 `pnpm export` 对全部 6 个页面进行导出
  - 校验各页面单文件体积（上限 2048 KB）
  - 补充 `apps/export/test/` 针对新页面的测试

- [x] **Task 8: 阶段 5 终审、全量 7 门禁回归与验收归档**
  - 运行全量验证：
    - `pnpm -r run typecheck`
    - `pnpm -r run test`
    - `pnpm lint:tokens`
    - `pnpm check:pages`
    - `pnpm manifest`
    - `pnpm export`（全量页面）
    - `pnpm docs:build`
  - 编写阶段 5 验收报告 `docs/superpowers/reports/2026-09-29-phase5-acceptance.md`
  - 更新 `docs/superpowers/roadmap.md` 与 `README.md`
  - 最终提交至 `main`
