import { vars } from '@ddmc-ds/tokens'
import { IconGrid } from '@ddmc-ds/biz'
import { defineBlock } from '../define.js'
import { homeIconGridDef } from './home-icon-grid.contract.js'

export const homeIconGridBlock = defineBlock({
  ...homeIconGridDef,
  render: (props, ctx) => {
    const itemPress = ctx.handler('itemPress')
    return (
      <div
        style={{
          background: vars.iconGrid.blockBgGradient,
          borderRadius: `${vars.radius['12']} ${vars.radius['12']} 0 0`,
          marginTop: vars.space['9'],
          boxSizing: 'border-box',
        }}
      >
        <IconGrid
          items={props.items.map((i) => ({
            id: i.id,
            label: i.label,
            icon: i.icon,
            badge: i.badge,
            iconSize: i.small ? '38' : '48',
          }))}
          columns={props.columns}
          activePage={props.activePage}
          totalPages={props.totalPages}
          onItemPress={itemPress && ((payload) => itemPress(payload))}
          style={{
            backgroundColor: 'transparent',
            borderRadius: vars.radius['0'],
            paddingBottom: vars.space['0'],
          }}
        />
      </div>
    )
  },
})

export default homeIconGridBlock
