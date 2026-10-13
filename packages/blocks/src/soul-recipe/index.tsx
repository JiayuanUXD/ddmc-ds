import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable, TintedImg } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { soulRecipeDef } from './soul-recipe.contract.js'
import difficultyIcon from './assets/difficulty.svg'
import playIcon from './assets/play.svg'

export const soulRecipeBlock = defineBlock({
  ...soulRecipeDef,
  render: (props, ctx) => {
    const recipePress = ctx.handler('recipePress')

    return (
      <div
        style={{
          margin: `${vars.space.page.gutter} ${vars.space.page.gutter} 0`,
          background: vars.color.bg.card,
          borderRadius: vars.radius.card,
          padding: `${vars.space['18']} ${vars.space.card.padding}`,
          display: 'flex',
          flexDirection: 'column',
          gap: vars.space['12'],
          overflow: 'hidden',
        }}
      >
        <div style={{ font: vars.text.header['16'], color: vars.color.text.primary }}>{props.title}</div>
        <div
          className="scrollbar-none"
          style={{
            display: 'flex',
            gap: vars.space['9'],
            overflowX: 'auto',
            margin: `0 calc(${vars.space.card.padding} * -1)`,
            padding: `0 ${vars.space.card.padding}`,
          }}
        >
          {props.recipes.map((c, i) => (
            // 接手 T2 修复轮 1（评审 I-1）：text-left——绑定了 recipePress 时菜谱卡渲染成原生 <button>，默认文字居中，菜谱名跟着居中；
            // 菜谱名要靠左
            <OptionalPressable
              key={`${c.title}-${i}`}
              onPress={recipePress && (() => recipePress({ title: c.title, index: i }))}
              className="flex shrink-0 flex-col cursor-pointer text-left"
              style={{ width: vars.soulRecipe.cardWidth, gap: vars.space['18'] }}
            >
              {/* 菜谱封面 */}
              <div
                style={{
                  position: 'relative',
                  height: vars.soulRecipe.coverHeight,
                  borderRadius: vars.radius.card,
                  overflow: 'hidden',
                }}
              >
                <img
                  src={c.cover}
                  alt=""
                  className="absolute inset-0 block w-full h-full object-cover"
                />
                <div
                  className="absolute inset-0"
                  style={{ backgroundImage: vars.soulRecipe.coverDimGradient }}
                />
                {c.coverText && (
                  <div
                    className="absolute left-0 right-0 text-center whitespace-nowrap"
                    style={{
                      top: vars.soulRecipe.coverTextTop,
                      font: vars.soulRecipe.coverText,
                      color: vars.color.text.inverse,
                      textShadow: vars.soulRecipe.coverTextShadow,
                    }}
                  >
                    {c.coverText}
                  </div>
                )}
                {c.hasVideo && (
                  <img
                    src={playIcon}
                    alt="播放"
                    className="absolute"
                    style={{
                      top: vars.space['10'],
                      right: vars.space['12'],
                      width: vars.soulRecipe.playIconSize,
                      height: vars.soulRecipe.playIconSize,
                    }}
                  />
                )}
                {(c.ingredientImage || c.ingredientTag || c.quote) && (
                  <div
                    className="absolute left-0 right-0 bottom-0 flex items-center"
                    style={{
                      gap: vars.space['6'],
                      padding: `${vars.space['6']} ${vars.space['4']} ${vars.space['6']} ${vars.space['6']}`,
                      borderRadius: vars.radius.card,
                      backgroundImage: vars.soulRecipe.ingredientBarGradient,
                    }}
                  >
                    {c.ingredientImage && (
                      <img
                        src={c.ingredientImage}
                        alt=""
                        className="shrink-0 object-cover box-border"
                        style={{
                          width: vars.size['36'],
                          height: vars.size['36'],
                          borderRadius: vars.radius['8'],
                          border: `${vars.soulRecipe.imageBorderWidth} solid ${vars.soulRecipe.imageStroke}`,
                        }}
                      />
                    )}
                    <div className="flex flex-1 min-w-0 flex-col items-start" style={{ gap: vars.space['6'] }}>
                      {c.ingredientTag && (
                        <span
                          className="flex items-center whitespace-nowrap box-border"
                          style={{
                            height: vars.size['14'],
                            padding: `${vars.space['1']} ${vars.space['2']}`,
                            borderRadius: vars.radius['3'],
                            background: vars.soulRecipe.chipBg,
                            color: vars.soulRecipe.chipLabelText,
                            font: vars.text.standard['11'],
                          }}
                        >
                          <Icon name="like" size={12} />
                          <span>{c.ingredientTag}</span>
                        </span>
                      )}
                      {c.quote && (
                        <span
                          className="max-w-full truncate whitespace-nowrap"
                          style={{
                            font: vars.text.standard['12'],
                            color: vars.soulRecipe.descriptionText,
                            textShadow: vars.soulRecipe.quoteTextShadow,
                          }}
                        >
                          {c.quote}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* 菜谱信息 */}
              <div className="flex flex-col" style={{ gap: vars.space['15'] }}>
                <div className="flex flex-col" style={{ gap: vars.space['9'], padding: `0 ${vars.space['6']}` }}>
                  <div
                    className="truncate whitespace-nowrap"
                    style={{ font: vars.text.header['16'], color: vars.color.text.primary }}
                  >
                    {c.title}
                  </div>
                  <div className="flex items-center overflow-hidden" style={{ gap: vars.space['24'] }}>
                    <span
                      className="flex items-center shrink-0 whitespace-nowrap"
                      style={{
                        gap: vars.space['3'],
                        font: vars.text.standard['14'],
                        color: vars.color.text.primary,
                      }}
                    >
                      <Icon name="User" size={16} />
                      {c.cookCount}人跟做
                    </span>
                    <span
                      className="flex items-center shrink-0 whitespace-nowrap"
                      style={{
                        gap: vars.space['3'],
                        font: vars.text.standard['14'],
                        color: vars.color.text.primary,
                      }}
                    >
                      <Icon name="Time Circle" size={16} />
                      {c.duration}分钟
                    </span>
                    <span
                      className="flex items-center shrink-0 whitespace-nowrap"
                      style={{
                        gap: vars.space['3'],
                        font: vars.text.standard['14'],
                        color: vars.color.text.primary,
                      }}
                    >
                      {/* 难度图标切图 #1A1A1A：夜间换成主要图标色的单色图层（没有夜间稿，按对照表 #1A1A1A → #F9F9F9，组件暗黑模式 D4） */}
                      <TintedImg
                        src={difficultyIcon}
                        tint={vars.color.icon.primary}
                        alt=""
                        style={{
                          width: vars.size['14'],
                          height: vars.size['14'],
                          margin: `0 ${vars.space['1']}`,
                        }}
                      />
                      {c.difficulty}
                    </span>
                  </div>
                </div>
                <div className="flex items-center" style={{ gap: vars.space['6'], padding: `0 ${vars.space['6']}` }}>
                  {c.authorAvatar && (
                    <img
                      src={c.authorAvatar}
                      alt=""
                      style={{
                        width: vars.size['18'],
                        height: vars.size['18'],
                        borderRadius: vars.radius.full,
                        flexShrink: 0,
                        objectFit: 'cover',
                      }}
                    />
                  )}
                  <span
                    className="whitespace-nowrap"
                    style={{ font: vars.text.standard['12'], color: vars.color.text.secondary }}
                  >
                    {c.authorName}
                  </span>
                </div>
              </div>
            </OptionalPressable>
          ))}
        </div>
      </div>
    )
  },
})

export default soulRecipeBlock
