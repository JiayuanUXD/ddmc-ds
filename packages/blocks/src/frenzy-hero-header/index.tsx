import React, { useState } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Menu } from '@ddmc-ds/ui'
import { FrenzyHeader, FrenzyFlipEntry, type FrenzyHeaderProps } from '@ddmc-ds/biz'
import { defineBlock } from '../define.js'
import { FrenzyFloor } from '../frenzy-floor.js'
import { frenzyHeroHeaderDef } from './frenzy-hero-header.contract.js'

export const frenzyHeroHeaderBlock = defineBlock({
  ...frenzyHeroHeaderDef,
  render: (props, ctx) => {
    const onBack = ctx.handler('back')
    const onSubscribeToggle = ctx.handler('subscribeToggle')
    const onSharePress = ctx.handler('sharePress')
    const onCartPress = ctx.handler('cartPress')
    const onNoticeAction = ctx.handler('noticeAction')
    const onFlashItemPress = ctx.handler('flashItemPress')
    const onFlashItemBuy = ctx.handler('flashItemBuy')

    return (
      <div
        className="flex flex-col"
        aria-label={props.title}
        style={{
          paddingTop: vars.statusBar.height,
          paddingBottom: vars.space['12'],
          background: vars.color.price.default,
          gap: vars.space['8'],
        }}
      >
        <ChannelHeader
          subscribed={props.subscribed}
          badge={props.cartCount > 0 ? { count: props.cartCount } : undefined}
          onSubscribeToggle={onSubscribeToggle && (() => onSubscribeToggle())}
          onBackPress={onBack && (() => onBack())}
          onSharePress={onSharePress && (() => onSharePress())}
          onCartPress={onCartPress && (() => onCartPress())}
        />
        <div className="flex justify-center" style={{ paddingLeft: vars.space['9'], paddingRight: vars.space['9'] }}>
          <FrenzyFlipEntry
            message={props.noticeText}
            actionText={props.noticeActionText}
            onActivityPress={onNoticeAction && (() => onNoticeAction())}
          />
        </div>

        {props.flashItems.length > 0 && <div className="flex justify-center">
          <FrenzyFloor
            kind="flash"
            title={props.bannerLead}
            remainingMilliseconds={props.remainingMilliseconds}
            products={props.flashItems.map(item => ({ image: item.image, title: item.title, price: item.price, originalPrice: item.originPrice, unit: item.unit, benefit: item.hint, channelLabel: item.channelLabel }))}
            onProductPress={onFlashItemPress && (({ index }) => onFlashItemPress({ id: props.flashItems[index]!.id }))}
            onBuyPress={onFlashItemBuy && (({ index }) => onFlashItemBuy({ id: props.flashItems[index]!.id }))}
          />
        </div>}

      </div>
    )
  },
})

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
