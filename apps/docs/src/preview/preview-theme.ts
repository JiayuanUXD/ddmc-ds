// 预览 iframe（preview.html）的主题（组件暗黑模式 D5，计划 D5「组件页示例预览、页面预览跟随站点深浅色（预览 iframe 根节点写 data-theme）」；
// 主会话补充说明 .superpowers/sdd/dark-mode/D5-notes.md 裁定 2）。
//
// 预览根节点（预览文档的 <html>）按外壳的选择写 data-theme：
// - 外壳选浅色、深色：照写（浅色压住系统深色，与 tokens.css 的显式浅色块、跟随系统块的约定一致）；
// - 外壳选跟随系统：不写——预览自己跟随系统（tokens.css 的跟随系统块），与外壳按系统解析的结果相同；
// - 外壳只写了 data-theme、没写选择（测试里直接改 <html data-theme>，或别的宿主）：照 data-theme；
// - 没有外壳（单独打开 preview.html）或外壳跨源读不到：不写，跟随系统。
// 外壳的选择记在它的 <html data-theme-mode> 上（src/theme/theme.ts 的 applyTheme、index.html 的首绘前脚本），解析后的主题在 data-theme 上。
//
// 首次绘制前由 preview.html 里的一段脚本按同样的规则写一次（规则与 previewThemeFor 一致，test/theme.test.ts 逐个状态执行比对）：
// 预览文档与外壳的 color-scheme 不一致时，浏览器会在 iframe 里先画一块不透明的底（深色外壳里是白色），所以要在第一帧之前写好。
// 之后由 syncPreviewTheme 盯住外壳 <html> 的这两个属性，外壳切换时已经加载的预览跟着变，不重新加载 iframe。
// color-scheme 与预览 <body> 不吃外壳正文样式的规则在 styles/theme.css（按预览根节点上的 data-docs-preview 区分）。

/** 外壳 <html> 上与主题有关的两个属性（dataset 的写法） */
export interface HostThemeAttributes {
  theme?: string
  themeMode?: string
}

export type PreviewTheme = 'light' | 'dark'

/** 外壳的选择 → 预览根节点的 data-theme（undefined 表示不写，跟随系统） */
export function previewThemeFor(host: HostThemeAttributes | undefined): PreviewTheme | undefined {
  if (!host || host.themeMode === 'system') return undefined
  return host.theme === 'light' || host.theme === 'dark' ? host.theme : undefined
}

/** 外壳文档的 <html>：在 iframe 里、与外壳同源时是父窗口文档的根节点；单独打开或跨源读不到时没有 */
export function hostRootOf(win: Window): HTMLElement | undefined {
  try {
    if (win.parent === win) return undefined
    return win.parent.document.documentElement
  } catch {
    return undefined
  }
}

/** 按外壳当前的属性写（或去掉）预览根节点的 data-theme */
export function applyPreviewTheme(root: HTMLElement, host: HTMLElement | undefined): void {
  const theme = previewThemeFor(host?.dataset)
  if (theme) root.dataset.theme = theme
  else delete root.dataset.theme
}

/**
 * 写一次，并盯住外壳 <html> 的 data-theme、data-theme-mode：外壳切换时跟着改。返回停止盯的函数。
 *
 * 观察者登记在外壳（父文档）的节点上、回调属于预览自己的 JS 环境：只要登记还在，父文档就一直引用着预览的整个环境——iframe 被移除后
 * 它的 window、文档、React 树都回收不掉（组件暗黑模式整体评审 I1：进 10 个组件页文档数从 1 涨到 42、堆涨到 136 MB）。所以预览文档
 * pagehide（iframe 被移除、页面离开都会触发）时断开；从往返缓存恢复（pageshow 且 persisted）时按外壳当前的属性重写一次并重新盯上。
 * pagehide/pageshow 的监听登记在预览自己的 window 上，随预览一起回收。
 */
export function syncPreviewTheme(win: Window = window): () => void {
  const root = win.document.documentElement
  let stopObserving = observeHost(win, root)
  const onPageHide = () => {
    stopObserving()
    stopObserving = () => {}
  }
  const onPageShow = (event: PageTransitionEvent) => {
    if (!event.persisted) return
    stopObserving()
    stopObserving = observeHost(win, root)
  }
  win.addEventListener('pagehide', onPageHide)
  win.addEventListener('pageshow', onPageShow)
  return () => {
    stopObserving()
    stopObserving = () => {}
    win.removeEventListener('pagehide', onPageHide)
    win.removeEventListener('pageshow', onPageShow)
  }
}

/** 按外壳当前的属性写一次，有外壳时在它的 <html> 上登记观察者；返回断开的函数 */
function observeHost(win: Window, root: HTMLElement): () => void {
  const host = hostRootOf(win)
  applyPreviewTheme(root, host)
  if (!host) return () => {}
  const observer = new MutationObserver(() => applyPreviewTheme(root, host))
  try {
    observer.observe(host, { attributes: true, attributeFilter: ['data-theme', 'data-theme-mode'] })
  } catch {
    // 部分内嵌浏览器把父文档暴露为代理对象，可以读主题，但不能作为原生观察目标。
    // 主题同步不能阻止预览入口挂载；此时轮询属性，仍在 pagehide 时清理。
    observer.disconnect()
    const timer = win.setInterval(() => applyPreviewTheme(root, host), 250)
    return () => win.clearInterval(timer)
  }
  return () => observer.disconnect()
}
