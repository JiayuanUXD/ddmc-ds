# 阶段 5 · 页面与 AI 生成 · 设计方案

> 日期：2026-09-29 ｜ 版本：v1 ｜ 状态：设计负责人已授权执行方自行决策（「接手后，完成剩余阶段的所有任务，遇到决策以你的建议为准」）
> 上位方案：`docs/superpowers/specs/2026-09-24-ds-architecture-design.md`（总体方案）§5、§6、§9 阶段 5
> 前序文档：阶段 4 验收记录 `docs/superpowers/reports/2026-09-29-phase4-acceptance.md`；交接文档 `docs/handoff/2026-09-28-antigravity-handoff.md` §8
> 执行架构：由 Antigravity 统一规划并推进，全自主闭环，直推 `main` 分支

---

## 1. 目标与验收标准

### 1.1 阶段目标
1. **多页面覆盖与全链路闭环**：迁入并实现移动端电商核心主链路页面：
   - 首页 `home`（已在阶段 4 落地，本阶段扩展一级页 Tab 导航）
   - 分类页 `category`（双列级联导航、三级胶囊筛选、排序与商品流）
   - 购物车页 `cart`（配送/满免提醒、多店铺/商品分组、步进器联动、结算底栏）
   - 我的页 `profile`（个人中心、会员权益卡、订单入口金刚区、常用服务网格）
   - 结算提单页 `checkout`（收货地址、送达时间、费用明细、支付栏）
   - 订单详情页 `order-detail`（状态履约步骤、骑手配送、商品明细、费用结算）
2. **骨架模板扩展**：
   - 构建 `PrimaryTemplate`（一级页骨架模板），支持 `activeTab`、底部原生级 `TabBar` 联动与角标响应。
3. **AI 生成链路闭环**：
   - 基于 `dist-manifest/` 导出的元数据，构建自动将自然语言描述转换为合法 `page.json` 的生成与校验管道；
   - 提供自愈修复机制，保证输出页面 100% 通过 `check-pages` 校验；
   - 提供命令行 CLI 与全自动测试守卫。
4. **单文件 HTML 导出全覆盖**：
   - 全链路 6 个页面均支持独立导出脱机单文件 HTML，每个文件严格控制在 2048 KB 预算内。

### 1.2 验收标准
1. **分层架构**：严格遵循 `tokens ← ui ← biz ← blocks ← page ← apps` 单向依赖，`tools/structure` 测试 100% 通过。
2. **零写死数值**：全量新代码通过 `pnpm lint:tokens`，无内联颜色、尺寸或任意 Tailwind 类。
3. **四个完备文件**：所有新增楼层均具备 `index.tsx`, `.contract.ts`, `.demos.tsx`, `rules.md`。
4. **端到端校验**：`pnpm check:pages` 对全部页面（≥ 6 个页面）校验通过，无未定义变量、未定义插槽或未定义事件。
5. **AI 生成可执行性**：`pnpm page:generate` 能够依据用户 prompt 自动装配楼层与数据，输出有效页面。
6. **全量 7 门禁通过**：`typecheck`, `test`, `lint:tokens`, `check:pages`, `manifest`, `export`, `docs:build` 全部 exit code 0。

---

## 2. 骨架模板与新增楼层设计

### 2.1 骨架模板：`PrimaryTemplate`
- **定位**：用于 App 底部 Tab 一级常驻页面（首页、分类、购物车、我的）。
- **参数**：
  - `activeTab`: `'home' | 'category' | 'eat' | 'rank' | 'cart' | 'mine'`
  - `cartBadge`: string | number 可选角标
- **事件**：`tabChange`（载荷 `{ key: string }`）
- **实现细节**：
  - 顶部集成 `StatusBar`；
  - 中间包裹 `<ScrollableContent>`，响应 `useDeviceScrollLocked()`；
  - 底部固定 `TabBar` 与 `HomeIndicator`，使用 `iconAsset` 1:1 还原 ddds 真实切图；
  - 保持 375×812 标准设计稿尺寸。

### 2.2 分类页楼层（Category）
1. **`CategoryNav`**：
   - 左侧：竖向二级分类导航列表（高亮选中条、图标与分类名）；
   - 顶部：横向可滑动一级分类胶囊；
   - 契约与事件：`selectCategory`。
