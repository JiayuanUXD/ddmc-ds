import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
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
          background: vars.categoryHeader.bgGradient,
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
          <OptionalPressable
            aria-label={props.searchPlaceholder}
            onPress={onSearchPress}
            className="w-full flex items-center bg-card rounded-full text-left"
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
          </OptionalPressable>
        </div>

        {/* 一级分类横向滚动 */}
        <div className="relative flex items-center" style={{ height: vars.categoryHeader.categoryRowHeight }}>
          {/* 接手 T7：一级分类是一组互斥的选中项，用 tablist/tab + aria-selected 报出当前选中（以前只有视觉高亮，读屏与测试都看不出选中了哪个） */}
          <div
            role="tablist"
            aria-label="一级分类"
            className="flex-1 flex items-center overflow-x-auto"
            style={{
              scrollbarWidth: 'none',
              paddingLeft: vars.categoryHeader.listPaddingLeft,
              paddingRight: vars.categoryHeader.listPaddingRight,
              paddingTop: vars.categoryHeader.listPaddingTop,
              height: vars.categoryHeader.categoryRowHeight,
              boxSizing: 'border-box',
            }}
          >
            {props.categories.map((item) => {
              const isSelected = item.id === props.selectedId
              const iconSrc = isSelected ? (item.selectedIcon ?? item.icon) : (item.icon ?? item.selectedIcon)
              return (
                <OptionalPressable
                  key={item.id}
                  role="tab"
                  aria-selected={isSelected}
                  onPress={onCategorySelect && (() => onCategorySelect({ id: item.id, label: item.label }))}
                  className="shrink-0 flex flex-col items-center justify-end cursor-pointer bg-transparent text-center"
                  style={{
                    width: vars.categoryHeader.itemWidth,
                    height: vars.categoryHeader.itemHeight,
                    gap: vars.categoryHeader.itemGap,
                    padding: 0,
                  }}
                >
                  {iconSrc && (
                    <div
                      className="flex items-end justify-center shrink-0"
                      style={{
                        width: vars.categoryHeader.itemWidth,
                        height: vars.categoryHeader.iconBoxHeight,
                      }}
                    >
                      <img
                        src={iconSrc}
                        alt=""
                        style={{
                          width: isSelected ? vars.categoryHeader.iconSizeSelected : vars.categoryHeader.iconSize,
                          height: isSelected ? vars.categoryHeader.iconSizeSelected : vars.categoryHeader.iconSize,
                          objectFit: 'contain',
                          display: 'block',
                        }}
                      />
                    </div>
                  )}
                  <div
                    className="flex items-center justify-center shrink-0"
                    style={{
                      height: vars.categoryHeader.labelHeight,
                      paddingLeft: vars.categoryHeader.labelPaddingX,
                      paddingRight: vars.categoryHeader.labelPaddingX,
                      borderRadius: vars.categoryHeader.labelRadius,
                      backgroundColor: isSelected ? vars.color.bg.brand : 'transparent',
                    }}
                  >
                    <span
                      className={
                        isSelected
                          ? 'type-standard-11 whitespace-nowrap text-inverse'
                          : 'type-standard-11 whitespace-nowrap text-primary'
                      }
                    >
                      {item.label}
                    </span>
                  </div>
                </OptionalPressable>
              )
            })}
          </div>

          {/* 右侧全部按钮 */}
          <OptionalPressable
            onPress={onAllPress}
            className="hit-area-min-s absolute right-0 top-0 bottom-0 flex flex-col items-center justify-center cursor-pointer bg-card shadow-level-1 type-standard-12 text-center text-brand"
            style={{
              width: vars.categoryHeader.allButtonWidth,
            }}
          >
            <span>全</span>
            <span>部</span>
          </OptionalPressable>
        </div>
      </div>
    )
  },
})

export default categoryHeaderBlock
