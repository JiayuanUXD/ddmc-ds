import { vars } from '@ddmc-ds/tokens'
import { OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { homeBannerDef } from './home-banner.contract.js'

export const homeBannerBlock = defineBlock({
  ...homeBannerDef,
  render: (props, ctx) => {
    const bannerPress = ctx.handler('bannerPress')
    return (
      <div
        style={{
          paddingLeft: vars.space['9'],
          paddingRight: vars.space['9'],
          marginTop: vars.space['12'],
          boxSizing: 'border-box',
        }}
      >
        <OptionalPressable
          aria-label={props.alt}
          onPress={bannerPress && (() => bannerPress({ index: 0 }))}
          style={{
            borderRadius: vars.radius['9'],
            overflow: 'hidden',
            display: 'block',
            width: '100%',
          }}
        >
          <img
            src={props.image}
            alt={props.alt}
            style={{
              width: '100%',
              display: 'block',
              objectFit: 'cover',
            }}
          />
        </OptionalPressable>
      </div>
    )
  },
})

export default homeBannerBlock
