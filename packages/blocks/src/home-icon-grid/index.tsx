import { vars } from '@ddmc-ds/tokens'
import { IconGrid, type IconGridItem } from '@ddmc-ds/biz'
import { defineBlock } from '../define.js'
import { homeIconGridDef, type homeIconGridItemSchema } from './home-icon-grid.contract.js'
import type { z } from 'zod'

function toIconGridItem(i: z.infer<typeof homeIconGridItemSchema>): IconGridItem {
  return {
    id: i.id,
    label: i.label,
    icon: i.icon,
    badge: i.badge,
    iconSize: i.small === undefined ? undefined : i.small ? '38' : '48',
  }
}

export const homeIconGridBlock = defineBlock({
  ...homeIconGridDef,
  render: (props, ctx) => {
    const itemPress = ctx.handler('itemPress')
    const pages = props.pages?.map((page) => page.map(toIconGridItem))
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
          items={props.items.map(toIconGridItem)}
          pages={pages}
          columns={props.columns}
          activePage={props.activePage}
          totalPages={pages ? pages.length : props.totalPages}
          onSelect={itemPress && ((payload) => itemPress(payload))}
          style={{
            backgroundColor: 'transparent',
            borderRadius: vars.radius['0'],
            paddingBottom: 0,
          }}
        />
      </div>
    )
  },
})

export default homeIconGridBlock
