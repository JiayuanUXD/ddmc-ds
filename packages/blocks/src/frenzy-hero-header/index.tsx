import React, { useState } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, Menu, OptionalPressable } from '@ddmc-ds/ui'
import { FrenzyHeader, FrenzyFlipEntry, type FrenzyHeaderProps } from '@ddmc-ds/biz'
import { defineBlock } from '../define.js'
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

        <div
          className="flex items-center justify-center"
          style={{ gap: vars.space['6'], paddingTop: vars.space['2'] }}
        >
          <span className="type-header-20 text-inverse">{props.bannerLead}</span>
          <Icon name="Right 2" size={16} className="icon-inverse" />
        </div>

        <div style={{ paddingLeft: vars.space['9'], paddingRight: vars.space['9'] }}>
          <div
            className="bg-card grid grid-cols-3"
            style={{
              borderRadius: vars.radius.card,
              padding: vars.space['8'],
              gap: vars.space['8'],
            }}
          >
            {props.flashItems.map((item) => (
              <OptionalPressable
                key={item.id}
                onPress={onFlashItemPress && (() => onFlashItemPress({ id: item.id }))}
                className="flex flex-col text-left cursor-pointer"
                style={{ gap: vars.space['4'] }}
              >
                <img
                  src={item.image}
                  alt={item.title}
                  className="w-full aspect-square object-cover bg-page"
                  style={{ borderRadius: vars.radius['8'] }}
                />
                <span className="type-standard-12 text-primary line-clamp-2">{item.title}</span>
                <span className="type-standard-10 text-price truncate">{item.hint}</span>
                <div
                  className="flex items-center justify-between"
                  style={{
                    background: vars.gradient.promoRed,
                    borderRadius: vars.radius.full,
                    paddingLeft: vars.space['6'],
                    paddingRight: vars.space['3'],
                    paddingTop: vars.space['3'],
                    paddingBottom: vars.space['3'],
                  }}
                >
                  <div className="flex flex-col">
                    <span className="type-price-12 text-inverse">{`¥${item.price}`}</span>
                    <span className="type-strike-10 text-inverse" style={{ opacity: vars.opacity.mask }}>
                      {`¥${item.originPrice}`}
                    </span>
                  </div>
                  <span
                    className="bg-card type-header-10 text-price"
                    style={{
                      borderRadius: vars.radius.full,
                      paddingLeft: vars.space['5'],
                      paddingRight: vars.space['5'],
                      paddingTop: vars.space['2'],
                      paddingBottom: vars.space['2'],
                    }}
                  >
                    闭眼买
                  </span>
                </div>
              </OptionalPressable>
            ))}
          </div>
        </div>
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
