/** 超市页楼层之间的定位点：页面滚动区、商品流、页头导航 */
export const SCROLLER = '[data-part="primary-scroll-content"]'
export const FEED = '[data-part="supermarket-feed"]'
const NAV = '[data-part="supermarket-header-nav"]'

/**
 * 把商品流顶到页头下沿，也就是分类吸顶的位置。
 * 下一帧再量：切换分类后列表高度会变。不在页面里（组件示例）时什么都不做。
 */
export function scrollFeedUnderHeader(from: HTMLElement | null, behavior: ScrollBehavior) {
  const template = from?.closest('[data-ddmc-template]')
  const scroller = template?.querySelector<HTMLElement>(SCROLLER)
  if (!scroller) return
  requestAnimationFrame(() => {
    const feed = scroller.querySelector<HTMLElement>(FEED)
    const nav = scroller.querySelector<HTMLElement>(NAV)
    if (!feed || !nav) return
    const box = scroller.getBoundingClientRect()
    // 文档站里手机外壳会整体缩放，量到的距离要换算回滚动区自己的像素
    const scale = scroller.offsetHeight ? box.height / scroller.offsetHeight : 1
    const homeHeader = nav.dataset.embedded === 'true' ? scroller.querySelector<HTMLElement>('[data-ddmc-block="HomeHeader"]') : null
    const headerHeight = nav.getBoundingClientRect().height + (homeHeader?.getBoundingClientRect().height ?? 0)
    const distance = (feed.getBoundingClientRect().top - box.top - headerHeight) / scale
    scroller.scrollTo({ top: scroller.scrollTop + distance, behavior })
  })
}