2. **`CategorySubFilter`**：
   - 三级类目标签筛选（全部/叶菜类/根茎类等胶囊切换）+ 排序下拉/切换（综合/销量/价格）；
   - 契约与事件：`selectSubTag`, `sortChange`。
3. **`CategoryProductList`**：
   - 右侧纵向滚动商品卡片列表，支持加购动作、售罄遮罩与规格展示；
   - 契约与事件：`productPress`, `addCart`。

### 2.3 购物车页楼层（Cart）
1. **`CartHeader`**：
   - 顶部配送站点与时间提示、免运费凑单进度条；
   - 契约与事件：`changeAddress`, `coudanPress`。
2. **`CartItemGroup`**：
   - 购物车商品卡片列表（勾选框、主图、标题、规格、步进器 `QuantityControl`、单价与会员价）；
   - 失效商品折叠区与一键清空；
   - 契约与事件：`checkChange`, `quantityChange`, `deleteItem`。
3. **`CartSettleBar`**：
   - 底部常驻结算栏（全选按钮、合计金额、明细展开、去结算按钮、优惠说明）；
   - 契约与事件：`selectAllChange`, `settlePress`。

### 2.4 「我的」页楼层（Profile）
1. **`ProfileHeader`**：
   - 头像、用户昵称、手机号、设置/客服图标、绿卡/黑金会员专享横幅与特权预览；
   - 契约与事件：`settingPress`, `memberPress`。
2. **`ProfileOrderBelt`**：
   - 我的订单快捷腰封（全部订单、待支付、待发货、待评价、退款售后，各带角标）；
   - 契约与事件：`orderNav`。
3. **`ProfileServiceGrid`**：
   - 常用功能与服务 8/10 宫格网格（收货地址、客服与帮助、发票、叮咚鱼塘等）；
   - 契约与事件：`servicePress`。

### 2.5 结算提单与订单详情楼层（Checkout & OrderDetail）
1. **`CheckoutAddressDelivery`**：收货地址卡片、送达时效选择（最快 30 分钟送达）。
2. **`CheckoutPayBar`**：提单底部合计金额与立即支付动作栏。
3. **`OrderTimeline`**：订单履约状态流（已接单 → 拣货中 → 配送中 → 已送达）。

---

## 3. AI 页面生成链路设计

### 3.1 架构分层
1. **Prompt 上下文提取器（`context-extractor.ts`）**：
   - 自动读取 `dist-manifest/components.json` 与 `blocks.json`；
   - 提炼可用楼层类型名称（如 `HomeBanner`, `ProductWaterfall`, `CartHeader`）、每个楼层的参数 schema 简述以及可用动作（`navigate`, `toast`, `open_sheet`）。
2. **生成器与结构化装配（`generator.ts`）**：
   - 接受自然语言需求（例如："创建一个大促生鲜专场页面，包含顶部红色大促横幅、时令西瓜秒杀以及双列商品流"）；
   - 将需求映射为标准页面 JSON 结构：
     - `id`: kebab 标识
     - `title`: 中文标题
     - `template`: `{ type: "primary" | "secondary", props: ... }`
     - `slots.content`: 排序组合的最佳楼层集合与 props
3. **自愈校验器（`validator.ts`）**：
   - 将生成的 JSON 直接传递给 `packages/page/src/validate.ts` 的 `validatePage`；
   - 若出现错误（如 `E_BLOCK_UNKNOWN`, `E_PROPS_INVALID`），自动将错误诊断注入重试轮次进行修复，直到通过校验；
   - 输出至 `content/pages/<id>/page.json` 并调用 `check-pages`。

---

## 4. 任务分解与执行节奏

- **Task 1**: 一级页骨架模板 `PrimaryTemplate`
- **Task 2**: 分类页楼层与 `category` 页面配置
- **Task 3**: 购物车页楼层与 `cart` 页面配置
- **Task 4**: 「我的」页楼层与 `profile` 页面配置
- **Task 5**: 提单与订单页面配置及关键楼层（`checkout`, `order-detail`）
- **Task 6**: AI 页面生成核心模块与 CLI 命令行工具（`pnpm page:generate`）
- **Task 7**: 单文件 HTML 导出全页面验证（所有页面单文件预算 ≤ 2048 KB）
- **Task 8**: 阶段 5 终审、全量 7 门禁回归与验收归档
