import type { CSSProperties, ReactElement } from 'react'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { PriceTextTag } from '../price-text-tag/PriceTextTag.js'
import { FrenzyPriceTag } from '../frenzy-price-tag/FrenzyPriceTag.js'
import { ModuleTitle } from '../module-title/ModuleTitle.js'
import { todayFrenzyMeta } from './today-frenzy.meta.js'
import flipCardImg from './assets/flip-card.svg'
import btnFlipImg from './assets/btn-flip.png'

export interface FrenzyProduct {
  image: string
  brandImg?: string
  brand?: string
  price: string
  originalPrice?: string
  tagType?: 'frenzy' | 'promo-text' | 'subsidy-text'
  tagText?: string
}

export interface TodayFrenzyProps {
  /** 场次文案，默认 "14点场" */
  session?: string
  /** 倒计时小时数，默认 4 */
  countdownHours?: number
  /** 倒计时分钟数，默认 45 */
  countdownMinutes?: number
  /** 倒计时秒数，默认 26 */
  countdownSeconds?: number
  /** 右侧活动预告副标题文案，默认 "金秋甜柚 低至¥2.8/个" */
  subtitle?: string
  /** 翻牌余额文字，默认 "0.2" */
  flipBalance?: string
  /** 今日翻牌可用次数，默认 3 */
  flipCount?: number
  /** 商品列表 */
  products?: FrenzyProduct[]
  /** 点击右侧更多/副标题回调（无载荷） */
  onMorePress?: () => void
  /** 点击去翻牌按钮回调（无载荷） */
  onFlipPress?: () => void
  /** 选中某个疯抢商品回调；载荷是被点商品的下标 key（CONVENTIONS §2：一组条目里选中某一项用 onSelect） */
  onSelect?: (payload: { key: string }) => void
  className?: string
  style?: CSSProperties
}

