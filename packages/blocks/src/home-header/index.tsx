import { vars } from '@ddmc-ds/tokens'
import { LocationBar } from '@ddmc-ds/ui'
import { SearchBar } from '@ddmc-ds/biz'
import { defineBlock } from '../define.js'
import { homeHeaderDef } from './home-header.contract.js'

export const homeHeaderBlock = defineBlock({
  ...homeHeaderDef,
  render: (props, ctx) => {
    const addressPress = ctx.handler('addressPress')
    const messagePress = ctx.handler('messagePress')
    const search = ctx.handler('search')
    const scan = ctx.handler('scan')
    const aiPress = ctx.handler('aiPress')

    return (
      <div
        style={{
          background: vars.homeHeader.bgGradient,
          paddingTop: vars.statusBar.height,
          paddingBottom: vars.space['9'],
          display: 'flex',
          flexDirection: 'column',
          gap: vars.space['9'],
          boxSizing: 'border-box',
        }}
      >
        <LocationBar
          address={props.address}
          site={props.site}
          onAddressPress={addressPress ? () => addressPress({}) : undefined}
          onMessagePress={messagePress ? () => messagePress({}) : undefined}
        />
        <SearchBar
          hotword={props.hotword}
          showAi={props.showAi}
          onSearch={search ? (p) => search(p) : undefined}
          onScanPress={scan ? () => scan({}) : undefined}
          onAiPress={aiPress ? () => aiPress({}) : undefined}
        />
      </div>
    )
  },
})

export default homeHeaderBlock
