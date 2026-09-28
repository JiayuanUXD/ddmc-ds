# 阶段 4 · 业务组件与楼层 · 设计方案

> 日期：2026-09-28 ｜ 版本：v1 ｜ 状态：设计负责人已授权执行方自行决策（「接手后，完成剩余阶段的所有任务，遇到决策以你的建议为准」）
> 上位方案：`docs/superpowers/specs/2026-09-24-ds-architecture-design.md`（总体方案）§5、§6、§9 阶段 4
> 前序文档：阶段 3 验收记录 `docs/superpowers/reports/2026-09-28-phase3-acceptance.md`；交接文档 `docs/handoff/2026-09-28-antigravity-handoff.md`；状态文件 `docs/handoff/STATUS.md`（已 READY）
> 执行架构：由 Antigravity 主控，严格执行 Subagent-Driven Development（子代理独立实现 + 专职审查子代理双重把关）

---

## 1. 目标与验收

**目标**（总体方案 §9 阶段 4）：
构建业务组件（`packages/biz`）与楼层/骨架（`packages/blocks`），**只依赖基础组件（`packages/ui`）和设计变量（`packages/tokens`）**。完成商详页全量楼层补齐与首页核心楼层搭建，打通楼层与骨架的事件流与页面动作模型，为阶段 5（页面与 AI 生成）提供完备的装配积木。

**验收标准**：
1. **分层严格性**：`packages/biz` 和 `packages/blocks` 绝对不直接引入 `antd-mobile`，所有底层交互与视觉控件均由 `packages/ui` 提供。结构测试（`tools/structure`）全绿。
2. **零写死数值**：新增组件与楼层中不得出现颜色字面量、硬编码尺寸、裸 Tailwind 类名，`pnpm lint:tokens` 强制关卡通过。
3. **四个完备文件**：新增的每个业务组件与楼层均具备 4 样东西（实现 `.tsx`、契约 `.contract.ts`、文档与对照表 `rules.md`、示例 `.demos.tsx`），并在各自包的 `index.ts` 与 `contracts.ts` 中完成节点安全导出。
4. **视觉与 ddds 1:1 对照**：每个业务组件与楼层均以 `~/App/ddds` 对应源码为素材，在 `rules.md` 与任务报告中提供精确到文件与行号的逐项对照表。
5. **契约与 API 规范**：严格遵循 `packages/ui/CONVENTIONS.md` 与契约 v2 规范：
   - 回调命名遵循 `onPress` / `onChange` 等；
   - 回调载荷均为单个对象（无位置参数）；
   - 禁用态统一使用 `disabled: boolean`；
   - 触控热区使用 `hit-area-min` 等工具类，禁止可聚焦无响应控件。
6. **自动化回归守卫**：
   - 单测与浏览器集成测试（点击、交互、状态切换）全覆盖；
   - 示例自动纳入 1:1 截图基准（375×812 视口）；
7. **全量关卡验证通过**：
   - `pnpm -r run typecheck`
   - `pnpm -r run test`
   - `pnpm lint:tokens`
   - `pnpm check:pages`
   - `pnpm manifest`
   - `pnpm export product-detail`（单文件预算仍在 2 MB 内）
   - `pnpm docs:build`

---

## 2. 业务组件清单（`packages/biz`）

业务组件是在 `ui` 基础组件之上，具有具体电商业务语义、聚合了多种基础状态的复合组件。

