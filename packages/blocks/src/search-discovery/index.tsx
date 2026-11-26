import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { searchDiscoveryDef } from './search-discovery.contract.js'

function rankBadgeBg(rank: number): string {
  if (rank === 1) return vars.color.status.warning
  if (rank === 2) return vars.color.status.info
  if (rank === 3) return vars.color.member.gold
  return vars.color.text.tertiary
}

export const searchDiscoveryBlock = defineBlock({
  ...searchDiscoveryDef,
  render: (props, ctx) => {
    const onTagPress = ctx.handler('tagPress')
    const onClearHistory = ctx.handler('clearHistory')
    const onRefreshDiscovery = ctx.handler('refreshDiscovery')
    const onRankMorePress = ctx.handler('rankMorePress')
    const onRankItemPress = ctx.handler('rankItemPress')

    return (
      <div
        className="bg-card flex flex-col"
        style={{
          paddingBottom: vars.space['16'],
          gap: vars.space['12'],
        }}
      >
        {props.historyTags.length > 0 && (
          <section
            className="flex flex-col"
            style={{
              paddingLeft: vars.space['9'],
              paddingRight: vars.space['9'],
              paddingTop: vars.space['6'],
              gap: vars.space['9'],
            }}
          >
            <div className="flex items-center justify-between" style={{ minHeight: vars.size['32'] }}>
              <span className="type-header-14 text-primary">{props.historyTitle}</span>
              <OptionalPressable
                aria-label="清空搜索历史"
                onPress={onClearHistory && (() => onClearHistory())}
                className="hit-area-min-s relative flex items-center justify-center text-center cursor-pointer"
              >
                <Icon name="Trash can" size={16} className="icon-tertiary" />
              </OptionalPressable>
            </div>
            <div className="flex flex-wrap" style={{ columnGap: vars.space['9'], rowGap: vars.space['18'] }}>
              {props.historyTags.map((tag, idx) => (
                <OptionalPressable
                  key={`${tag}-${idx}`}
                  onPress={onTagPress && (() => onTagPress({ keyword: tag }))}
                  className="hit-area-min-y relative inline-flex items-center justify-center bg-page type-standard-12 text-primary cursor-pointer text-center"
                  style={{
                    minWidth: vars.size['44'],
                    borderRadius: vars.radius['6'],
                    paddingLeft: vars.space['10'],
                    paddingRight: vars.space['10'],
                    paddingTop: vars.space['6'],
                    paddingBottom: vars.space['6'],
                  }}
                >
                  {tag}
                </OptionalPressable>
              ))}
            </div>
          </section>
        )}

        {props.discoveryTags.length > 0 && (
          <section
            className="flex flex-col"
            style={{
              paddingLeft: vars.space['9'],
              paddingRight: vars.space['9'],
              paddingTop: vars.space['4'],
              gap: vars.space['9'],
            }}
          >
            <div className="flex items-center justify-between">
              <span className="type-header-14 text-primary">{props.discoveryTitle}</span>
              <OptionalPressable
                onPress={onRefreshDiscovery && (() => onRefreshDiscovery())}
                className="flex items-center justify-center text-center cursor-pointer type-standard-12 text-tertiary"
                style={{ height: vars.size['44'], gap: vars.space['3'] }}
              >
                <Icon name="Refresh" size={16} className="icon-tertiary" />
                <span>换一换</span>
              </OptionalPressable>
            </div>
            <div className="flex flex-wrap" style={{ columnGap: vars.space['9'], rowGap: vars.space['18'] }}>
              {props.discoveryTags.map((tag, idx) => (
                <OptionalPressable
                  key={`${tag}-${idx}`}
                  onPress={onTagPress && (() => onTagPress({ keyword: tag }))}
                  className="hit-area-min-y relative inline-flex items-center justify-center bg-page type-standard-12 text-primary cursor-pointer text-center"
                  style={{
                    minWidth: vars.size['44'],
                    borderRadius: vars.radius['6'],
                    paddingLeft: vars.space['10'],
                    paddingRight: vars.space['10'],
                    paddingTop: vars.space['6'],
                    paddingBottom: vars.space['6'],
                  }}
                >
                  {tag}
                </OptionalPressable>
              ))}
            </div>
          </section>
        )}

        {props.rankBoards.length > 0 && (
          <div
            className="flex overflow-x-auto"
            style={{
              paddingLeft: vars.space['9'],
              paddingRight: vars.space['9'],
              paddingTop: vars.space['6'],
              gap: vars.space['9'],
            }}
          >
            {props.rankBoards.map((board) => (
              <div
                key={board.id}
                className="w-3/4 shrink-0 flex flex-col overflow-hidden"
                style={{
                  borderRadius: vars.radius.card,
                  backgroundColor: board.tone === 'warm' ? vars.color.status.errorSubtle : vars.color.status.successSubtle,
                  padding: vars.space['6'],
                }}
              >
                <div
                  className="flex items-center justify-between"
                  style={{
                    paddingLeft: vars.space['6'],
                    paddingRight: vars.space['6'],
                    paddingTop: vars.space['6'],
                    paddingBottom: vars.space['9'],
                  }}
                >
                  <span className="type-header-16 text-primary">{board.title}</span>
                  <OptionalPressable
                    onPress={onRankMorePress && (() => onRankMorePress({ boardId: board.id }))}
                    className="hit-area-min-s relative flex items-center text-center cursor-pointer type-standard-12 text-secondary"
                    style={{ gap: vars.space['2'] }}
                  >
                    <span>更多</span>
                    <Icon name="Right 2" size={12} className="icon-secondary" />
                  </OptionalPressable>
                </div>

                <div
                  className="bg-card flex flex-col"
                  style={{
                    borderRadius: vars.radius['9'],
                    padding: vars.space['9'],
                    gap: vars.space['9'],
                  }}
                >
                  {board.items.map((item) => (
                    <OptionalPressable
                      key={item.id}
                      onPress={onRankItemPress && (() => onRankItemPress({ id: item.id, title: item.title }))}
                      className="flex w-full items-center text-left cursor-pointer"
                      style={{ gap: vars.space['9'] }}
                    >
                      <div
                        className="relative shrink-0 overflow-hidden bg-page"
                        style={{
                          width: vars.size['44'],
                          height: vars.size['44'],
                          borderRadius: vars.radius['6'],
                        }}
                      >
                        <img src={item.image} alt={item.title} className="block w-full h-full object-cover" />
                        <span
                          className="absolute top-0 left-0 type-header-10 text-inverse flex items-center justify-center"
                          style={{
                            width: vars.size['16'],
                            height: vars.size['16'],
                            borderBottomRightRadius: vars.radius['6'],
                            backgroundColor: rankBadgeBg(item.rank),
                          }}
                        >
                          {item.rank}
                        </span>
                      </div>

                      <div className="flex flex-1 min-w-0 flex-col" style={{ gap: vars.space['4'] }}>
                        <span className="type-standard-14 text-primary line-clamp-2">{item.title}</span>
                        {item.heatText && (
                          <span
                            className="inline-flex w-fit items-center type-standard-11 text-price"
                            style={{
                              backgroundColor: vars.color.status.errorSubtle,
                              borderRadius: vars.radius.full,
                              paddingLeft: vars.space['6'],
                              paddingRight: vars.space['6'],
                              paddingTop: vars.space['2'],
                              paddingBottom: vars.space['2'],
                              gap: vars.space['3'],
                            }}
                          >
                            <Icon name="Fire" size={12} className="text-price" />
                            <span>{item.heatText}</span>
                          </span>
                        )}
                        {item.price && (
                          <span className="type-price-14 text-price">¥{item.price}</span>
                        )}
                      </div>
                    </OptionalPressable>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    )
  },
})

export default searchDiscoveryBlock