function CountDigit({ value }: { value: string }): ReactElement {
  return (
    <div
      style={{
        background: vars.todayFrenzy.countdownDigitBg,
        borderRadius: vars.todayFrenzy.countdownDigitRadius,
        width: vars.todayFrenzy.countdownDigitWidth,
        height: vars.todayFrenzy.countdownDigitHeight,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <span
        style={{
          font: vars.todayFrenzy.countdownDigitText,
          color: vars.color.text.inverse,
        }}
      >
        {value}
      </span>
    </div>
  )
}

function FlipCard({
  flipCount = 3,
  onFlipPress,
}: {
  flipCount?: number
  onFlipPress?: () => void
}): ReactElement {
  return (
    <div
      style={{
        flexShrink: 0,
        width: vars.todayFrenzy.flipCardWidth,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
      }}
    >
      <div
        style={{
          width: vars.todayFrenzy.flipCardImageWidth,
          height: vars.todayFrenzy.flipCardImageHeight,
          borderRadius: vars.radius['8'],
          overflow: 'hidden',
          flexShrink: 0,
        }}
      >
        <img
          src={flipCardImg}
          alt="翻牌卡"
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      </div>

      <OptionalPressable
        aria-label="去翻牌"
        onPress={onFlipPress}
        className="hit-area-min-y text-center"
        style={{
          marginTop: vars.space['5'],
          position: 'relative',
          width: vars.todayFrenzy.flipBtnWidth,
          height: vars.todayFrenzy.flipBtnHeight,
          border: 'none',
          padding: 0,
          cursor: 'pointer',
          background: 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <img
          src={btnFlipImg}
          alt=""
          style={{
            position: 'absolute',
            inset: vars.size['0'],
            width: '100%',
            height: '100%',
            borderRadius: vars.radius['8'],
          }}
        />
        <span
          className="type-standard-11"
          style={{
            position: 'relative',
            color: vars.color.text.inverse,
            whiteSpace: 'nowrap',
          }}
        >
          去翻牌
        </span>
      </OptionalPressable>

      <span
        className="type-standard-11"
        style={{
          color: vars.color.price.default,
          marginTop: vars.space['3'],
          whiteSpace: 'nowrap',
        }}
      >
        今日{flipCount}次翻牌
      </span>
    </div>
  )
}

function ProductItem({
  item,
  index,
  onSelect,
}: {
  item: FrenzyProduct
  index: number
  onSelect?: (payload: { key: string }) => void
}): ReactElement {
  const hasBrand = !!(item.brand || item.brandImg)
  const imgSize = hasBrand
    ? vars.todayFrenzy.itemImageSizeWithBrand
    : vars.todayFrenzy.itemImageSize

  const tagType = item.tagType ?? 'frenzy'

  return (
    <OptionalPressable
      data-part="疯抢商品"
      aria-label={`疯抢商品 价格 ${item.price}`}
      onPress={onSelect && (() => onSelect({ key: String(index) }))}
      className="text-center"
      style={{
        flexShrink: 0,
        width: vars.todayFrenzy.flipCardWidth,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        cursor: 'pointer',
        border: 'none',
        background: 'transparent',
        padding: 0,
      }}
    >
      {hasBrand && (
        <div
          style={{
            height: vars.todayFrenzy.itemBrandHeight,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: vars.space['2'],
          }}
        >
          {item.brandImg ? (
            <img
              src={item.brandImg}
              alt={item.brand ?? ''}
              style={{
                height: vars.todayFrenzy.itemBrandHeight,
                maxWidth: vars.todayFrenzy.flipCardImageWidth,
                objectFit: 'contain',
              }}
            />
          ) : (
            <span
              className="type-standard-9"
              style={{
                color: vars.todayFrenzy.brandTextColor,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                maxWidth: vars.todayFrenzy.flipCardImageWidth,
                textAlign: 'center',
              }}
            >
              {item.brand}
            </span>
          )}
        </div>
      )}

      <div
        style={{
          width: imgSize,
          height: imgSize,
          borderRadius: vars.radius['8'],
          overflow: 'hidden',
          flexShrink: 0,
        }}
      >
        <img
          src={item.image}
          alt=""
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      </div>

      <div style={{ marginTop: vars.space['5'], display: 'flex' }}>
        {tagType === 'frenzy' && <FrenzyPriceTag price={item.price} />}
        {tagType === 'promo-text' && (
          <PriceTextTag variant="pinkText" text={item.tagText ?? `¥${item.price}`} />
        )}
        {tagType === 'subsidy-text' && (
          <PriceTextTag variant="redText" text={item.tagText ?? `¥${item.price}`} />
        )}
      </div>

      {item.originalPrice && (
        <s
          className="type-strike-10"
          style={{
            // 接手 T8（复验收重要-1）：改为 #C0C0C0，不是 text.tertiary 的 #808080
            color: vars.todayFrenzy.originalPriceText,
            textDecoration: 'line-through',
            marginTop: vars.space['3'],
          }}
        >
          ¥{item.originalPrice}
        </s>
      )}
    </OptionalPressable>
  )
}

export function TodayFrenzy({
  session = '14点场',
  countdownHours = 4,
  countdownMinutes = 45,
  countdownSeconds = 26,
  subtitle = '金秋甜柚 低至¥2.8/个',
  flipCount = 3,
  products = [],
  onMorePress,
  onFlipPress,
  onSelect,
  className,
  style,
}: TodayFrenzyProps): ReactElement {
  const markers = componentMarkers(todayFrenzyMeta)
  const pad = (n: number) => String(n).padStart(2, '0')

  return (
    <div
      {...markers}
      className={className}
      style={{
        margin: `0 ${vars.space['9']}`,
        borderRadius: vars.radius['9'],
        overflow: 'hidden',
        background: `${vars.todayFrenzy.moduleBgFade}, ${vars.todayFrenzy.moduleBgBase}`,
        boxSizing: 'border-box',
        ...style,
      }}
    >
      {/* 标题行 */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: vars.space['6'],
          paddingBottom: vars.space['8'],
          paddingLeft: vars.space['9'],
          paddingRight: vars.space['9'],
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: vars.space['4'] }}>
          <ModuleTitle variant="today-frenzy" />
          <span
            style={{
              font: vars.todayFrenzy.sessionText,
              color: vars.color.price.default,
            }}
          >
            {session}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: vars.space['2'] }}>
            <CountDigit value={pad(countdownHours)} />
            <span
              style={{
                font: vars.todayFrenzy.countdownSeparatorText,
                color: vars.todayFrenzy.separatorColor,
              }}
            >
              :
            </span>
            <CountDigit value={pad(countdownMinutes)} />
            <span
              style={{
                font: vars.todayFrenzy.countdownSeparatorText,
                color: vars.todayFrenzy.separatorColor,
              }}
            >
              :
            </span>
            <CountDigit value={pad(countdownSeconds)} />
          </div>
        </div>

        <OptionalPressable
          aria-label={subtitle}
          onPress={onMorePress}
          className="hit-area-min-y text-center"
          style={{
            position: 'relative',
            background: 'none',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: vars.space['2'],
            flexShrink: 0,
          }}
        >
          <span
            className="type-standard-12"
            style={{
              color: vars.todayFrenzy.subtitleTextColor,
            }}
          >
            {subtitle}
          </span>
          <Icon name="Right 2" size={12} className="shrink-0" />
        </OptionalPressable>
      </div>

      {/* 横向滚动商品列 */}
      <div
        style={{
          display: 'flex',
          gap: vars.space['8'],
          overflowX: 'auto',
          paddingLeft: vars.space['9'],
          paddingRight: vars.space['9'],
          paddingBottom: vars.space['12'],
          scrollbarWidth: 'none',
          alignItems: 'flex-start',
        }}
      >
        <FlipCard flipCount={flipCount} onFlipPress={onFlipPress} />
        {products.map((item, i) => (
          <ProductItem
            key={item.image + i}
            item={item}
            index={i}
            onSelect={onSelect}
          />
        ))}
      </div>
    </div>
  )
}
