import { vars } from '@ddmc-ds/tokens'
import { TodayFrenzy } from '@ddmc-ds/biz'
import { defineBlock } from '../define.js'
import { homeTodayFrenzyDef } from './home-today-frenzy.contract.js'

export const homeTodayFrenzyBlock = defineBlock({
  ...homeTodayFrenzyDef,
  render: (props, ctx) => {
    const morePress = ctx.handler('morePress')
    const flipPress = ctx.handler('flipPress')
    const select = ctx.handler('select')
    return (
      <div
        style={{
          marginTop: vars.space['9'],
          boxSizing: 'border-box',
        }}
      >
        <TodayFrenzy
          session={props.session}
          countdownHours={props.countdownHours}
          countdownMinutes={props.countdownMinutes}
          countdownSeconds={props.countdownSeconds}
          subtitle={props.subtitle}
          flipCount={props.flipCount}
          products={props.products}
          onMorePress={morePress}
          onFlipPress={flipPress}
          onSelect={select && ((p) => select(p))}
        />
      </div>
    )
  },
})

export default homeTodayFrenzyBlock
