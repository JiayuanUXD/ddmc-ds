import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, Pressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { categoryHeaderDef } from './category-header.contract.js'

export const categoryHeaderBlock = defineBlock({
  ...categoryHeaderDef,
  render: (props, ctx) => {
    const onCategorySelect = ctx.handler('categorySelect')
    const onSearchPress = ctx.handler('searchPress')
    const onAllPress = ctx.handler('allPress')

    return (
      <div
        className="shrink-0 flex flex-col relative overflow-hidden"
        style={{
          background: vars.homeHeader.bgGradient,
          paddingTop: vars.statusBar.height,
          paddingBottom: vars.space['3'],
        }}
      >
        {/* 搜索栏 */}
        <div
          className="box-border"
          style={{
            paddingLeft: vars.space['9'],
            paddingRight: vars.space['9'],
            paddingTop: vars.space['2'],
            paddingBottom: vars.space['2'],
          }}
        >
          <Pressable
            onPress={onSearchPress ? () => onSearchPress() : undefined}
            className="w-full flex items-center bg-card rounded-full"
            style={{
              height: vars.size['32'],
              paddingLeft: vars.space['9'],
              paddingRight: vars.space['9'],
              gap: vars.space['2'],
            }}
          >
            <Icon name="Search" size={16} />
            <span className="type-standard-14 text-secondary">
              {props.searchPlaceholder}
            </span>
          </Pressable>
        </div>

        {/* 一级分类横向滚动 */}
        <div className="relative flex items-center" style={{ height: vars.size['44'] }}>
          <div
            className="flex-1 flex items-center overflow-x-auto"
            style={{
              scrollbarWidth: 'none',
              paddingLeft: vars.space['8'],
              paddingRight: vars.space['42'],
              gap: vars.space['3'],
            }}
          >
            {props.categories.map((item) => {
              const isSelected = item.id === props.selectedId
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onCategorySelect?.({ id: item.id, label: item.label })}
                  className="shrink-0 flex items-center justify-center cursor-pointer border-none outline-none rounded-full"
                  style={{
                    height: vars.size['28'],
                    paddingLeft: vars.space['10'],
                    paddingRight: vars.space['10'],
                    backgroundColor: isSelected ? vars.color.bg.brand : 'transparent',
                  }}
                >
                  <span
                    className={
                      isSelected
                        ? 'type-standard-12 whitespace-nowrap text-inverse'
                        : 'type-standard-12 whitespace-nowrap text-primary'
                    }
                  >
                    {item.label}
                  </span>
                </button>
              )
            })}
          </div>

          {/* 右侧全部按钮 */}
          <button
            type="button"
            onClick={onAllPress ? () => onAllPress() : undefined}
            className="absolute right-0 top-0 bottom-0 flex items-center justify-center cursor-pointer border-none bg-card shadow-level-1 type-header-14 text-brand"
            style={{
              width: vars.size['36'],
            }}
          >
            全
          </button>
        </div>
      </div>
    )
  },
})

export default categoryHeaderBlock
