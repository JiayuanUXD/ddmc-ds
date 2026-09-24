# ddmc-ds · 叮咚设计系统

以代码为唯一标准的叮咚移动端设计系统：设计变量 → 组件（基础 + 业务）→ 页面与交互，并回写 Figma。

- 总体架构方案：`docs/superpowers/specs/2026-09-24-ds-architecture-design.md`
- 命名规范：`docs/conventions/naming.md`
- 当前阶段：阶段 0「普查与规范」（计划：`docs/superpowers/plans/2026-09-24-phase0-census.md`）

## 常用命令

```bash
pnpm install
pnpm test
pnpm typecheck
pnpm census pages          # 列出 Figma 来源文件的页面
pnpm census run            # 执行普查，输出到 governance/census/<日期>/
pnpm governance check      # 查看阶段 0 还有哪些待确认项
pnpm lint:tokens           # 检查写死的颜色、长度、Tailwind 任意值
```

普查需要 Figma 令牌：复制 `.env.example` 为 `.env.local` 并填写（需 Dev 或 Full 席位）。