| 序号 | 组件（ddds 中文名） | 英文标识（kebab / Pascal） | 依赖的基础组件 | 预登记变量组 / 取值来源 | 说明 |
|---|---|---|---|---|---|
| 1 | 商品卡片 | `product-card` / `ProductCard` | `Tag`, `Badge`, `Price`, `CartButton`, `Pressable` | `product-card.*`（清理 plannedComponent） | 电商最核心资产；含单列、双列瀑布流卡片形态；含缺货遮罩 `#FFFFFF@0.5` 解决（P3-R9 遗留） |
| 2 | 搜索栏 | `search-bar` / `SearchBar` | `Input`, `Icon`, `Pressable` | `search-bar.*` / `color.bg.*` | 首页与搜索页顶部核心业务入口，含扫码、语音、占位滚动文字 |
| 3 | 商品信息列表 | `product-info-list` / `ProductInfoList` | `Cell`, `Tag`, `Pressable` | 语义变量 `color.text.*`, `spacing.*` | 商详参数列表（产地、保质期、贮藏等） |
| 4 | 配料标识 | `ingredient-badge` / `IngredientBadge` | `Badge`, `Icon` | `ingredient-badge.*`（清理 plannedComponent） | 清洁标签、有机认证等视觉标签 |
| 5 | 分隔标题 | `divider-title` / `DividerTitle` | `Icon`, `Text` | 语义变量 `color.line.*`, `color.text.*` | 楼层间分隔标题（如“猜你喜欢”、“为你推荐”） |
| 6 | 今日疯抢 | `today-frenzy` / `TodayFrenzy` | `FrenzyPriceTag`, `ProductCard`, `Badge` | `today-frenzy.*`（清理 plannedComponent） | 首页时段抢购横滑模块，含时钟与倒计时 |
| 7 | 金刚位 | `icon-grid` / `IconGrid` | `Icon`, `Badge`, `Pressable` | `icon-grid.*`（清理 plannedComponent） | 首页 10 宫格业务金刚位入口 |
| 8 | 叮咚特色 | `dingdong-features` / `DingdongFeatures` | `Pressable`, `Tag` | `dingdong-features.*`（清理 plannedComponent） | 叮咚王牌频道心智聚合展示 |
| 9 | 模块标题 | `module-title` / `ModuleTitle` | `Icon`, `Pressable`, `Badge` | 语义变量 `font.*`, `spacing.*` | 首页各运营楼层标题，带主副标与“查看全部”跳转 |
| 10 | 会员标识 | `member-badge` / `MemberBadge` | `Badge`, `Tag`, `Icon` | `member-badge.*`（清理 plannedComponent） | 绿卡会员、黑卡会员等级与专享优惠标识 |

---

## 3. 楼层与骨架清单（`packages/blocks`）

楼层通过 `defineBlock` 声明，事件在契约中定义带有类型 schema 的 `payload`，内部通过 `ctx.handler(event)` 转发。

### 3.1 商详页全量补充楼层
商详页现有楼层：`product-gallery`、`product-summary`、`promo-bar`、`service-bar`、`bottom-action-bar`、`coupon-list`、`price-estimate`、`promo-activities`。
阶段 4 补充楼层：
1. **评价区（`review-area` / `ReviewArea`）**：
   - 依赖：`Cell`, `Tag`, `ProductImageTag`, `Avatar` (ui / biz)；
   - 对应预登记变量：`review-area.*`；
   - 功能：好评率、标签切片、精选评价卡片、买家秀缩略图。
2. **常见问题（`faq` / `Faq`）**：
   - 依赖：`Cell`, `Icon`；
   - 对应预登记变量：`faq.*`；
   - 功能：Q&A 折叠与展开展示。
3. **品控溯源（`quality-traceability` / `QualityTraceability`）**：
   - 依赖：`Cell`, `Badge`, `Icon`；
   - 对应预登记变量：`quality-traceability.*`；
   - 功能：检验检疫报告、批次溯源证书。
4. **灵魂菜谱（`soul-recipe` / `SoulRecipe`）**：
   - 依赖：`Pressable`, `Tag`, `ProductCard`；
   - 对应预登记变量：`soul-recipe.*`；
   - 功能：相关菜谱推荐与关联食材一键加购。
5. **配料营养（`ingredient-nutrition` / `IngredientNutrition`）**：
   - 依赖：`IngredientBadge`, `Cell`；
   - 对应预登记变量：`ingredient-nutrition.*`；
   - 功能：营养成分表、过敏原提示。
6. **图文详情（`rich-text-detail` / `RichTextDetail`）**：
   - 依赖：图片缩放、长图切片；
   - 功能：商品详情长图展示与懒加载占位。

### 3.2 首页核心楼层
1. **首页顶部导航与定位搜索（`home-header` / `HomeHeader`）**：
   - 依赖：`LocationBar`, `SearchBar`, `Pressable`；
   - 对应预登记变量：`home-hero-info.*`；
   - 动作：定位切换事件、搜索框点击跳转。
2. **首页轮播广告（`home-banner` / `HomeBanner`）**：
   - 依赖：`Swiper`, `Pressable`；
   - 功能：运营活动轮播大图，支持自动切换与点击跳转。
3. **首页金刚位楼层（`home-icon-grid` / `HomeIconGrid`）**：
   - 依赖：`IconGrid`；
   - 功能：双行 10 宫格导航联动。
