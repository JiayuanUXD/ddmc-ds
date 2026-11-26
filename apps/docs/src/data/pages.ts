// 页面索引（方案 §8）：外壳的左侧目录、页面总览、搜索用这份轻量数据，不再从常驻外壳引入 data/content.ts——
// 后者会把全部 mock、页面配置与 zod 校验打进首屏。页面预览本身（PagePreview、preview iframe）仍用 content.ts。
import { pageNav } from 'virtual:ddmc-nav-index'
import type { PageNavEntry } from 'virtual:ddmc-nav-index'

export type { PageNavEntry }

export const allPageNav: PageNavEntry[] = pageNav

export function findPageNav(id: string): PageNavEntry | undefined {
  return allPageNav.find((p) => p.id === id)
}

/** 骨架注册表键 → 中文名，页面总览卡片展示用 */
export const TEMPLATE_TYPE_LABELS: Record<string, string> = { primary: '一级页', secondary: '二级页', sheet: '半屏浮层', search: '搜索页' }
