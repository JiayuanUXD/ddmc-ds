import { vars } from '@ddmc-ds/tokens'
import { showToast } from '@ddmc-ds/ui'
import type { CSSProperties, ReactNode } from 'react'
import { defineBlock } from '../define.js'
import { draftBlockDef, type DraftElement } from './draft-block.contract.js'

const GAP_CLASS = { xs: 'gap-4', sm: 'gap-8', md: 'gap-12' } as const
const ALIGN_CLASS = { start: 'items-start', center: 'items-center', end: 'items-end', stretch: 'items-stretch' } as const
const JUSTIFY_CLASS = { start: 'justify-start', between: 'justify-between', center: 'justify-center', end: 'justify-end' } as const
const ASPECT_MAP = { '1:1': '1 / 1', '4:3': '4 / 3', '16:9': '16 / 9' } as const

const SURFACE_STYLE: Record<'card' | 'banner' | 'subtle' | 'accent', CSSProperties> = {
  card: {
    background: vars.color.bg.card,
    borderRadius: vars.radius.card,
    padding: vars.space['12'],
  },
  banner: {
    background: `linear-gradient(135deg, color-mix(in srgb, ${vars.color.brand.default} 14%, ${vars.color.bg.card}), ${vars.color.bg.card})`,
    borderRadius: vars.radius.card,
    padding: vars.space['12'],
  },
  subtle: {
    background: vars.color.bg.page,
    borderRadius: vars.radius.card,
    padding: vars.space['12'],
  },
  accent: {
    background: `color-mix(in srgb, ${vars.color.brand.default} 8%, ${vars.color.bg.card})`,
    borderRadius: vars.radius.card,
    padding: vars.space['12'],
  },
}

const TEXT_CLASS: Record<'title' | 'subtitle' | 'body' | 'caption' | 'muted', string> = {
  title: 'type-header-16 text-primary',
  subtitle: 'type-header-14 text-primary',
  body: 'type-standard-12 text-secondary',
  caption: 'type-standard-11 text-tertiary',
  muted: 'type-standard-12 text-tertiary',
}

const TEXT_ALIGN_CLASS: Record<'left' | 'center' | 'right', string> = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
}

const TAG_CLASS: Record<'brand' | 'promo' | 'member' | 'neutral', string> = {
  brand: 'bg-brand-subtle text-brand',
  promo: 'bg-status-error-subtle text-price',
  member: 'bg-member-subtle text-member',
  neutral: 'bg-page text-secondary',
}

const BUTTON_VARIANT_CLASS: Record<'primary' | 'secondary' | 'ghost', string> = {
  primary: 'bg-brand text-inverse border-0',
  secondary: 'bg-page text-primary border-0',
  ghost: 'bg-transparent text-brand border border-brand',
}

function renderElement(el: DraftElement, key: string): ReactNode {
  switch (el.kind) {
    case 'row':
    case 'stack':
      return (
        <div
          key={key}
          className={`flex min-w-0 ${el.kind === 'row' ? 'flex-row' : 'flex-col'} ${GAP_CLASS[el.gap ?? 'sm']} ${ALIGN_CLASS[el.align ?? 'stretch']} ${JUSTIFY_CLASS[el.justify ?? 'start']}`}
        >
          {el.children.map((child, idx) => renderElement(child, `${key}.${idx}`))}
        </div>
      )
    case 'text':
      return (
        <div key={key} className={`${TEXT_CLASS[el.variant ?? 'body']} ${el.align ? TEXT_ALIGN_CLASS[el.align] : ''}`}>
          {el.content}
        </div>
      )
    case 'price':
      return (
        <div key={key} className="inline-flex shrink-0 items-baseline gap-6 font-price">
          <span className="text-price type-price-20">
            <small className="type-price-12">¥</small>
            {el.value}
          </span>
          {el.origin ? <s className="text-tertiary type-strike-12">¥{el.origin}</s> : null}
          {el.member ? <span className="text-price-member type-header-11">会员 ¥{el.member}</span> : null}
        </div>
      )
    case 'tag':
      return (
        <span
          key={key}
          className={`inline-flex shrink-0 whitespace-nowrap items-center w-fit rounded-full type-header-11 ${TAG_CLASS[el.tone ?? 'brand']}`}
          style={{ padding: `${vars.space['2']} ${vars.space['8']}` }}
        >
          {el.label}
        </span>
      )
    case 'button': {
      const variant = el.variant ?? 'primary'
      const baseClass = `inline-flex items-center justify-center h-36 min-w-44 shrink-0 whitespace-nowrap px-14 rounded-full type-header-12 ${BUTTON_VARIANT_CLASS[variant]}`
      const toastMsg = el.toastText?.trim()
      if (!toastMsg) {
        return (
          <span key={key} className={baseClass}>
            {el.label}
          </span>
        )
      }
      return (
        <button
          key={key}
          type="button"
          onClick={() => showToast(toastMsg)}
          className={`relative hit-area-min-y cursor-pointer ${baseClass}`}
        >
          {el.label}
        </button>
      )
    }
    case 'image':
      return (
        <img
          key={key}
          src={el.src}
          alt={el.alt ?? ''}
          draggable={false}
          className="block w-full object-cover rounded-8"
          style={{ aspectRatio: ASPECT_MAP[el.aspect ?? '4:3'] }}
        />
      )
  }
}

export const draftBlockBlock = defineBlock({
  ...draftBlockDef,
  render(props) {
    return (
      <section
        data-ddmc-draft="true"
        data-ddmc-draft-title={props.title}
        style={{ margin: `${vars.space['8']} ${vars.space['12']} 0`, ...SURFACE_STYLE[props.surface] }}
      >
        <div className="flex flex-col gap-8">{props.elements.map((el, idx) => renderElement(el, String(idx)))}</div>
      </section>
    )
  },
})

export { draftBlockBlock as DraftBlock }

export default draftBlockBlock
