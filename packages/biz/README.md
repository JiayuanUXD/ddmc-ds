# @ddmc-ds/biz

DDMC 设计系统的业务组件包（`PriceTextTag`、`LocationBar`、`FrenzyPriceTag`、`Price`、`MindBelt`、`CouponCard`、`AddToCartBar`）。两个入口：

- `@ddmc-ds/biz`（`src/index.ts`）：主入口，导出全部组件、契约（`contracts`）与示例（`demos`）。本包自身不依赖 antd-mobile，但主入口经由 `@ddmc-ds/ui` 间接引入它，浏览器/Vite 环境（应用代码、`*.demos.tsx`、Vitest 浏览器模式测试）用这个入口。
- `@ddmc-ds/biz/contracts`（`src/contracts.ts`）：不依赖 antd-mobile/CSS 的 node 安全入口，只导出组件契约（`contracts`）；只从各组件的 `*.contract.ts`、`zod`、`@ddmc-ds/ui/contracts` 导入。纯 node/tsx 脚本（清单生成脚本 `pnpm manifest`、页面校验器 `pnpm check:pages` 等，没有 Vite 的转换管线）必须用这个入口而不是主入口，原理见 `packages/ui/README.md`。
- Vitest 的 "unit" project 展开 `@ddmc-ds/ui/vitest-preset`（原理同上，`packages/ui/README.md` 有完整说明），否则 node 环境下 import 主入口会在 antd-mobile 的 CJS CSS `require` 上抛 `SyntaxError`。

疯抢频道补充组件：`FrenzyHeader`（标题栏）、`FrenzyFlipEntry`（翻牌入口），与分类、区块标题、倒计时一起可在文档站「其他组件与楼层」查看。
