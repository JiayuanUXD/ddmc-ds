// 预览 iframe 的测试替身（页面总览、预览排队加载的用例共用）：不加载真实的预览应用，名额什么时候归还由用例决定。
import { vi } from 'vitest'

/** 缩略图、示例预览的 iframe 指向 /preview.html（整个预览应用）。把它们改指到 about:blank，其它一切照旧：原来的地址记在
 * data-preview-src 里，需要看地址的断言读它。React 用 setAttribute 设 src，所以在这一层改写（vi.restoreAllMocks 还原）。 */
export function lightPreviewFrames(): void {
  const setAttribute = Element.prototype.setAttribute
  vi.spyOn(Element.prototype, 'setAttribute').mockImplementation(function (this: Element, name: string, value: string) {
    if (this instanceof HTMLIFrameElement && name === 'src' && value.startsWith('/preview.html')) {
      setAttribute.call(this, 'data-preview-src', value)
      value = 'about:blank'
    }
    setAttribute.call(this, name, value)
  })
}

/** 拦住真实的 load 事件，让它到不了 React 的 onLoad：加载名额什么时候归还，由用例手动发出的 load 事件（不是真实网络）决定，
 * 结果与网络快慢无关。手动发出的事件 isTrusted 为 false，照常放行。返回撤销函数。 */
export function holdLoadEvents(): () => void {
  const hold = (event: Event) => {
    if (event.isTrusted) event.stopImmediatePropagation()
  }
  document.addEventListener('load', hold, true)
  return () => document.removeEventListener('load', hold, true)
}
