import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { searchSuggestListDef } from './search-suggest-list.contract.js'

const dividerLine = `${vars.size['0-5']} solid ${vars.color.border.divider}`

function renderHighlighted(text: string, query: string) {
  if (!query) return text
  const index = text.indexOf(query)
  if (index === -1) return text
  return (
    <>
      {text.slice(0, index)}
      <span className="text-brand">{query}</span>
      {text.slice(index + query.length)}
    </>
  )
}

export const searchSuggestListBlock = defineBlock({
  ...searchSuggestListDef,
  render: (props, ctx) => {
    const onQuickTagPress = ctx.handler('quickTagPress')
    const onSuggestPress = ctx.handler('suggestPress')

    return (
      <div className="bg-card flex flex-col">
        {props.quickTags.length > 0 && (
          <div
            className="flex items-center overflow-x-auto"
            style={{
              paddingLeft: vars.space['12'],
              paddingRight: vars.space['12'],
              paddingTop: vars.space['10'],
              paddingBottom: vars.space['10'],
              gap: vars.space['8'],
            }}
          >
            <span className="type-header-12 text-primary shrink-0">{props.quickTitle}</span>
            {props.quickTags.map((tag) => (
              <OptionalPressable
                key={tag}
                onPress={onQuickTagPress && (() => onQuickTagPress({ keyword: tag }))}
                className="hit-area-min-y relative inline-flex items-center justify-center bg-page type-standard-12 text-primary shrink-0 cursor-pointer text-center"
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
        )}

        <div className="flex flex-col" style={{ paddingLeft: vars.space['12'], paddingRight: vars.space['12'] }}>
          {props.suggestions.map((item, idx) => {
            const showDivider = idx + 1 < props.suggestions.length
            return (
            <OptionalPressable
              key={item}
              onPress={onSuggestPress && (() => onSuggestPress({ keyword: item }))}
              className="flex w-full items-center text-left type-standard-14 text-primary cursor-pointer"
              style={{
                minHeight: vars.size['44'],
                borderBottom: showDivider ? dividerLine : undefined,
              }}
            >
              <span>{renderHighlighted(item, props.query)}</span>
            </OptionalPressable>
            )
          })}
        </div>
      </div>
    )
  },
})

export default searchSuggestListBlock
