# ddmc-ds · 叮咚设计系统

以代码为唯一标准的叮咚移动端设计系统：设计变量 → 组件（基础 + 业务）→ 页面与交互，并回写 Figma。

- 总体架构方案：`docs/superpowers/specs/2026-09-24-ds-architecture-design.md`
- 命名规范：`docs/conventions/naming.md`
- Figma 变量回写操作说明（面向设计负责人）：`docs/guides/figma-writeback.md`
- 当前状态：**阶段 0–5 已完成（阶段 0 的真实普查仍待 Figma 令牌）**。由 Antigravity 接手自主推进闭环。
  - 阶段 3「基础组件」完成（验收记录 `docs/superpowers/reports/2026-09-28-phase3-acceptance.md`）；
  - 阶段 4「业务组件与楼层」完成（验收记录 `docs/superpowers/reports/2026-09-29-phase4-acceptance.md`）；
  - 阶段 5「页面与 AI 生成」已于 2026-09-29 完成（验收记录 `docs/superpowers/reports/2026-09-29-phase5-acceptance.md`）：
    - blocks 层新增一级页骨架模板 `PrimaryTemplate` 与 12 个业务楼层，共计 34 个楼层与模板；
    - 落地 7 大核心业务页面（`home`、`category`、`cart`、`profile`、`product-detail`、`checkout`、`order-detail`）；
    - 搭建 AI 页面配置生成链路与命令行工具（`pnpm page:generate`），内置自愈修复循环；
    - 单文件 HTML 导出全量覆盖 7 个页面，单文件体积 527 KB ~ 772 KB（严格控制在 2048 KB 预算内）；
    - 4376 个测试用例全绿，754 个设计变量，零写死数值。

## 核心组件与楼层清单

ui 层 35 个基础组件，biz 层 14 个业务组件，blocks 层 34 个楼层与模板，7 个完整业务页面配置。

**ui 层 stable（21）**：徽标 Badge、购物车按钮 CartButton、弹窗 Dialog、疯抢价标签 FrenzyPriceTag、输入框 Input、键盘 Keyboard、定位 LocationBar、菜单 Menu、通知条 NoticeBar、页内提示 Notification、价格文字标签 PriceTextTag、商品图标签 ProductImageTag、加减号 QuantityControl、分段筛选器 SegmentedFilter、选择按钮 SelectButton、步进器 Stepper、开关 Switch、底部导航 TabBar、选项卡 Tabs、标签 Tag、多行输入 TextArea。

**biz 层（14）**：加购栏 AddToCartBar、优惠券卡片 CouponCard、心智腰封 MindBelt、价格 Price、会员角标 MemberBadge、成分角标 IngredientBadge、搜索栏 SearchBar、金刚区 IconGrid、商品卡片 ProductCard、今日疯抢 TodayFrenzy、叮咚特色 DingdongFeatures、商品信息列表 ProductInfoList、分隔标题 DividerTitle、模块标题 ModuleTitle。

**blocks 核心楼层与模板（34）**（以下名单与 `dist-manifest/blocks.json` 一致，可用
`pnpm manifest` 复核；阶段 4–5 修复波记录 §6 更正了此前 README 里 8 个并不存在的楼层名）：
- 页面模板（3）：一级页模板 PrimaryTemplate、二级页模板 SecondaryTemplate、半屏面板模板 SheetTemplate；
- 商品详情楼层（14）：ProductGallery、ProductSummary、PromoBar、ServiceBar、BottomActionBar、PriceEstimate、PromoActivities、CouponList、ReviewArea、Faq、QualityTraceability、SoulRecipe、IngredientNutrition、RichTextDetail；
- 首页楼层（6）：HomeHeader、HomeBanner、HomeIconGrid、HomeTodayFrenzy、HomeFeatures、ProductWaterfall；
- 分类页楼层（2）：CategoryHeader、CategoryView；
- 购物车楼层（3）：CartHeader、CartItemGroup、CartSettleBar；
- 「我的」页楼层（3）：ProfileHeader、ProfileOrderBelt、ProfileServiceGrid；
- 履约与订单楼层（3）：CheckoutAddressDelivery、CheckoutPayBar、OrderTimeline。

