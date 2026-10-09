import { vars } from '@ddmc-ds/tokens'
import { LocationBar, StatusBar } from '@ddmc-ds/ui'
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

    // 接手 T8（复验收重要-8、§3 C2）：按设计稿「首页」页（Figma AJikPirZmrpaP59L6Gqhnn 19356:26329），首页头部最上方是白色图标的状态栏，随内容滚动；
    // 自身没有背景——透出 PrimaryTemplate heroImage 渲染的头图与遮罩。原来的绿色渐变 home-header.bg-gradient 没有出处，已删除。
    return (
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <StatusBar theme="light" />
        <div
          style={{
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
            onAddressPress={addressPress}
            onMessagePress={messagePress}
          />
          <SearchBar
            hotword={props.hotword}
            showAi={props.showAi}
            onSearch={search ? (p) => search(p) : undefined}
            onScanPress={scan}
            onAiPress={aiPress}
          />
        </div>
      </div>
    )
  },
})

export default homeHeaderBlock
