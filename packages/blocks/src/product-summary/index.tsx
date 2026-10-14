import type { ReactNode } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable, Tag, TintedImg } from '@ddmc-ds/ui'
import { MindBelt, Price } from '@ddmc-ds/biz'
import { defineBlock } from '../define.js'
import { productSummaryDef } from './product-summary.contract.js'
import sincerityCardImg from './assets/sincerity-card.png'
import specAvatarIcon from './assets/spec-avatar-icon.svg'

const smallPillBorder = { borderWidth: vars.size['0-5'], borderStyle: 'solid' as const, borderColor: vars.color.border.default }
const laneFade = `linear-gradient(to right, transparent, ${vars.color.bg.page})`

/** 真诚卡文案：命中 highlight 子串时用品牌绿强调（不区分大小写以外不做特殊匹配） */
function SincerityText({ text, highlight }: { text: string; highlight?: string }): ReactNode {
  const i = highlight ? text.indexOf(highlight) : -1
  if (!highlight || i < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, i)}
      <span className="text-brand">{highlight}</span>
      {text.slice(i + highlight.length)}
    </>
  )
}

export const productSummaryBlock = defineBlock({
  ...productSummaryDef,
  render: (props, ctx) => {
    // final-fix D4：beltPress/specPress 只有在页面绑定了对应事件时才可交互——MindBelt 的心智专区入口
    // 已经是 OptionalPressable-based（onPress 可选），这里只需要把无条件回调换成 ctx.handler 的结果；
    // 规格胶囊此前直接用 Pressable（恒真可交互），改用 OptionalPressable 让它在未绑定时也能变不可交互。
    const beltPress = ctx.handler('beltPress')
    const specPress = ctx.handler('specPress')
    return (
      <div className="pt-6 px-page-gutter">
        <MindBelt label={props.beltLabel} onPress={beltPress && (() => beltPress())} />
        {/* 白色信息卡从腰封往上叠 radius.card 的高度，盖住腰封底部圆角（腰封已经是 rounded-t-card） */}
        <div className="relative -mt-12 flex flex-col gap-9 rounded-card bg-card p-card-padding">
          {props.relatedSpecs.length > 0 && (
            <div className="flex gap-9 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
              {props.relatedSpecs.map((spec, i) => (
                <OptionalPressable
                  key={`${i}-${spec.name}`}
                  onPress={specPress && (() => specPress({ spec: spec.name }))}
                  className={
                    spec.selected
                      ? 'type-header-14 flex shrink-0 items-center gap-6 rounded-full pr-9 pl-2 whitespace-nowrap text-center text-brand'
                      : 'type-standard-14 flex shrink-0 items-center gap-6 rounded-full pr-9 pl-2 whitespace-nowrap text-center text-primary'
                  }
                  style={{
                    height: vars.productSummary.specPillHeight,
                    background: spec.selected ? vars.color.brand.subtle : vars.color.bg.page,
                    ...(spec.selected ? { borderWidth: vars.size['0-5'], borderStyle: 'solid' as const, borderColor: vars.color.brand.default } : null),
                  }}
                >
                  {spec.image ? (
                    <img
                      src={spec.image}
                      alt=""
                      className="shrink-0 rounded-full object-cover"
                      style={{ width: vars.productSummary.specAvatarSize, height: vars.productSummary.specAvatarSize }}
                    />
                  ) : (
                    <span
                      className="flex shrink-0 items-center justify-center rounded-full bg-card"
                      style={{ width: vars.productSummary.specAvatarSize, height: vars.productSummary.specAvatarSize }}
                    >
                      {/* 占位图标切图 #E6E6E6：夜间换成同形状的单色图层（product-summary.spec-avatar-icon-color，对照表 #E6E6E6 → #2D2D2D，组件暗黑模式 D4）。
                          切图靠自身尺寸撑开：单色图层铺满圆、遮罩按切图自身尺寸居中 */}
                      <TintedImg
                        src={specAvatarIcon}
                        tint={vars.productSummary.specAvatarIconColor}
                        alt=""
                        tintStyle={{ width: '100%', height: '100%', maskSize: 'auto' }}
                      />
                    </span>
                  )}
                  {spec.name}
                </OptionalPressable>
              ))}
            </div>
          )}

          <div className="flex items-end justify-between">
            <Price value={props.price} unit={props.unit} extra={props.extraPrice} />
            {props.badge && (
              <Tag variant="outline" color="red" size="18">
                {props.badge}
              </Tag>
            )}
          </div>

          <div className="flex items-center gap-6">
            {props.seasonalTag && (
              <Tag variant="solid" color="green" size="18">
                {props.seasonalTag}
              </Tag>
            )}
            <span className="type-header-18 text-primary">{props.title}</span>
          </div>

          {props.sellingPoint && <p className="type-paragraph-14 m-0 text-brand">{props.sellingPoint}</p>}

          {(props.harvestDate || props.expiryDate) && (
            <div className="flex gap-6">
              {props.harvestDate && (
                <span className="type-standard-12 flex items-center gap-3 whitespace-nowrap rounded-2 px-4 text-primary" style={{ height: vars.size['18'], ...smallPillBorder }}>
                  <Icon name="Calendar" size={16} />
                  <span className="flex items-center gap-1">
                    {props.harvestDate}
                    <Icon name="Right 2" size={12} />
                  </span>
                </span>
              )}
              {props.expiryDate && (
                <span className="type-standard-12 flex items-center gap-3 whitespace-nowrap rounded-2 px-4 text-primary" style={{ height: vars.size['18'], ...smallPillBorder }}>
                  <Icon name="Time Circle" size={16} />
                  {props.expiryDate}
                </span>
              )}
            </div>
          )}

          {props.attributes.length > 0 && (
            <div className="relative overflow-hidden rounded-8 bg-page" style={{ height: vars.productSummary.attributeLaneHeight }}>
              <div className="flex h-full items-center gap-16 overflow-x-auto px-12" style={{ scrollbarWidth: 'none' }}>
                {props.attributes.map((attr, i) => (
                  <span key={`${attr.name}-${attr.value}-${i}`} className="flex shrink-0 items-center gap-16">
                    {i > 0 && <span className="h-28 shrink-0" style={{ width: vars.size['0-5'], background: vars.color.border.divider }} />}
                    <span className="flex shrink-0 flex-col gap-6 whitespace-nowrap">
                      <span className={i === 0 ? 'type-header-14 text-brand-pressed' : 'type-header-14'} style={i === 0 ? undefined : { color: vars.productSummary.attributeValueText }}>
                        {attr.value}
                      </span>
                      <span className="type-paragraph-12 text-tertiary">{attr.name}</span>
                    </span>
                  </span>
                ))}
              </div>
              <div
                className="pointer-events-none absolute inset-y-0 right-0 flex items-center pl-18 text-tertiary"
                style={{ width: vars.productSummary.laneFadeWidth, backgroundImage: laneFade }}
              >
                <Icon name="Right 2" size={16} />
              </div>
            </div>
          )}

          {props.sincerityCard && (
            <div className="flex items-center gap-6 rounded-8 bg-brand-subtle py-9 pr-9">
              <img src={sincerityCardImg} alt="真诚卡" className="shrink-0" />
              <span className="text-primary" style={{ font: vars.productSummary.sincerityCardText }}>
                <SincerityText text={props.sincerityCard} highlight={props.sincerityCardHighlight} />
              </span>
            </div>
          )}
        </div>
      </div>
    )
  },
})
