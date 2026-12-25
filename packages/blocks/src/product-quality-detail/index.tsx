import { useLayoutEffect, useRef } from 'react'
import { defineBlock, type BlockContext } from '../define.js'
import { productQualityDetailDef } from './product-quality-detail.contract.js'
import { sections } from './sections.js'
import './quality.css'

type Context = BlockContext<NonNullable<typeof productQualityDetailDef.events>>
type SectionKey = (typeof sections)[number]['key']
interface Control {
  label: string
  x: number
  y: number
  width: number
  height: number
  action?: 'bundle' | 'spec' | 'coupons' | 'add' | 'top' | 'nutrition' | 'share'
  to?: string
}

// Bounds are local to each 390-unit SVG artboard section.
const controls: Partial<Record<SectionKey, Control[]>> = {
  gallery: [
    { label: '返回', x: 9, y: 56, width: 32, height: 32, to: '上一页' },
    { label: '搜索', x: 305, y: 56, width: 32, height: 32, to: 'search' },
    { label: '分享', x: 349, y: 56, width: 32, height: 32, action: 'share' },
    { label: '查看营养', x: 196, y: 362, width: 147, height: 42, action: 'nutrition' },
  ],
  summary: [
    { label: '有机汇', x: 9, y: 0, width: 372, height: 36, to: '品质之爱' },
    { label: '搭配购买', x: 163, y: 38, width: 218, height: 38, action: 'bundle' },
    { label: '切换规格', x: 18, y: 82, width: 354, height: 37, action: 'spec' },
    { label: '查看优惠', x: 18, y: 166, width: 354, height: 25, action: 'coupons' },
  ],
  promotion: [{ label: '查看活动', x: 9, y: 0, width: 372, height: 45, action: 'coupons' },
    { label: '水果人气榜', x: 9, y: 45, width: 372, height: 45, to: '水果人气榜' }],
  service: [{ label: '服务说明', x: 9, y: 0, width: 372, height: 126, to: '服务说明' }],
  trace: [{ label: '5步溯源', x: 9, y: 0, width: 372, height: 129, to: '品控溯源' }],
  review: [{ label: '查看评价', x: 9, y: 0, width: 372, height: 42, to: '全部评价' },
    { label: '评价详情', x: 18, y: 90, width: 354, height: 241, to: '评价详情' }],
  questions: [{ label: '查看全部问题', x: 9, y: 0, width: 372, height: 172, to: '常见问题' }],
  shop: [{ label: '逛逛同类商品', x: 9, y: 0, width: 372, height: 68, to: '同类商品' }],
  recipe: [{ label: '查看菜谱', x: 18, y: 50, width: 354, height: 325, to: '菜谱详情' }],
  details: [{ label: '查看全部详情', x: 9, y: 490, width: 372, height: 70, to: '查看大图' }],
  end: [{ label: '回顶', x: 334, y: 56, width: 44, height: 44, action: 'top' }],
}
function activate(control: Control, element: HTMLElement, ctx: Context) {
  if (control.to) return ctx.emit('navigate', { to: control.to })
  switch (control.action) {
    case 'top': return element.closest('[data-part="secondary-scroll-content"]')?.scrollTo({ top: 0 })
    case 'nutrition': return element.closest('article')?.querySelector('[data-quality-section="nutrition"]')?.scrollIntoView({ block: 'start' })
    case 'share': return navigator.share?.({ title: '山林雪花黑猪鲜去皮五花肉约350g', url: location.href }).catch(() => {})
    case 'bundle': case 'spec': case 'coupons': case 'add': return ctx.emit(control.action)
  }
}
// Separate shadow roots keep the exported paint and clipping IDs local to each
// section while allowing its styles to inherit the page's design variables.
function SectionArt({ source, label }: { source: string; label: string }) {
  const host = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!host.current) return
    const root = host.current.shadowRoot ?? host.current.attachShadow({ mode: 'open' })
    const svg = new DOMParser().parseFromString(source, 'image/svg+xml').documentElement
    const art = document.importNode(svg, true)
    art.setAttribute('style', 'display:block;width:100%;height:auto')
    root.replaceChildren(art)
  }, [source])
  return <div ref={host} role="img" aria-label={label} />
}

export const productQualityDetailBlock = defineBlock({
  ...productQualityDetailDef,
  render: (_props, ctx) => (
    <article className="quality-detail" aria-label="品质之爱商品详情">
      {sections.map(section => (
        <section key={section.key} className="relative" data-quality-section={section.key} aria-label={section.label}>
          <SectionArt source={section.image} label={section.label} />
          {controls[section.key]?.map(control => (
            <button key={control.label} aria-label={control.label} className="quality-detail-control"
              style={{ left: control.x / 390 * 100 + '%', top: control.y / section.height * 100 + '%',
                width: control.width / 390 * 100 + '%', height: control.height / section.height * 100 + '%' }}
              onClick={event => activate(control, event.currentTarget, ctx)} />
          ))}
        </section>
      ))}
    </article>
  ),
})
