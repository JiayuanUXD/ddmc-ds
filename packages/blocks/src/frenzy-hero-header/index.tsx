import React, { useState, type CSSProperties } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Menu, withImageDim } from '@ddmc-ds/ui'
import { FrenzyHeader, type FrenzyHeaderProps } from './parts/frenzy-header/index.js'
import { FrenzyFlipEntry } from './parts/frenzy-flip-entry/index.js'
import type { z } from 'zod'
import { FrenzyProductsSheet } from './FrenzyProductsSheet.js'
import { defineBlock, type BlockContext } from '../define.js'
import { FrenzyFloor } from '../frenzy-floor.js'
import { frenzyHeroHeaderDef, frenzyHeroHeaderProps } from './frenzy-hero-header.contract.js'

export const frenzyHeroHeaderBlock = defineBlock({
  ...frenzyHeroHeaderDef,
  render: (props, ctx) => <FrenzyVenue props={props} ctx={ctx} />,
})

function FrenzyVenue({ props, ctx }: { props: z.output<typeof frenzyHeroHeaderProps>; ctx: BlockContext<NonNullable<typeof frenzyHeroHeaderDef.events>> }) {
    const [panel, setPanel] = useState<'flash' | 'mind' | null>(null)
    const onPanelProduct = ctx.handler('panelProductPress')
    const onPanelBuy = ctx.handler('panelBuyPress')
    const onBack = ctx.handler('back')
    const onSubscribeToggle = ctx.handler('subscribeToggle')
    const onSharePress = ctx.handler('sharePress')
    const onCartPress = ctx.handler('cartPress')
    const onNoticeAction = ctx.handler('noticeAction')
    const onFlashItemPress = ctx.handler('flashItemPress')
    const onFlashItemBuy = ctx.handler('flashItemBuy')
    const onFlashMore = ctx.handler('flashMorePress')
    const onMindMore = ctx.handler('mindMorePress')
    const onMindProduct = ctx.handler('mindProductPress')
    const onMindBuy = ctx.handler('mindBuyPress')

    return (
      <>
      <div
        className="flex flex-col"
        aria-label={props.region === 'navigation' ? '疯抢固定头部' : props.title}
        style={{
          paddingTop: props.region === 'floors' ? 0 : vars.layout.safeArea.top,
          paddingBottom: vars.space['6'],
          backgroundImage: withImageDim(vars.frenzySection.pageBackground),
          backgroundSize: `100% ${vars.frenzySection.pageBackgroundHeight}`,
          backgroundRepeat: 'no-repeat',
          backgroundPositionY: props.region === 'floors' ? `calc(${vars.size['0']} - ${vars.frenzySection.navigationHeight})` : undefined,
          '--frenzy-flip-width': '100%',
          '--frenzy-header-background': 'transparent',
          isolation: 'isolate',
        } as CSSProperties}
      >
        {props.region !== 'floors' && <>
        <ChannelHeader
          subscribed={props.subscribed}
          badge={props.cartCount > 0 ? { count: props.cartCount } : undefined}
          onSubscribeToggle={onSubscribeToggle && (() => onSubscribeToggle())}
          onBackPress={onBack && (() => onBack())}
          onSharePress={onSharePress && (() => onSharePress())}
          onCartPress={onCartPress && (() => onCartPress())}
        />
        <div className="relative z-sticky flex justify-center" style={{ paddingLeft: vars.space['9'], paddingRight: vars.space['9'] }}>
          <FrenzyFlipEntry
            message={props.noticeText}
            actionText={props.noticeActionText}
            onActivityPress={onNoticeAction && (() => onNoticeAction())}
          />
        </div>

        </>}

        {props.region !== 'navigation' && props.flashItems.length > 0 && <div className="flex justify-center" style={{ marginTop: props.region === 'floors' ? 0 : vars.space['6'] }}>
          <FrenzyFloor
            kind="flash"
            onMorePress={props.flashMoreProducts?.length ? (() => { setPanel('flash'); onFlashMore?.() }) : onFlashMore && (() => onFlashMore())}
            title={props.bannerLead}
            remainingMilliseconds={props.remainingMilliseconds}
            products={props.flashItems.map(item => ({ image: item.image, title: item.title, price: item.price, originalPrice: item.originPrice, unit: item.unit, benefit: item.hint, channelLabel: item.channelLabel }))}
            onProductPress={onFlashItemPress && (({ index }) => onFlashItemPress({ id: props.flashItems[index]!.id }))}
            onBuyPress={onFlashItemBuy && (({ index }) => onFlashItemBuy({ id: props.flashItems[index]!.id }))}
          />
        </div>}

        {props.region !== 'navigation' && props.mindProducts && <div style={{ marginTop: vars.space['6'] }}>
          <FrenzyFloor kind="mind" title="省心价" badge="省心价 闭眼买" products={props.mindProducts}
            onMorePress={props.mindMoreProducts?.length ? (() => { setPanel('mind'); onMindMore?.() }) : onMindMore && (() => onMindMore())}
            onProductPress={onMindProduct} onBuyPress={onMindBuy} />
        </div>}
      </div>
      {panel && <FrenzyProductsSheet kind={panel} products={(panel === 'flash' ? props.flashMoreProducts : props.mindMoreProducts) ?? []} remainingMilliseconds={props.remainingMilliseconds} onClose={() => setPanel(null)} onProductPress={onPanelProduct} onBuyPress={onPanelBuy} />}
      </>
    )
}

export default frenzyHeroHeaderBlock

/** Preserve the existing subscription action in the channel navigation's More menu. */
function ChannelHeader({ subscribed, onSubscribeToggle, ...navigation }: FrenzyHeaderProps & { subscribed: boolean; onSubscribeToggle?: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false)
  return <>
    <FrenzyHeader {...navigation} onMorePress={onSubscribeToggle && (() => setMenuOpen(true))} />
    {menuOpen && <Menu
      visible
      ariaLabel="疯抢更多操作"
      items={[{ key: 'subscribe', label: subscribed ? '取消开抢提醒' : '订阅开抢提醒' }]}
      onClose={() => setMenuOpen(false)}
      onSelect={onSubscribeToggle && (() => { setMenuOpen(false); onSubscribeToggle() })}
    />}
  </>
}
