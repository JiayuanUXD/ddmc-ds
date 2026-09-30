import { useState } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon } from '@ddmc-ds/ui'
import { IngredientBadge } from '@ddmc-ds/biz'
import { defineBlock } from '../define.js'
import {
  ingredientNutritionDef,
  type IngredientNutritionProps,
  type NutritionSpec,
} from './ingredient-nutrition.contract.js'
import checkIcon from './assets/check.svg'

function NutritionColumn({
  header,
  values,
  isFirstCol,
}: {
  header: string
  values: string[]
  isFirstCol?: boolean
}) {
  return (
    <div
      data-col={header}
      style={{
        flexShrink: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: vars.space['6'],
        padding: isFirstCol
          ? `0 ${vars.ingredientNutrition.tableFirstColPaddingRight} ${vars.space['9']} ${vars.space['10']}`
          : `0 ${vars.space['10']} ${vars.space['9']} ${vars.space['9']}`,
        borderRight: isFirstCol
          ? `${vars.ingredientNutrition.firstColBorderWidth} solid ${vars.color.border.subtle}`
          : undefined,
        font: vars.text.standard['14'],
        textAlign: 'center',
      }}
    >
      <div
        style={{
          height: vars.size['36'],
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          font: vars.text.paragraph['14'],
          color: vars.color.text.primary,
          whiteSpace: 'pre-line',
        }}
      >
        {header}
      </div>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: vars.space['9'],
          font: vars.text.paragraph['14'],
          color: vars.color.text.secondary,
          whiteSpace: 'nowrap',
        }}
      >
        {values.map((v, i) => (
          <span key={i}>{v}</span>
        ))}
      </div>
    </div>
  )
}

function NutritionTableSection({
  props,
  onSpecChange,
}: {
  props: IngredientNutritionProps
  onSpecChange?: (spec: string) => void
}) {
  const [current, setCurrent] = useState(
    props.currentSpec && props.specs.some((g) => g.name === props.currentSpec)
      ? props.currentSpec
      : props.specs[0].name,
  )

  const activeSpec: NutritionSpec = props.specs.find((x) => x.name === current) ?? props.specs[0]

  const handleSwitch = (name: string) => {
    setCurrent(name)
    onSpecChange?.(name)
  }

  return (
    <div style={{ paddingTop: vars.space['6'], display: 'flex', flexDirection: 'column', gap: vars.space['12'] }}>
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <span
          style={{
            flex: 1,
            minWidth: 0,
            font: vars.ingredientNutrition.titleText,
            color: vars.color.text.primary,
          }}
        >
          营养成分表
        </span>
        {props.specs.length > 1 && (
          <div
            style={{
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              padding: vars.space['1'],
              borderRadius: vars.ingredientNutrition.switcherRadius,
              background: vars.ingredientNutrition.switcherBg,
            }}
          >
            {props.specs.map((x) => {
              const on = x.name === current
              return (
                <span
                  key={x.name}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleSwitch(x.name)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      handleSwitch(x.name)
                    }
                  }}
                  style={{
                    padding: `${vars.space['3']} ${vars.space['9']}`,
                    borderRadius: on ? vars.ingredientNutrition.switcherActiveRadius : vars.radius['4'],
                    background: on ? vars.color.bg.card : undefined,
                    font: vars.text.standard['12'],
                    whiteSpace: 'nowrap',
                    cursor: 'pointer',
                    color: on ? vars.color.brand.default : vars.color.text.primary,
                  }}
                  data-active={on}
                >
                  {x.name}
                </span>
              )
            })}
          </div>
        )}
      </div>
      <div
        style={{
          position: 'relative',
          borderRadius: vars.radius['12'],
          overflow: 'hidden',
          background: vars.ingredientNutrition.cardBg,
        }}
      >
        <div
          className="scrollbar-none"
          style={{
            display: 'flex',
            alignItems: 'center',
            padding: `${vars.space['6']} 0`,
            overflowX: 'auto',
            scrollbarWidth: 'none',
          }}
        >
          <NutritionColumn
            header={props.tableHeader}
            values={activeSpec.rows.map((r) => r.name)}
            isFirstCol
          />
          {props.nutrients.map((item, i) => (
            <NutritionColumn
              key={item}
              header={item}
              values={activeSpec.rows.map((r) => r.values[i] ?? '')}
            />
          ))}
        </div>
        {/* 右侧渐隐遮罩 */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            width: vars.ingredientNutrition.tableFadeWidth,
            pointerEvents: 'none',
            backgroundImage: vars.ingredientNutrition.rightFadeGradient,
          }}
        />
      </div>
    </div>
  )
}

