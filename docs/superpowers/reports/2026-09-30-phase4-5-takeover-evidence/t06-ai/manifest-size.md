# 清单加 rules 字段后的体积（T6 补充说明裁定 2：先量再报告，不为预算删字段）

在工作树里同一会话先后两次运行 `pnpm manifest` 与 `pnpm docs:build`（改动前：提交 cf9d1cd 的代码；改动后：862d86e 的代码），用 `ls -l`/`stat` 读文件字节数：

| 文件 | 改动前（字节） | 改动后（字节） | 说明 |
|---|---|---|---|
| `dist-manifest/blocks.json` | 255100 | 408236 | git 忽略的构建产物 |
| `dist-manifest/components.json` | 365655 | 713910 | 同上 |
| 文档站 `apps/docs/dist/assets/manifest-*.js` | 393599 | 904734 | 懒加载块（`index.html` 不引用它；`main-*.js`、`ComponentPage-*.js`、`TokensPage-*.js` 按需加载），不计入首屏预算 |
| 文档站 `apps/docs/dist` 全部文件合计 | 44805042 | 45316177 | |

- 文档站首屏预算（`apps/docs/test/build-lazy.test.ts` 的 `ENTRY_BUDGET_BYTES = 600_000`）：改动后单独跑该用例通过，干净检出 g3 里 apps/docs 48 个文件全部通过。
- 导出应用（`apps/export`）不读 `dist-manifest/`（`grep -rn "blocks.json\|components.json\|dist-manifest" apps` 只命中 apps/docs），导出体积不变：g8 七页与 T5 相同（最大 home 2131 KB，预算 2253 KB）。
- 文档站 `src/data/manifest.ts` 只用到条目的 name/label/layer/tokens，却整份引入两份清单；要缩小懒加载块需要改 apps/docs（G15 不允许本计划改该文件），留给文档站分支。
