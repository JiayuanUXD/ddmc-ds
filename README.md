# ddmc-ds · 叮咚设计系统

以代码为唯一标准的叮咚移动端设计系统：设计变量 → 组件（基础 + 业务）→ 页面与交互，并回写 Figma。

- 总体架构方案：`docs/superpowers/specs/2026-09-24-ds-architecture-design.md`
- 命名规范：`docs/conventions/naming.md`
- Figma 变量回写操作说明（面向设计负责人）：`docs/guides/figma-writeback.md`
- 当前阶段：**阶段 1「商详纵向切片」已完成，待设计负责人做 Figma 回写插件验证**（方案：`docs/superpowers/specs/2026-09-25-phase1-pdp-slice-design.md`；验收记录：`docs/superpowers/reports/2026-09-25-phase1-acceptance.md`）。
  链路（设计变量 → 组件 → 楼层 → 页面配置 → 预览/导出 → 文档站）已跑通并覆盖商详页首屏；阶段 1 全部设计变量仍标记为「暂定」，等阶段 0 的真实普查完成后在阶段 2 复核。
  阶段 0「普查与规范」的 Task 13–14（真实普查、候选阶梯确认）仍阻塞在设计负责人提供 Figma 令牌上（计划：`docs/superpowers/plans/2026-09-24-phase0-census.md`）。
  `pnpm governance check --phase 1` 会列出等待设计负责人处理的待确认项（Figma 回写插件验证、暂定设计变量、命名规范修订）。

## 常用命令

```bash
pnpm install
pnpm test                   # 全部包的单元/交互测试
pnpm typecheck               # 全部包的类型检查
pnpm census pages           # 列出 Figma 来源文件的页面
pnpm census run             # 执行普查，输出到 governance/census/<日期>/
pnpm governance check       # 查看当前阶段还有哪些待确认项（默认阶段 0，加 --phase 1 查看阶段 1）
pnpm lint:tokens            # 检查写死的颜色、长度、Tailwind 任意值（覆盖 packages/*/src、apps/*/src）
pnpm tokens:build           # 用 Style Dictionary 从设计变量源文件生成 CSS 变量、Tailwind 主题、清单与 Figma 回写文件
pnpm check:pages            # 校验 content/pages/ 下的页面配置：结构与页面 id、四种引用（$mock/$asset/$var/$event）、
                             #   props 是否符合楼层/骨架契约、页面变量的声明类型、事件绑定与动作/状态目标、契约自带的
                             #   页面级规则（完整错误编号见 packages/page/README.md「错误编号」一节）
pnpm manifest               # 生成 dist-manifest/{tokens,components,blocks,pages}.json，供文档站使用——
                             #   不参与 check:pages 的校验，两者各自独立读取契约与页面内容，互不依赖
pnpm export <页面 id>        # 把指定页面打包成单文件 HTML（体积超过 2 MB 会导出失败并列出占用）
pnpm docs:dev               # 本地启动最小文档站（设计变量、组件、楼层、页面预览）
pnpm docs:build             # 构建文档站静态产物
```

普查需要 Figma 令牌：复制 `.env.example` 为 `.env.local` 并填写（需 Dev 或 Full 席位）。
