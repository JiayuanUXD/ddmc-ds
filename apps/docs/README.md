# @ddmc-ds/docs

DDMC 设计系统文档站：设计变量、契约驱动的组件/楼层（带示例预览）、页面预览。Vite + React 19 +
React Router 8 + Tailwind 4。

- `pnpm docs:dev`（根目录）/ `pnpm dev`（本目录）：启动开发服务器。
- `pnpm docs:build`（根目录）/ `pnpm build`（本目录）：产出 `dist/`，两个构建入口——
  `index.html`（外壳）与 `preview.html`（组件/页面预览 iframe，见 `vite.config.ts` 顶部注释）。
- `pnpm test` / `pnpm typecheck`：本目录测试与类型检查。

## 部署 `dist/` 时的注意事项

`preview.html` 靠**查询字符串**（`?kind=component&name=&demo=`）挑选要渲染的内容，不是路径参数。
静态托管这份 `dist/` 时必须原样保留请求的查询字符串——常见的"清爽 URL"重写规则（如
`serve -s`/`serve --single` 那种单页应用重写，如果丢弃或不透传 query）会导致预览 iframe
打开后拿不到 `kind`/`name`/`demo`，渲染不出内容。用 `vite preview`（或任何按原样转发查询
字符串的静态文件服务器）验证/托管，不要用会丢查询串的方案。
