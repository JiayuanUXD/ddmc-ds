import { vars } from '@ddmc-ds/tokens'
import { DingdongFeatures } from '@ddmc-ds/biz'
import { defineBlock } from '../define.js'
import { homeFeaturesDef } from './home-features.contract.js'

export const homeFeaturesBlock = defineBlock({
  ...homeFeaturesDef,
  render: (props, ctx) => {
    const activityPress = ctx.handler('activityPress')
    const tilePress = ctx.handler('tilePress')
    return (
      <div
        style={{
          marginTop: vars.space['9'],
          boxSizing: 'border-box',
        }}
      >
        <DingdongFeatures
          activityText={props.activityText}
          tiles={props.tiles}
          onActivityPress={activityPress}
          onTilePress={tilePress && ((p) => tilePress(p))}
        />
      </div>
    )
  },
})

export default homeFeaturesBlock
