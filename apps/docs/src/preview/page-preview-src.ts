// 页面预览 iframe 的地址（`preview.html?kind=page&id=…&shell=1&state=…`）：页面详情、页面总览两处写，预览页 PreviewPage 读。
// `shell=1` 表示预览放在手机外壳的屏幕里（设计负责人 2026-10-14：外壳是 iPhone 16 Pro 外观、去掉顶部的灵动岛）——外壳画在父文档里，
// 父文档的样式与 React 上下文都进不了 iframe，由地址告诉预览页把页面放进 InDeviceShell（外壳上下文；2026-10-28 起状态栏不再画灵动岛，
// 外壳内外没有视觉差别，链路保留）。
// 约定放在这一个小文件里（不含组件实现），文档站外壳与 preview.html 两个构建入口都引用它，与 message.ts 同样的做法。

/** 地址里表示「在手机外壳的屏幕里」的查询参数名，取值 `1` */
export const PAGE_PREVIEW_SHELL_PARAM = 'shell'

/** 页面预览 iframe 的地址。参数顺序 kind、id、shell、state（state 为空时不写） */
export function pagePreviewSrc({ id, state, inShell }: { id: string; state?: string; inShell?: boolean }): string {
  const params = new URLSearchParams({ kind: 'page', id })
  if (inShell) params.set(PAGE_PREVIEW_SHELL_PARAM, '1')
  if (state) params.set('state', state)
  return `/preview.html?${params}`
}

/** 预览地址的查询参数里是不是写了「在手机外壳的屏幕里」 */
export function isInShell(searchParams: URLSearchParams): boolean {
  return searchParams.get(PAGE_PREVIEW_SHELL_PARAM) === '1'
}
