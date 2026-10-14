# ddmc-ds · 叮咚设计系统

以代码为唯一标准的叮咚移动端设计系统：设计变量 → 组件（基础 + 业务）→ 页面与交互，并回写 Figma。

- 参与贡献（分工、流程、谁拍板）：`CONTRIBUTING.md`；AI 改仓库时遵守的规则：`AGENTS.md`（Claude Code 经 `CLAUDE.md` 读到）
- 总体架构方案：`docs/superpowers/specs/2026-09-24-ds-architecture-design.md`
- 命名规范：`docs/conventions/naming.md`
- Figma 变量回写操作说明（面向设计负责人）：`docs/guides/figma-writeback.md`
- 当前状态：阶段 0–3 已完成（阶段 0 的真实普查仍待 Figma 令牌）。阶段 4–5 复验收不通过（2026-09-30）后由 Claude Code 接手（分支 `fix/phase45-takeover`，计划 `docs/superpowers/plans/2026-09-30-phase4-5-takeover.md`）；**接手修复完成（2026-10-08），待设计负责人验收**：验收记录 `docs/superpowers/reports/2026-10-08-phase4-5-takeover-acceptance.md`。交接状态以 `docs/handoff/STATUS.md` 为准（STATUS 的变更提案待批准）。
  - 阶段 3「基础组件」验收记录：`docs/superpowers/reports/2026-09-28-phase3-acceptance.md`；
  - 阶段 4、5 的原验收记录（`docs/superpowers/reports/2026-09-29-phase4-acceptance.md`、`2026-09-29-phase5-acceptance.md`）已加勘误，事实以修复波记录 `2026-09-29-phase4-5-fix-wave.md`（含接手时的勘误）与复验收报告 `2026-09-30-phase4-5-reacceptance.md` 为准；
  - 单文件 HTML 导出预算 2.2 MB（设计负责人 2026-09-30 决定 D-5，原为 2 MB）；
  - 组件暗黑模式（计划 `docs/superpowers/plans/2026-10-09-dark-mode.md`）：全部组件、7 个页面、文档站预览与导出都支持暗黑模式；**夜间取值里推不出的、与设计稿不一致的部分待设计负责人认可**，见下方「暗黑模式」一节与验收记录 `docs/superpowers/reports/2026-10-13-dark-mode-acceptance.md`；
  - 接手终验（含整体评审修复波，干净检出 `388aee8`，命令原始输出在 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t16-final/gates/`）：216 个测试文件、7,126 个用例全部通过；设计变量 909 个（2026-10-09 按现状重新数：`packages/tokens/dist/tokens.json` 里 `tokens` 数组的条目总数，含组件值 470、语义值 215、原始值 138、app 层 86；`388aee8` 当时是 896 个），代理普查覆盖率 99.5%（1810/1819）；ui 35、biz 14、楼层与骨架 46（楼层 43、骨架 3）、页面 7；7 个导出页 613 KB（提单）～ 2212 KB（首页），预算 2253 KB。

## 核心组件与楼层清单

ui 层 35 个基础组件，biz 层 14 个业务组件，blocks 层 46 个楼层与模板，7 个完整业务页面配置。

**ui 层 stable（21）**：徽标 Badge、购物车按钮 CartButton、弹窗 Dialog、疯抢价标签 FrenzyPriceTag、输入框 Input、键盘 Keyboard、定位 LocationBar、菜单 Menu、通知条 NoticeBar、页内提示 Notification、价格文字标签 PriceTextTag、商品图标签 ProductImageTag、加减号 QuantityControl、分段筛选器 SegmentedFilter、选择按钮 SelectButton、步进器 Stepper、开关 Switch、底部导航 TabBar、选项卡 Tabs、标签 Tag、多行输入 TextArea。

**biz 层（14）**：加购栏 AddToCartBar、优惠券卡片 CouponCard、心智腰封 MindBelt、价格 Price、会员角标 MemberBadge、成分角标 IngredientBadge、搜索栏 SearchBar、金刚区 IconGrid、商品卡片 ProductCard、今日疯抢 TodayFrenzy、叮咚特色 DingdongFeatures、商品信息列表 ProductInfoList、分隔标题 DividerTitle、模块标题 ModuleTitle。

**blocks 核心楼层与模板（46）**（以下名单与 `dist-manifest/blocks.json` 一致，可用
`pnpm manifest` 复核；阶段 4–5 修复波记录 §6 更正了此前 README 里 8 个并不存在的楼层名）：
- 页面模板（3）：一级页模板 PrimaryTemplate、二级页模板 SecondaryTemplate、半屏面板模板 SheetTemplate；
- 商品详情楼层（14）：ProductGallery、ProductSummary、PromoBar、ServiceBar、BottomActionBar、PriceEstimate、PromoActivities、CouponList、ReviewArea、Faq、QualityTraceability、SoulRecipe、IngredientNutrition、RichTextDetail；
- 首页楼层（6）：HomeHeader、HomeBanner、HomeIconGrid、HomeTodayFrenzy、HomeFeatures、ProductWaterfall；
- 分类页楼层（2）：CategoryHeader、CategoryView；
- 购物车楼层（3）：CartHeader、CartItemGroup、CartSettleBar；
- 「我的」页楼层（5）：ProfileHeader、ProfileBenefitBar、ProfileOrderBelt、ProfileAdRow、ProfileServiceGrid（接手 T9 拆出权益栏与广告位）；
- 履约与订单楼层（13）：PageNotice、CheckoutAddressDelivery、CheckoutMemberCard、CheckoutPriceDetail、CheckoutPayBar、OrderStatusHeader、OrderActionBar、OrderRiderPanel、OrderInfoRows、OrderRewardEntry、AdSlot、OrderItem、OrderItemCorridor（接手 T12 按 Figma 提单页帧新建 PageNotice、CheckoutMemberCard、CheckoutPriceDetail；接手 T13 按 Figma 订单详情帧新建 OrderStatusHeader、OrderRiderPanel、OrderInfoRows、OrderRewardEntry、AdSlot，并按 Q8 删除没有设计来源的 OrderTimeline）。

**核心业务页面（7）**：首页 `home`、分类页 `category`、购物车页 `cart`、「我的」个人中心 `profile`、商品详情页 `product-detail`、结算提单页 `checkout`、订单详情页 `order-detail`。

**draft（14，`rules.md`「## 组件状态：draft」小节写明原因）**：按钮 Button、列表行 Cell、横条 HomeIndicator、图标 Icon、图片查看器 ImageViewer、无限滚动 InfiniteScroll、标题栏 NavBar、可按压容器 Pressable、半屏面板 Sheet、超椭圆 Squircle、状态栏 StatusBar、轮播 Swiper、标题前标签 TitleTag、轻提示 Toast。其中 Swiper/ImageViewer/InfiniteScroll 是阶段 4 新增但视觉证据不足/含未核实推断，其余 11 个是阶段 1 遗留（缺逐项对照的证据表，不是阶段 4/5 引入的回归）。

## 文档站

`apps/docs`（Vite + React Router），版式照 HeroUI 文档站，颜色和字体用叮咚设计变量。这一版在分支 `docs/heroui-shell` 上完成，已合并到 main：方案 `docs/superpowers/specs/2026-09-29-docs-heroui-shell-design.md`，验收记录 `docs/superpowers/reports/2026-09-29-docs-heroui-shell-acceptance.md`（含与 HeroUI 的并排截图、已知差异、设计负责人的决定与落实，§9 是 2026-09-30 起的跟进轮，§10 是待设计负责人认可的事项）。跟进轮的计划是 `docs/superpowers/plans/2026-09-30-docs-heroui-followups.md`。

- **栏目**（顶部第二行的标签）：
  - 设计变量：各类别的取值，外加「普查与覆盖」（「组件值」页 2026-10-09 舍弃，组件值见各组件页的「设计变量」一节与使用规则，旧地址跳到组件总览）；
  - 组件：总览（缩略图是 `pnpm docs:thumbnails` 按 3 倍像素、透明背景生成的第一个示例，组件在卡片里居中）和 95 个组件、楼层、骨架的详情页（基础组件 35、业务组件 14、楼层 43、骨架 3，即 ui、biz、blocks 三个包 `contracts` 的条目数，与文档站导航索引同源；用法、示例、使用规则、API 参考、设计变量，可「复制为 Markdown」贴给 AI）；
  - 页面：总览（缩小的实时预览）和 7 个页面的预览；
  - 指南：`docs/guides/` 下的 5 篇（快速上手、设计变量怎么用、写页面配置、暗黑模式、Figma 变量回写操作说明）；
  - 覆盖率（`/coverage`，单页栏目，排在栏目标签最后）：设计变量覆盖率看板，读最新一份覆盖率报告（`pnpm tokens:coverage` 写进普查目录的 `coverage.json`）与 `governance/decisions/*.json` 里已接受的例外——普查里出现的取值有多少已被覆盖（命中或归并到设计变量、落在已登记的例外上都算）：总体、按覆盖来源（语义变量、阶段 1 与阶段 2 的组件层变量、已登记例外）、按类别，再列出未覆盖的取值与已登记的例外；还没有覆盖率报告时，提示先普查（`pnpm census proxy`）再运行 `pnpm tokens:coverage`。页面和路由来自阶段 4–5 修复波（Task 5.5）。
- **外壳**：⌘K / Ctrl+K 全站搜索（组件、楼层与骨架、设计变量、页面、指南；中文名、英文名、设计变量路径里的命中都高亮）；深浅色图标分段切换（太阳 / 月亮 / 显示器，可访问名称是「浅色 / 深色 / 跟随系统」；组件暗黑模式起组件示例与页面预览的 iframe 跟着外壳的选择变深浅，选跟随系统时预览自己跟随系统，设备框的画布与舞台同色、也随主题变，见下方「暗黑模式」一节）；左侧目录随栏目变化；右侧本页目录（很长时跟着当前项滚动）；窄于 1024 时左侧目录收进抽屉，窄于 640（手机）时顶部栏与正文收紧、搜索框只留图标；每个页面有自己的浏览器标题。
- **图标**：外壳与页面上的图标对齐 HeroUI 文档站，用 `lucide-react`（ISC）与 `@gravity-ui/icons`（MIT），只装在 `apps/docs`，按名字引入、只打包用到的；设计系统组件（`packages/*`）的图标仍走 ui 的 `<Icon>`。
- **中文字号**：文档站文字（`docs.text.*`）里的汉字与全角标点比英文小一级（正文 16 → 14、一级标题 28 → 25……），英文、数字、代码不变；`@font-face` 别名由设计变量在构建期生成（`docs.font.cjk-*`，说明见 `apps/docs/README.md` 与 `packages/tokens/README.md`）。
- **锚点**：点右侧本页目录用路由把 `#标题` 写进地址栏（不新增历史记录）；二、三级标题带 `#` 锚点链接（悬停或键盘聚焦时显示）；标题 id 按标题文字生成，同一页重名依次加 `-2`、`-3`，所以 1280 以下看不到本页目录时 `#标题` 深链接也能跳。指南里的站内链接走路由，不整页刷新。
- **代码语法高亮**：Shiki（细粒度引入，tsx、json、shellscript 三种语法，`ts` 借 tsx，`bash`/`sh`/`shell` 是 shellscript），配色走 `docs.color.code-*` 设计变量，深浅色随主题；示例代码、指南和使用规则里的围栏代码同一套，只在第一次出现代码的页面按需加载（不进首屏）；认不出的语言显示纯文本，复制按钮复制的是原文。
- **第三方许可声明**：`pnpm docs:build` 生成 `dist/third-party-notices.txt`（产物里带着的第三方包的名称、版本、许可证与随包的许可证原文，从构建的模块图算出来），每页页脚有链接；开发服务器不生成。
- **写指南的注意事项**：见 `apps/docs/README.md` 的「写指南」——GFM 里删除线只认双波浪线，`.md` 指南不支持原始 HTML（要用就写 `.mdx`），标题 id 的生成规则。
- **按需加载的边界**：首屏只有外壳（导航、搜索框、深浅色切换）和构建期生成的轻量索引（组件名、页面标题、指南标题）。搜索索引、指南正文、示例代码、楼层用法片段、图标、组件实现、全部 mock 与页面配置都按需加载。`apps/docs/test/build-lazy.test.ts` 用字节预算和结构断言守着这条边界：预算数字不要改，超了先查是什么混进了首屏。

## 暗黑模式

全部组件（基础组件、业务组件、楼层、骨架）、7 个页面、文档站预览与单文件导出都支持暗黑模式，配色按设计负责人给的 Figma「暗黑模式」文件里的配色方案。
使用方法与写新组件的规则见指南 `docs/guides/dark-mode.md`（文档站「指南」栏目的「暗黑模式」），设计变量层的细节见 `packages/tokens/README.md`「暗色模式」一节，
全部任务的门禁与待设计负责人认可的清单见验收记录 `docs/superpowers/reports/2026-10-13-dark-mode-acceptance.md`。

- **开启**：页面根节点（或任意容器）写 `data-theme="dark"`；不写就跟随系统；写 `data-theme="light"` 时系统是深色也用浅色。嵌套时离得最近的 `data-theme` 说了算。
  组件只引用 CSS 变量，不判断主题，也不需要 React 上下文。
- **页面**：`PageView` 的 `theme` 参数（`'light'`/`'dark'`）写到页面根节点；页面配置（`page.json`）不加主题字段。页面骨架在暗黑模式下统一叠一层 16% 黑蒙层，
  背景图叠 60% 黑，内容图片（商品图、banner、广告位）不压暗。
- **文档站与导出**：文档站的组件与页面预览跟着外壳的深浅色切换；导出页面默认跟随系统，查看器工具条的「主题」下拉可以切换浅色、深色。
  页面预览（文档站页面详情、页面总览卡片、导出查看器）装在手机外壳里（设计负责人 2026-10-13 加，2026-10-14 改为 iPhone 16 Pro 外观、去掉顶部的灵动岛，
  `@ddmc-ds/ui/device-shell`），机身两个主题都是黑色，外壳里页面状态栏自己画的灵动岛胶囊隐藏（保留占位）；组件预览不加外壳。
  导出查看器在窄于 `viewer.breakpoint-device-shell`（456）的视口里（在手机上打开）不画外壳，只显示设备容器。
- **截图基准**：每个示例浅色、暗色各一张（各 287 张，暗色的文件名多一个 `-dark`），另有 7 个页面的整页暗色基准；暗黑模式之前已有的 286 张浅色基准一张没变（多的一张是横条「跟随页面主题」这个新示例的）。
  组件总览的缩略图深浅各一套，`pnpm docs:thumbnails` 一起生成。
- **待确认**：夜间取值都登记成设计变量、标暂定。推不出的、设计稿之间说法不一的（如遮罩是 50% 还是夜间稿的 60%）列在治理阶段 6 的
  `tokens.darkPalette`、`tokens.darkDerived` 两项（`pnpm governance list --phase 6`），等设计负责人认可；改值只改设计变量，不改组件代码。
  设计负责人 2026-10-14 已定三处：分割线夜间取 `#515151`、金色标签描边取夜间稿的 `#7B5A1F`、会员文字夜间对比度不低于 4.5:1（见 `docs/guides/dark-mode.md`）。

## 常用命令

```bash
pnpm install
pnpm gates                  # 门禁全套（约 3 分钟）：提合并请求前本地跑通，CI 跑的是同一份（tools/ci/gates.mjs）
pnpm images:optimize <文件或目录>   # 把超标的位图压到合规（单张 ≤ 500 KB、照片存 JPEG、宽 ≤ 1200px），并改好 content/ 里的引用
pnpm test                   # 全部包的单元/交互测试
pnpm typecheck               # 全部包的类型检查
pnpm census pages           # 列出 Figma 来源文件的页面
pnpm census run             # 执行普查，输出到 governance/census/<日期>/
pnpm census proxy           # 离线代理普查：数据只来自 census/proxy/dc/（Figma 设计上下文），不需要
                             #   Figma 令牌，输出到 governance/census/<日期>-proxy/（令牌到位前的过渡方案，见方案 §2）
pnpm governance check       # 查看当前阶段还有哪些待确认项（默认阶段 0，加 --phase 1…6 查看其它阶段，阶段 6 是组件暗黑模式；有待确认项时以非 0 退出，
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
pnpm export <页面 id>        # 把指定页面打包成单文件 HTML（体积超过 2.2 MB 会导出失败并列出占用）；不带 id 导出全部页面
                             #   每页旁边另有 <id>.third-party-notices.txt（第三方许可声明），目录页 index.html 列出了它们
pnpm docs:dev               # 本地启动文档站（设计变量、组件、页面、指南、覆盖率，见上文「文档站」）
pnpm docs:build             # 构建文档站静态产物
pnpm docs:thumbnails        # 重新生成组件总览的缩略图（浅色、暗色两套；只在 macOS 上生成，见 apps/docs/README.md）
```

真实（REST）普查需要 Figma 令牌：复制 `.env.example` 为 `.env.local` 并填写（需 Dev 或 Full 席位）；令牌到位前可以用 `pnpm census proxy` 做离线代理普查。
