# @ddmc-ds/blocks

DDMC 设计系统的楼层与骨架包：8 个楼层（`ProductGallery`、`ProductSummary`、`PromoBar`、`ServiceBar`、
`BottomActionBar`、`PriceEstimate`、`PromoActivities`、`CouponList`）与 2 个骨架（`secondary`、
`sheet`）。两个入口：

- `@ddmc-ds/blocks`（`src/index.ts`）：主入口，导出 `defineBlock`/`defineTemplate`、`blocks`、
  `templates`、契约（`contracts`，与 node 安全入口是同一份）与示例（`demos`）。本包自身不依赖
  antd-mobile，但楼层渲染经由 `@ddmc-ds/ui`（`Icon`/`Pressable` 等）与 `@ddmc-ds/biz`
  （`AddToCartBar`）间接引入它，浏览器/Vite 环境用这个入口。
- `@ddmc-ds/blocks/contracts`（`src/contracts.ts`）：不依赖 antd-mobile/CSS 的 node 安全入口，只导出
  楼层与骨架的契约（`blockContracts`、`templateContracts`、`contracts`）与 `src/define.ts` 的节点安全
  辅助函数/类型（`defineBlock`、`defineTemplate`、`defineBlockContract`、`defineTemplateContract`、
  `BlockContext` 等）。纯 node/tsx 脚本（清单生成脚本 `pnpm manifest`、页面校验器 `pnpm check:pages`
  等）必须用这个入口而不是主入口，原理见 `packages/ui/README.md`。

## 契约与渲染分离（`src/define.ts`）

`src/define.ts` 是本包"接口 C"的节点安全实现：只导入 `react`（仅用 `createElement`，不含 JSX 语法，
文件保持 `.ts` 后缀）、`zod` 类型与 `@ddmc-ds/ui/contracts`。每个楼层/骨架目录固定两个文件：

- `<name>.contract.ts`：导出 `BlockDef`/`TemplateDef` 去掉 `render` 之后的定义数据（`name`/`label`/
  `version`/`summary`/`props`/`slots`/`events`/`variants` 等）。这份数据不含任何图片/组件导入，
  node 安全。
- `index.tsx`：导入上面的定义数据 + 实际的 `render`（会用到 `@ddmc-ds/ui`/`@ddmc-ds/biz` 主入口，
  间接依赖 antd-mobile），调用 `defineBlock`/`defineTemplate` 组出完整楼层/骨架，并导出 `demos`。

`src/contracts.ts` 对每个楼层/骨架只导入它的 `<name>.contract.ts`（不导入 `index.tsx`），用
`defineBlockContract`/`defineTemplateContract`（同样定义在 `define.ts`，只做"生成契约"、不含
`render`）算出 `BlockContract`/`TemplateContract`。定义数据只写一份，`defineContract` 的校验/生成
在两个入口里各跑一次，属于预期的重复计算，不是重复维护数据。

`Block`/`Template` 的 `render` 用方法简写语法声明（`render(props, ctx): ReactNode`，不是
`render: (props, ctx) => ReactNode`）：TypeScript 只对属性形式的函数类型按参数逆变检查，方法简写
按历史惯例走双变检查。这样 `index.ts` 的 `blocks`/`templates`（一堆具体 props 形状互不相同的楼层/
骨架）才能直接标注成 `Record<string, Block<any>>`/`Record<string, Template<any>>`，供
`@ddmc-ds/page` 的 `Registry` 直接消费，不需要逐项转换（阶段方案 fix round 1 #3）。
