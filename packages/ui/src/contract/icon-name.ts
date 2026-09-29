import { z } from 'zod'
import type { ZodType } from 'zod'
import { walkMetaTaggedStringFields } from './token-ref.js'

/**
 * 图标名字段的契约 schema（阶段 4–5 修复波 Track 6，评审 I6 第 3 条）。
 *
 * 背景：楼层契约里凡是"图标名"的字段此前都写成裸 `z.string()`，实现里再 `as IconName`
 * （`profile-service-grid/index.tsx:51`、`profile-order-belt/index.tsx:56`）——类型断言只是把
 * 类型系统糊过去，`validatePage` 会照单全收一个不存在的图标名（`setIcon('NotExist')` 在运行时
 * 静默渲染空白），AI 生成的页面因此一路漏过校验。
 *
 * 做法与 `token-ref.ts` 的 `tokenPathSchema` 完全同构（评审要求"做法参照 token 路径参数"）：
 * - schema 层只标注 `.meta({ iconName: true })`，不引入 `packages/ui` 之外的任何清单；
 * - 真正"这个名字存不存在"的权威判定留给 node 端的 `validatePage`（用 `ICON_NAMES` 比对），
 *   遵守 P3-R16"ui 运行时必须保持无清单"的边界；
 * - 递归遍历与 `walkTokenKindFields` 共用同一个实现（`walkMetaTaggedStringFields`），
 *   不复制第二份 schema/值下钻逻辑。
 */
export function iconNameSchema() {
  return z.string().min(1, '图标名不能为空').meta({ iconName: true })
}

/** `walkIconNameFields` 单条结果：一个标了 `iconName` 的字段在 props 对象里的位置与当前取值。 */
export interface IconNameFieldRef {
  path: (string | number)[]
  value: string
}

/**
 * 递归找出 props 对象里每一处标了 `iconName` 的字段的实际取值。
 * 只做 schema/值的结构遍历，不读任何图标清单——存在性判定由 `@ddmc-ds/page` 的校验器负责。
 */
export function walkIconNameFields(schema: ZodType, value: unknown, path: readonly (string | number)[] = []): IconNameFieldRef[] {
  return walkMetaTaggedStringFields(schema, value, 'iconName', path).map((field) => ({
    path: field.path,
    value: field.value,
  }))
}
