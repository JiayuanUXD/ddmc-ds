import { useLayoutEffect, useRef } from 'react'
import { gunzipSync, strFromU8 } from 'fflate'
import { photos } from './photos.js'
import { layers } from './layers.js'
import { OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock, type BlockContext } from '../define.js'
import { productQualityDetailDef } from './product-quality-detail.contract.js'
import { sections } from './sections.js'
import './quality.css'

type Context = BlockContext<NonNullable<typeof productQualityDetailDef.events>>
import type { Control } from './layers.js'
function activate(control: Control, ctx: Context) {
  if (control.to) return ctx.emit('navigate', { to: control.to })
  switch (control.action) {
    case 'top': return document.querySelector('.quality-detail')?.closest('[data-part="secondary-scroll-content"]')?.scrollTo({ top: 0 })
    case 'nutrition': return document.querySelector('.quality-detail')?.querySelector('[data-quality-section="nutrition"]')?.scrollIntoView({ block: 'start' })
    case 'share': return navigator.share?.({ title: '山林雪花黑猪鲜去皮五花肉约350g', url: location.href }).catch(() => {})
    case 'bundle': case 'spec': case 'coupons': case 'add': return ctx.emit(control.action)
  }
}
// Local compressed artwork is decoded once. Shared photo URLs are substituted
// before rendering, so the same photograph is bundled only once.
const decoded = new Map<string, string>()
function artwork(source: string): string {
  const previous = decoded.get(source)
  if (previous) return previous
  const bytes = Uint8Array.from(atob(source.slice(source.indexOf(',') + 1)), char => char.charCodeAt(0))
  let svg = strFromU8(gunzipSync(bytes))
  for (const [marker, image] of Object.entries(photos)) svg = svg.replaceAll(marker, image)
  decoded.set(source, svg)
  return svg
}
function SectionArt({ source, label }: { source: string; label: string }) {
  const host = useRef<HTMLDivElement>(null)
  const svg = artwork(source)
  useLayoutEffect(() => {
    if (!host.current) return
    // XML parsing preserves the namespaces used by exported SVG filters and masks.
    const documentNode = new DOMParser().parseFromString(svg, 'image/svg+xml')
    host.current.replaceChildren(document.importNode(documentNode.documentElement, true))
  }, [svg])
  return <div ref={host} className="quality-detail-art" role="img" aria-label={label}
    dangerouslySetInnerHTML={{ __html: svg }} />
}

export const productQualityDetailBlock = defineBlock({
  ...productQualityDetailDef,
  render: (_props, ctx) => (
    <article className="quality-detail" aria-label="品质之爱商品详情">
      <div className="hidden" aria-hidden="true">
        {Object.entries(photos).map(([id, image]) => <img key={id} src={image} alt="" />)}
      </div>
      {sections.map(section => (
        <section key={section.key} className="relative" data-quality-section={section.key} aria-label={section.label}>
          <SectionArt source={section.image} label={section.label} />
          {layers[section.key]?.map(control => (
            <OptionalPressable key={control.label} aria-label={control.label} className="quality-detail-control hit-area-min"
              style={control.position}
              onPress={ctx.handler(control.to ? 'navigate' : control.action === 'bundle' || control.action === 'spec' || control.action === 'coupons' || control.action === 'add' ? control.action : 'navigate') && (() => activate(control, ctx))} />
          ))}
        </section>
      ))}
    </article>
  ),
})
