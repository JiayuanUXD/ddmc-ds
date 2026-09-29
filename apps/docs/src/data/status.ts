// 组件状态中文名：外壳左侧目录、组件总览卡片、组件详情页、复制为 Markdown 共用。
export const STATUS_LABELS = { draft: '草稿', stable: '稳定', deprecated: '已废弃' } as const

export function statusLabel(status: string): string {
  return (STATUS_LABELS as Record<string, string>)[status] ?? status
}
