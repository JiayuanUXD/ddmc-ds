## 共享接口

### B2. 契约 v2（`packages/ui/src/contract/`，Task 1 产出）

```ts
import type { ZodObject, ZodRawShape } from 'zod'
export type Layer = 'ui' | 'biz' | 'block'
export interface ContractEvent { name: string; label: string; payload?: ZodObject<ZodRawShape>; description?: string }
export interface ContractCallback { name: string; label: string; payload?: ZodObject<ZodRawShape>; description?: string }
export interface ContractState { name: string; label: string; props?: Record<string, unknown> }
export interface ContractDef<S extends ZodRawShape> {
  name: string; label: string; layer: Layer; version: string
  status: 'draft' | 'stable' | 'deprecated'
  summary: string
  source: string                         // 组件目录，相对仓库根，如 'packages/ui/src/button'
  figma?: { file: string; node: string; props?: Record<string, { prop: string; values?: Record<string, string> }> }
  props: ZodObject<S>                    // 只放可序列化的数据参数；每个字段（含嵌套）.meta({ label })
  callbacks?: ContractCallback[]         // onPress、onChange 等
  variants?: { name: string; label: string; props: Record<string, unknown> }[]
  states?: ContractState[]
  events?: ContractEvent[]               // 楼层对页面发出的事件；组件一般用 callbacks
  base?: string
  checks?: PageCheck[]
  deprecated?: Record<string, string>
}
```

组件的 TypeScript props 仍包含回调与 `className`/`style`（实现需要），只是不写进契约的 `props`。

`ContractEvent`/`ContractCallback` 的 `description`（Task 2 补充）：`label` 只放简短展示名，触发时机、
载荷字段含义等说明放 `description`——Task 1 曾把说明折进 label 的括注（如"关闭回调（点遮罩或点关闭
图标…）"），文档站/清单现在单独展示 description，label 不再需要括注。

### 组件目录（沿用阶段 1）

`packages/ui/src/<kebab>/`：`<Name>.tsx`、`<kebab>.contract.ts`、`<kebab>.demos.tsx`、`rules.md`、`index.ts`；在 `packages/ui/src/contracts.ts`（节点安全入口）与 `src/index.ts`（demos）登记。

---

