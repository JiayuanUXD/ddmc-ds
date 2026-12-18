import type { z } from 'zod'
import type { BlockContext } from '../define.js'
import { useGatherHeaderScroll } from './use-gather-header-scroll.js'
import { GatherSummary } from './GatherSummary.js'
import { CouponCard } from '@ddmc-ds/biz'
import { vars } from '@ddmc-ds/tokens'
import { Badge, Icon, OptionalPressable, Tag, withImageDim } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { promoGatherHeaderDef, promoGatherHeaderProps } from './promo-gather-header.contract.js'
import giftBackground from './assets/gift-background.svg'

const SORTS = [
  { key: 'default' as const, label: '综合' },
  { key: 'price' as const, label: '价格区间' },
  { key: 'delivery' as const, label: '配送时效' },
]

function PromoGatherHeaderView({ props, ctx }: { props: z.infer<typeof promoGatherHeaderProps>; ctx: BlockContext<NonNullable<typeof promoGatherHeaderDef.events>> }) {
    const motion = useGatherHeaderScroll()
    const remaining = props.promotionRemaining?.match(/^([\d:.]+)(.*)$/)
    const back = ctx.handler('back'), search = ctx.handler('searchPress'), cart = ctx.handler('cartPress')
    const category = ctx.handler('categorySelect'), expand = ctx.handler('expandToggle'), sort = ctx.handler('sortChange')
    const details = ctx.handler('detailsPress'), gift = ctx.handler('giftPress')
    return <div ref={motion.root} className="flex flex-col bg-card" data-part="gather-header" data-collapsed={motion.collapsed}>
      <div style={{ paddingTop: vars.size['44'] }}>
        <div data-part="gather-search" className="flex items-center gap-9 pl-9 pr-12 pt-3 pb-6">
          <OptionalPressable aria-label="返回" onPress={back && (() => back())} className="hit-area-min-s relative flex size-24 shrink-0 items-center justify-center text-center text-primary"><Icon name="Left 2" size={24} /></OptionalPressable>
          <OptionalPressable aria-label={props.searchPlaceholder} onPress={search && (() => search())} className="hit-area-min-y relative flex h-32 min-w-0 flex-1 items-center gap-6 rounded-full bg-card px-9 text-left" style={{ boxShadow: 'inset 0 0 0 ' + vars.size['1'] + ' ' + vars.color.brand.default }}>
            <Icon name="Search" size={16} className="icon-tertiary" /><span className="truncate type-standard-14 text-tertiary">{props.searchPlaceholder}</span>
          </OptionalPressable>
          <div className="ml-3 flex shrink-0 items-center">
            <OptionalPressable aria-label="购物车" onPress={cart && (() => cart())} className="hit-area-min relative flex size-24 shrink-0 items-center justify-center text-center text-primary"><Icon name="Cart2" size={24} />{props.cartBadge && <Badge {...props.cartBadge} size="small" className="absolute bottom-12 left-10" />}</OptionalPressable>
            <GatherSummary shown={motion.collapsed} part={props.coupon ? 'gather-coupon-summary' : 'gather-promotion-summary'} onPress={motion.restore}
              label={props.coupon ? props.couponUnavailable || props.coupon.status && props.coupon.status !== 'available' ? '不可用券' : '优惠券' : props.promotionExpired ? '活动结束' : props.promoTag}
              background={!props.coupon && props.promotionExpired ? vars.color.bg.page : props.coupon?.type === 'member' && !props.couponUnavailable ? vars.promoBar.goldChipBg : vars.color.status.errorSubtle}
              color={!props.coupon && props.promotionExpired ? vars.color.text.secondary : props.coupon?.type === 'member' && !props.couponUnavailable ? vars.couponCard.memberAccent : vars.color.price.default} />
          </div>
        </div>
      </div>
      <div data-part={props.coupon ? 'gather-coupon-region' : 'gather-promotion-region'} className="overflow-hidden" aria-hidden={motion.collapsed} inert={motion.hidden > 0} style={{ height: motion.height ? motion.height - motion.hidden : undefined }}>
      {props.coupon ? <div ref={motion.content} data-part="gather-coupon" className="px-9 pt-6 pb-9" style={{ transform: `translateY(${-motion.hidden}px)` }}>
        <CouponCard {...props.coupon} type={props.couponUnavailable ? 'regular' : props.coupon.type} scene="gather" button="none" />
        {(!props.coupon.status || props.coupon.status === 'available') && <div className="flex items-center justify-between gap-6 rounded-b-card px-9 py-9" style={{ backgroundColor: props.coupon.type === 'member' && !props.couponUnavailable ? vars.promoBar.goldChipBg : vars.color.status.errorSubtle }}>
          <span className={'type-standard-14 ' + (props.couponUnavailable ? 'text-price' : 'text-secondary')}>{props.couponProgress}</span>
          {details && props.couponUnavailable && <OptionalPressable onPress={() => details()} className="hit-area-min-s relative flex items-center gap-3 type-standard-12 text-secondary">详情<Icon name="Right 2" size={12} /></OptionalPressable>}
        </div>}
      </div> : <div ref={motion.content} data-part="gather-promotion-content" className="px-9 py-6" style={{ transform: `translateY(${-motion.hidden}px)` }}>
        <div data-part="gather-promotion" className="flex items-center gap-9 rounded-9 p-9" style={{ backgroundColor: props.promotionExpired ? vars.color.bg.page : vars.color.status.errorSubtle }}>
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <Tag size="14" tone={{ bg: props.promotionExpired ? 'color.text.tertiary' : 'color.status.error', text: 'color.text.inverse' }}>{props.promoTag}</Tag>
            <span className={'min-w-0 type-paragraph-12 ' + (props.promotionExpired ? 'text-tertiary' : 'text-primary')}>{props.promoText}{props.promoGap && Number(props.promoGap) > 0 && <>，还差<span className={props.promotionExpired ? 'text-tertiary' : 'text-price'}>{props.promoGap}</span>{props.promoGapUnit === 'item' ? '件' : '元'}</>}</span>
          </div>
          {props.promotionExpired ? <span className="shrink-0 type-standard-12 text-secondary">活动已结束</span> : props.promotionRemaining && <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap type-standard-12 text-tertiary">{remaining ? <>{props.promotionTimeLabel ?? '剩'}<span className="type-header-12 text-price" style={{ fontVariantNumeric: 'tabular-nums' }}>{remaining[1]}</span>{remaining[2]}</> : <span className="type-header-12 text-price">{props.promotionRemaining}</span>}</span>}
        </div>
        {props.gift && props.showGift && <OptionalPressable data-part="gather-gift" onPress={gift && (() => gift())} className="relative mt-3 flex min-h-42 w-full items-center justify-between gap-6 px-9 pt-6 text-left">
          <span aria-hidden className="pointer-events-none absolute inset-0" style={{ backgroundImage: withImageDim('url("' + giftBackground + '")'), backgroundSize: '100% 100%' }} />
          <div className="relative flex min-w-0 flex-1 items-center gap-6"><img src={props.gift.image} alt="" className="size-24 rounded-3 object-cover" /><Tag size="14" color="red" variant="outline">赠品</Tag><span className="truncate type-standard-10 text-secondary">{props.gift.title}</span></div>
          <span className="relative flex shrink-0 items-center type-standard-10 text-secondary">x{props.gift.quantity}<Icon name="Right 2" size={12} /></span>
        </OptionalPressable>}
      </div>}
      </div>
      {!props.coupon && <div className="px-9">
        {props.categoriesExpanded ? <div className="flex flex-col gap-9 pb-12">
          <div className="flex h-44 items-center justify-between"><span className="type-header-14 text-primary">全部分类</span><OptionalPressable aria-label="收起全部分类" onPress={expand && (() => expand())} className="flex size-44 items-center justify-center text-center"><Icon name="Close" size={16} /></OptionalPressable></div>
          <div className="grid grid-cols-3 gap-9">{props.categories.map(item => <OptionalPressable key={item.id} onPress={category && (() => category({ id: item.id }))} className={'flex min-h-44 items-center justify-center rounded-6 px-6 ' + (item.id === props.activeCategoryId ? 'bg-brand-subtle type-header-12 text-brand' : 'bg-page type-standard-12 text-primary')}>{item.label}</OptionalPressable>)}</div>
        </div> : <div className="flex h-32 items-center gap-9">
          <div className="-my-6 flex h-44 min-w-0 flex-1 items-center gap-24 overflow-x-auto py-6" style={{ scrollbarWidth: 'none' }}>{props.categories.map(item => <OptionalPressable key={item.id} onPress={category && (() => category({ id: item.id }))} className={'hit-area-min-e relative shrink-0 ' + (item.id === props.activeCategoryId ? 'type-header-12 text-brand' : 'type-standard-12 text-primary')}>{item.label}</OptionalPressable>)}</div>
          <OptionalPressable aria-label="展开全部分类" onPress={expand && (() => expand())} className="hit-area-min-e relative flex size-24 shrink-0 items-center justify-center border-l border-divider text-center"><Icon name="Category2" size={16} /></OptionalPressable>
        </div>}
      </div>}
      <div data-part="gather-sort" className="grid grid-cols-3 gap-9 px-9 py-6">{SORTS.map(item => <OptionalPressable key={item.key} aria-pressed={props.activeSort === item.key} onPress={sort && (() => sort({ sort: item.key }))} className={'hit-area-min-y before:translate-y-10 relative flex h-24 items-center justify-center gap-3 rounded-6 type-standard-12 text-center ' + (props.activeSort === item.key ? 'bg-brand-subtle text-brand' : 'bg-page text-primary')}><span>{item.label}</span><Icon name="Down 2" size={12} /></OptionalPressable>)}</div>
    </div>
}
export const promoGatherHeaderBlock = defineBlock({
  ...promoGatherHeaderDef,
  render: (props, ctx) => <PromoGatherHeaderView props={props} ctx={ctx} />,
})
export default promoGatherHeaderBlock