export const ingredientNutritionBlock = defineBlock({
  ...ingredientNutritionDef,
  render: (props, ctx) => {
    const specChange = ctx.handler('specChange')
    const cleanBadgePress = ctx.handler('cleanBadgePress')
    const infoPress = ctx.handler('infoPress')
    const ingredientPress = ctx.handler('ingredientPress')

    return (
      <div
        style={{
          margin: `${vars.space['9']} ${vars.space['9']} 0`,
          background: vars.color.bg.card,
          borderRadius: vars.radius['12'],
          overflow: 'hidden',
          padding: `${vars.space['18']} ${vars.space['9']}`,
          display: 'flex',
          flexDirection: 'column',
          gap: vars.space['12'],
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: vars.space['12'] }}>
          <span
            style={{
              flex: 1,
              minWidth: 0,
              font: vars.text.header['16'],
              color: vars.color.text.primary,
            }}
          >
            配料表
          </span>
          <IngredientBadge
            label={props.cleanBadge}
            onPress={cleanBadgePress && (() => cleanBadgePress())}
          />
        </div>
        <div
          style={{
            background: vars.ingredientNutrition.cardBg,
            borderRadius: vars.radius['12'],
            padding: `${vars.space['12']} ${vars.space['9']}`,
          }}
        >
          <p
            style={{
              margin: 0,
              font: vars.text.paragraph['14Loose'],
              color: vars.color.text.primary,
              textAlign: 'justify',
            }}
          >
            {props.ingredients.map((seg, i) =>
              seg.highlight ? (
                <span
                  key={i}
                  data-highlight="true"
                  role={ingredientPress ? 'button' : undefined}
                  tabIndex={ingredientPress ? 0 : undefined}
                  onClick={ingredientPress && (() => ingredientPress({ ingredient: seg.text }))}
                  onKeyDown={
                    ingredientPress
                      ? (e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            ingredientPress({ ingredient: seg.text })
                          }
                        }
                      : undefined
                  }
                  style={{
                    color: vars.color.brand.pressed,
                    cursor: ingredientPress ? 'pointer' : undefined,
                    textAlign: 'left',
                  }}
                >
                  {seg.text}
                  {/* Figma 说明icon 约 6×6 放大镜叠在文字右上角 */}
                  <span style={{ position: 'relative' }}>
                    <span
                      data-hint-icon
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        width: vars.size['6'],
                        height: vars.size['6'],
                        lineHeight: 0,
                      }}
                    >
                      <span
                        style={{
                          display: 'inline-flex',
                          transform: 'scale(0.5)',
                          transformOrigin: '0 0',
                        }}
                      >
                        <Icon name="Search" size={12} />
                      </span>
                    </span>
                  </span>
                </span>
              ) : (
                <span key={i}>{seg.text}</span>
              ),
            )}
          </p>
        </div>
        <NutritionTableSection
          props={props}
          onSpecChange={specChange ? (spec) => specChange({ spec }) : undefined}
        />
        {props.features.length > 0 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              columnGap: vars.space['18'],
              rowGap: vars.space['6'],
            }}
          >
            {props.features.map((t, i) => (
              <span key={t} style={{ display: 'flex', alignItems: 'center', gap: vars.space['9'] }}>
                <span
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: vars.space['3'],
                    font: vars.text.standard['14'],
                    color: vars.color.text.primary,
                    whiteSpace: 'nowrap',
                  }}
                >
                  <img
                    src={checkIcon}
                    alt=""
                    style={{
                      width: vars.size['10'],
                      height: vars.size['10'],
                      flexShrink: 0,
                      display: 'block',
                    }}
                  />
                  {t}
                </span>
                {i === props.features.length - 1 && (
                  <span
                    role={infoPress ? 'button' : undefined}
                    tabIndex={infoPress ? 0 : undefined}
                    onClick={infoPress && (() => infoPress())}
                    onKeyDown={
                      infoPress
                        ? (e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault()
                              infoPress()
                            }
                          }
                        : undefined
                    }
                    style={{
                      color: vars.color.brand.default,
                      display: 'flex',
                      cursor: infoPress ? 'pointer' : undefined,
                    }}
                  >
                    <Icon name="Info circle" size={16} />
                  </span>
                )}
              </span>
            ))}
          </div>
        )}
      </div>
    )
  },
})