4. **今日疯抢楼层（`home-today-frenzy` / `HomeTodayFrenzy`）**：
   - 依赖：`TodayFrenzy`, `ModuleTitle`；
   - 功能：秒杀时段切换、横滑商品列表。
5. **叮咚特色楼层（`home-features` / `HomeFeatures`）**：
   - 依赖：`DingdongFeatures`, `ModuleTitle`；
   - 功能：多网格特色频道矩阵。
6. **推荐瀑布流楼层（`product-waterfall` / `ProductWaterfall`）**：
   - 依赖：`ProductCard`, `DividerTitle`, `InfiniteScroll`；
   - 功能：双列错落瀑布流，触底加载更多。

---

## 4. 骨架与页面模型增强（`packages/page`）

解决阶段 1~3 遗留的页面模型能力：
1. **骨架级事件动作机制**：
   - 标题栏右侧的搜索、分享、购物车图标点击动作，支持在 `page.json` 中绑定到 `$event` 与动作流；
   - 浮层开关支持优雅退出动画。
2. **楼层显隐与条件渲染**：
   - 楼层支持配置 `visible: boolean | { "$var": "showBlock" }`，通过运行时状态机实现按需显隐。
3. **商详主图锚点联动**：
   - 主图 Swiper 切换与视频/图片锚点指示器联动。

---

## 5. 设计变量与治理维护

1. **清理 `plannedComponent` 标注**：
   - 落地对应业务组件与楼层时，立即从 `packages/tokens/src/component/*.json` 中移除 `$extensions["com.ddmc"].plannedComponent` 字段；
   - 验证 kebab 名称与组件目录名严格一致。
2. **解决缺货公告遮罩（P3-R9 残留）**：
   - 将 `#FFFFFF@0.5` 正式登记为 `product-card.out-of-stock-mask`（label: "商品卡片·缺货公告遮罩"），清除 `exception.insufficient-attribution-evidence` 残留。
3. **更新代理普查映射（`census/proxy/config.json`）**：
   - 在 `componentMap` 中补全所有落地组件的映射关系，保持守卫测试（`structure`）全绿。

---

## 6. 阶段 4 关键预设决定（主会话代为决定）

| 编号 | 决定内容 | 理由 | 代价（如何推翻） |
|---|---|---|---|
| P4-R1 | 业务组件全部使用原子组合，绝不封装第三方库 | 业务层直接面向叮咚买菜专属业务逻辑，只有组合基础 ui 才能保证视觉 1:1 与跨端一致 | 若需接入重型第三方业务 SDK，可在 `packages/biz` 中单独增加封装并更新结构测试白名单 |
| P4-R2 | 瀑布流采用纯 CSS 列布局 + 预加载高度平滑渲染 | 移动端性能最优，无需引入繁重的 JS 计算虚拟化流 | 若必须严格支持多列动态高度平衡重排，可演进为基于 ResizeObserver 的轻量调度器 |
| P4-R3 | 缺货遮罩独立登记为 `product-card.out-of-stock-mask` | P3-R9 证明该节点属于商品卡本身，非购物车按钮所有，消除残留异常项 | 修改 `product-card.json` 取值并跑 `pnpm tokens:build` |
| P4-R4 | 楼层显隐接入页面级 `vars` 响应式状态 | 契合单页多状态原则（D4），使原型支持多分支条件展示演示 | 在页面 schema 中关闭该能力 |

---

## 7. 实施批次划分（计划路线）

* **Batch A：设计变量与基础业务原子组件**
  - 变量清理（plannedComponent 梳理）、`ProductCard`（含缺货遮罩）、`IngredientBadge`、`MemberBadge`、`DividerTitle`、`ModuleTitle`
* **Batch B：首页与商详关键业务组件**
  - `SearchBar`、`IconGrid`、`TodayFrenzy`、`DingdongFeatures`、`ProductInfoList`
* **Batch C：商详页全量补充楼层**
  - `ReviewArea`、`Faq`、`QualityTraceability`、`SoulRecipe`、`IngredientNutrition`、`RichTextDetail`，商详 `page.json` 全量配置扩充
* **Batch D：首页骨架与核心楼层**
  - `HomeHeader`、`HomeBanner`、`HomeIconGrid`、`HomeTodayFrenzy`、`HomeFeatures`、`ProductWaterfall`，创建首页页面配置 `content/pages/home/page.json`
* **Batch E：页面模型增强、全链路验证与收尾**
  - 骨架事件流打通、单文件导出（`pnpm export home`）、阶段 4 验收记录、更新路线图与待确认项
