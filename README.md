# ddmc-ds · 叮咚设计系统

以代码为唯一标准的叮咚移动端设计系统：设计变量 → 组件（基础 + 业务）→ 页面与交互，并回写 Figma。

- 总体架构方案：`docs/superpowers/specs/2026-09-24-ds-architecture-design.md`
- 命名规范：`docs/conventions/naming.md`
- Figma 变量回写操作说明（面向设计负责人）：`docs/guides/figma-writeback.md`
- 当前阶段：**阶段 3「基础组件」验收中，非完成**（方案：`docs/superpowers/specs/2026-09-27-phase3-ui-components-design.md`；验收记录：`docs/superpowers/reports/2026-09-28-phase3-acceptance.md`）。
  ui 层新增 20 个组件、契约从 v1 一次性迁移到 v2（事件带载荷、状态带中文名、回调与 props 分离、新增 `source`/如实标注的 `status` 字段）、工具改进（未知 Tailwind 类名检查 `TL_UNKNOWN`、清单改按契约 `source` 扫描、覆盖率归属改进）。ui 层 35 个契约里 **21 个 `stable`、14 个 `draft`**（直接核对每个契约的 `status` 字段得出，不是照抄某份报告的数字；组件清单见下方「阶段 3 组件清单与状态」，判定标准与逐条原因见验收记录 §3）；biz/blocks 层 14 个契约在本阶段一律保持 `draft`（业务组件与楼层验收留到阶段 4）。截图基准共 205 张（`packages/ui` 174、`packages/biz` 12、`packages/blocks` 19）。**与阶段 1/2 不同，本阶段验收记录之前没有跑最终评审 + final-fix 修复波**——`docs/superpowers/roadmap.md`「阶段 3 遗留到后续阶段的事项」与验收记录「待阶段末修复波处理」列出了已知的后续工作（P3-PARK-1/2/4、Swiper/ImageViewer/InfiniteScroll 转 stable 所需的证据、11 个阶段 1 组件缺 ddds 对照表等）。
  阶段 0「普查与规范」的 Task 13–14（真实普查）仍阻塞在设计负责人提供 Figma 令牌上；候选组件识别本阶段也因此没有数据（代理普查的结构指纹没有产生候选，`governance/evidence/phase-3-candidates.md`），改用全链路 53 屏使用频次排序代替，真正的候选组件识别留到 REST 普查到位后。
  `pnpm governance check --phase 3` 会列出本阶段新增的 6 条待确认项（候选组件识别、契约 v2 迁移确认、antd-mobile 封装组件名单与退出条件、组件 `status` 标注规则、8 个非 Figma 图标库的衍生图标族是否回写 Figma、三处视觉归一化裁决是否推翻）；`--phase 2` 还有 5 条真正待确认 + 20 条代为决定待追认（其中 5 条候选阶梯本阶段已用最新普查数据重新代为决定）；`--phase 0`/`--phase 1` 的历史待确认项未变。四个阶段的详细清单见 `docs/superpowers/reports/2026-09-28-phase3-acceptance.md` §6、§10。

## 阶段 3 组件清单与状态

ui 层 35 个组件，状态直接对应契约 `status` 字段（判定标准：视觉已与 ddds 逐项对照 + 示例覆盖每个变体/状态 + 可交互组件有点击/键盘测试，三者都满足才是 `stable`；完整依据见验收记录 §3）。

**stable（21）**：徽标 Badge、购物车按钮 CartButton、弹窗 Dialog、疯抢价标签 FrenzyPriceTag、输入框 Input、键盘 Keyboard、定位 LocationBar、菜单 Menu、通知条 NoticeBar、页内提示 Notification、价格文字标签 PriceTextTag、商品图标签 ProductImageTag、加减号 QuantityControl、分段筛选器 SegmentedFilter、选择按钮 SelectButton、步进器 Stepper、开关 Switch、底部导航 TabBar、选项卡 Tabs、标签 Tag、多行输入 TextArea。

**draft（14，`rules.md`「## 组件状态：draft」小节写明原因）**：按钮 Button、列表行 Cell、横条 HomeIndicator、图标 Icon、图片查看器 ImageViewer、无限滚动 InfiniteScroll、标题栏 NavBar、可按压容器 Pressable、半屏面板 Sheet、超椭圆 Squircle、状态栏 StatusBar、轮播 Swiper、标题前标签 TitleTag、轻提示 Toast。其中 Swiper/ImageViewer/InfiniteScroll 是本阶段新增但视觉证据不足/含未核实推断，其余 11 个是阶段 1 遗留（缺与 ddds 逐项对照的证据表，不是本阶段引入的回归）。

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
