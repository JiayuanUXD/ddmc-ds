import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable, StatusBar } from '@ddmc-ds/ui'
import { HomeHeaderActions } from './HomeHeaderActions.js'
import { LocationBar, SearchBar } from '@ddmc-ds/biz'
import { defineBlock } from '../define.js'
import { homeHeaderDef } from './home-header.contract.js'

const PILL = 'hit-area-min-y relative flex items-center rounded-full cursor-pointer'
const TAG = 'flex shrink-0 items-center justify-center bg-brand type-header-12 text-inverse rounded-full px-12'

export const homeHeaderBlock = defineBlock({
  ...homeHeaderDef,
  render: (props, ctx) => {
    const addressPress = ctx.handler('addressPress')
    const messagePress = ctx.handler('messagePress')
    const search = ctx.handler('search')
    const scan = ctx.handler('scan')
    const aiPress = ctx.handler('aiPress')
    const promptPress = ctx.handler('promptPress')

    if (props.scrolled) {
      return (
        <div className="bg-card flex flex-col px-12 pb-8 gap-8" style={{ paddingTop: vars.statusBar.height }}>
          <div className="flex items-center h-44 gap-8">
            <OptionalPressable
              onPress={addressPress && (() => addressPress())}
              className={`${PILL} shrink-0 text-center bg-page h-32 px-10 gap-4`}
            >
              <Icon name="Location" size={12} className="icon-brand" />
              <span className="type-standard-12 text-brand whitespace-nowrap">{props.deliveryText ?? '可约09:30配送'}</span>
            </OptionalPressable>

            <OptionalPressable
              onPress={search && (() => search({ keyword: props.hotword }))}
              className={`${PILL} flex-1 min-w-0 justify-between text-left bg-card h-32 pl-10 pr-3 gap-6`}
              style={{ boxShadow: `inset 0 0 0 ${vars.size['1']} ${vars.color.brand.default}` }}
            >
              <div className="flex items-center min-w-0 flex-1 gap-6">
                <Icon name="Search" size={16} className="icon-brand" />
                <span className="type-standard-14 text-secondary truncate">{props.hotword}</span>
              </div>
              <span className={`${TAG} h-24`}>搜索</span>
            </OptionalPressable>
          </div>

          {props.promptText && (
            <div className="flex items-center justify-between bg-mask rounded-full pl-12 pr-6 min-h-44 gap-8">
              <span className="type-standard-12 text-inverse truncate flex-1 min-w-0">{props.promptText}</span>
              {props.promptAction && (
                <OptionalPressable
                  onPress={promptPress && (() => promptPress())}
                  className={`${PILL} ${TAG} text-center h-28 min-w-44`}
                >
                  {props.promptAction}
                </OptionalPressable>
              )}
            </div>
          )}
        </div>
      )
    }

    // 接手 T8（复验收重要-8、§3 C2）：首页头部最上方是白色图标的状态栏，随内容滚动；
    // 自身没有背景——透出 PrimaryTemplate heroImage 渲染的头图与遮罩。原来的绿色渐变 home-header.bg-gradient 没有出处，已删除。
    return (
      <div className="flex flex-col">
        <StatusBar theme="light" />
        <div className="flex flex-col pb-9 gap-9 box-border">
          <div className="relative flex w-full items-center justify-between px-9 h-24">
            <LocationBar address={props.address} site={props.site} onAddressPress={addressPress} />
            <HomeHeaderActions onMessagePress={messagePress} />
          </div>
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
