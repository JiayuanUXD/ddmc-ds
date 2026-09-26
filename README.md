# ddmc-ds · 叮咚设计系统

以代码为唯一标准的叮咚移动端设计系统：设计变量 → 组件（基础 + 业务）→ 页面与交互，并回写 Figma。

- 总体架构方案：`docs/superpowers/specs/2026-09-24-ds-architecture-design.md`
- 命名规范：`docs/conventions/naming.md`
- Figma 变量回写操作说明（面向设计负责人）：`docs/guides/figma-writeback.md`
- 当前阶段：**阶段 2「设计变量全量」已完成 + 5 条 final-fix 修复跑道，待设计负责人复核**（方案：`docs/superpowers/specs/2026-09-26-phase2-tokens-design.md`；验收记录：`docs/superpowers/reports/2026-09-26-phase2-acceptance.md`）。
  设计变量从「商详够用」扩到全量（519 个，覆盖总体方案 §4.3 的十个类别）。因设计负责人的 Figma 令牌至今未到位，本阶段改用离线「代理普查」（Figma 设计上下文 + 旧仓库 `ddds` 源码，见 `pnpm census proxy`）计算覆盖率，达到 **99.67%**（验收目标 ≥95%；命令行按 1 位小数显示为「99.7%」）。**这个数字是怎么算出来的**：按出现次数计（1813/1819 次），不是按不同取值计；按层级拆分已覆盖的 1813 次——语义变量 1652 次、阶段 1 已有组件层变量 24 次、**阶段 2 新增组件层变量 84 次**、已登记例外 53 次；排除阶段 2 新增组件层变量（还没有真实组件实现）后的覆盖率是 **95.05%**，同样达标。计数颗粒度按「代码位置」（设计上下文按去重后的节点、ddds 源码按扫描到的行），两个独立来源各自能扫到的同一个真实设计决策会各计一次（代理普查固有的重复，REST 普查后消失）；写法本身无法解析而跳过的取值（如省略角度的渐变）计入分母、按未覆盖处理，不会被静默排除在统计外；候选组件清单/页面配置等不产出取值的产物、节点宽高、圆角平滑度都不计入这个数字。完整拆解与判定规则见验收记录 §1.2 或 `pnpm tokens:coverage` 生成的 `coverage.md`。令牌到位后需改用 REST 普查（`pnpm census run`）重算，命令不变，届时覆盖率可能下降，差额进入下一批待确认项。
  阶段 0「普查与规范」的 Task 13–14（真实普查）仍阻塞在设计负责人提供 Figma 令牌上（计划：`docs/superpowers/plans/2026-09-24-phase0-census.md`）；其中与设计变量有关的评审项（取舍规则 `snap-rules.json`、写死数值检查豁免清单）已依据代理普查代为决定（`governance/decisions/phase-0.json`，标注「主会话（代为决定）」），候选组件清单留给阶段 3；命名规范 v1 仍待设计负责人确认。
  `pnpm governance check --phase 2` 会列出等待设计负责人处理的待确认项（例外清单确认、弃用流程确认、模式结构确认、`tokens:compare-figma` 的实际核对、`color.yellow.50` 推算色的核对，以及几条重跑代理普查后自动重新提请确认的候选阶梯）与另外 20 条「主会话（代为决定）」的决定（等追认或推翻，用 `pnpm governance resolve`）；`pnpm governance check --phase 0` 还有命名规范 v1 待确认、另有 2 条代为决定待追认；`--phase 1` 的三项（Figma 回写插件验证、暂定设计变量、命名规范修订）仍待设计负责人——本阶段虽用代理普查复核了取值，但按方案 §7 的决定不清除 `provisional` 标记，真正的确认仍等设计负责人。三个阶段的详细清单见验收记录 §1.8、§6。

## 常用命令

```bash
pnpm install
pnpm test                   # 全部包的单元/交互测试
pnpm typecheck               # 全部包的类型检查
pnpm census pages           # 列出 Figma 来源文件的页面
pnpm census run             # 执行普查，输出到 governance/census/<日期>/
pnpm census proxy           # 离线代理普查：数据来自 census/proxy/（Figma 设计上下文 + 旧仓库 ddds 源码），不需要
                             #   Figma 令牌，输出到 governance/census/<日期>-proxy/（令牌到位前的过渡方案，见方案 §2）
pnpm governance check       # 查看当前阶段还有哪些待确认项（默认阶段 0，加 --phase 1/2 查看其它阶段）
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