**核心业务页面（7）**：首页 `home`、分类页 `category`、购物车页 `cart`、「我的」个人中心 `profile`、商品详情页 `product-detail`、结算提单页 `checkout`、订单详情页 `order-detail`。

**draft（14，`rules.md`「## 组件状态：draft」小节写明原因）**：按钮 Button、列表行 Cell、横条 HomeIndicator、图标 Icon、图片查看器 ImageViewer、无限滚动 InfiniteScroll、标题栏 NavBar、可按压容器 Pressable、半屏面板 Sheet、超椭圆 Squircle、状态栏 StatusBar、轮播 Swiper、标题前标签 TitleTag、轻提示 Toast。其中 Swiper/ImageViewer/InfiniteScroll 是阶段 4 新增但视觉证据不足/含未核实推断，其余 11 个是阶段 1 遗留（缺与 ddds 逐项对照的证据表，不是阶段 4/5 引入的回归）。

## 常用命令

```bash
pnpm install
pnpm test                   # 全部包的单元/交互测试
pnpm typecheck               # 全部包的类型检查
pnpm census pages           # 列出 Figma 来源文件的页面
pnpm census run             # 执行普查，输出到 governance/census/<日期>/
pnpm census proxy           # 离线代理普查：数据来自 census/proxy/（Figma 设计上下文 + 旧仓库 ddds 源码），不需要
                             #   Figma 令牌，输出到 governance/census/<日期>-proxy/（令牌到位前的过渡方案，见方案 §2）
pnpm governance check       # 查看当前阶段还有哪些待确认项（默认阶段 0，加 --phase 1/2/3 查看其它阶段；有待确认项时以非 0 退出，
                             #   末尾的 `undefined` 与 ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL 两行是 pnpm --filter exec 自己的输出，不是报错）
pnpm lint:tokens            # 检查写死的颜色、长度、Tailwind 任意值（覆盖 packages/*/src、apps/*/src）
pnpm tokens:build           # 用 Style Dictionary 从设计变量源文件生成 CSS 变量、Tailwind 主题、清单与 Figma 回写文件
pnpm tokens:coverage        # 设计变量覆盖率：比对普查取值与设计变量清单，按类别给出覆盖率，写 coverage.json/
                             #   coverage.md 到普查目录里（--census <目录名> 指定普查目录，默认取最新的一个）
pnpm tokens:migrate         # 把已弃用变量的用法（Tailwind 工具类、vars.* 属性访问）批量改写成替代变量
pnpm tokens:compare-figma <文件…>   # 核对设计变量与 Figma 导出的变量是否一致：可传一份或多份导出文件（嵌套
                             #   DTCG／Tokens Studio 原生／扁平映射，自动识别），输出缺失/多余/取值不同/别名不同
                             #   四类中文报告
pnpm page:generate <意图>    # AI 页面配置生成命令行：基于自然语言意图组装契约与楼层，内置自愈修复（-w 保存到 content/pages/<id>/）
pnpm check:pages            # 校验 content/pages/ 下的页面配置：结构与页面 id、四种引用（$mock/$asset/$var/$event）、
                             #   props 是否符合楼层/骨架契约、页面变量的声明类型、事件绑定与动作/状态目标、契约自带的
                             #   页面级规则（完整错误编号见 packages/page/README.md「错误编号」一节）
pnpm manifest               # 生成 dist-manifest/{tokens,components,blocks,pages}.json，供文档站使用——
                             #   不参与 check:pages 的校验，两者各自独立读取契约与页面内容，互不依赖
pnpm export <页面 id>        # 把指定页面打包成单文件 HTML（体积超过 2 MB 会导出失败并列出占用）
pnpm docs:dev               # 本地启动最小文档站（设计变量、组件、楼层、页面预览、普查与覆盖）
pnpm docs:build             # 构建文档站静态产物
```

真实（REST）普查需要 Figma 令牌：复制 `.env.example` 为 `.env.local` 并填写（需 Dev 或 Full 席位）；令牌到位前可以用 `pnpm census proxy` 做离线代理普查。
