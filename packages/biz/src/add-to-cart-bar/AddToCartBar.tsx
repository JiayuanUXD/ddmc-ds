import type { CSSProperties } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Button, Icon } from '@ddmc-ds/ui'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { addToCartBarContract } from './add-to-cart-bar.contract.js'
import aiIcon from './assets/ai.svg'

export interface AddToCartBarProps {
  /** 购物车已有件数，大于 0 时购物车图标显示数量徽标 */
  cartCount: number
  /** 缺货：加购按钮置灰（Button 的 disabled 态）且不触发 onAdd，文案变为"到货提醒"。默认 false */
  outOfStock?: boolean
  /** 收藏态：控制收藏图标的选中样式。默认 false */
  favorited?: boolean
  onAdd?: () => void
  onCart?: () => void
  onFavorite?: () => void
  onAssistant?: () => void
  className?: string
}

const barStyle: CSSProperties = {
  borderTopWidth: vars.size['0-5'],
  borderTopStyle: 'solid',
  borderTopColor: vars.color.border.subtle,
}

/** 购物车数量徽标：复用 ddds 徽标"数字·小"的视觉（红底白字胶囊，单数字为正方形）。 */
function CartBadge({ count }: { count: number }) {
  const label = count > 99 ? '99+' : String(count)
  const isWide = count > 9
  return (
    <span
      className={['absolute -right-6 -top-6 flex h-12 min-w-12 items-center justify-center rounded-full bg-status-error', isWide && 'px-4']
        .filter(Boolean)
        .join(' ')}
    >
      <span className="text-inverse" style={{ font: vars.addToCartBar.badgeText }}>
        {label}
      </span>
    </span>
  )
}

const markers = componentMarkers(addToCartBarContract)

/**
 * 商详底部固定操作栏：左侧购物车/收藏/AI 助手三个图标入口，右侧加入购物车主按钮（见 rules.md）。
 * AI 入口用 ddds 迁移来的品牌资源图（`assets/ai.svg`），不是 `Icon` 集合里的通用图标，右上角的
 * "AI助手"提示条圆角做了简化（统一 `radius.3`，未迁移 ddds 原始的非对称圆角，见 rules.md）。
 */
export function AddToCartBar({
  cartCount,
  outOfStock = false,
  favorited = false,
  onAdd,
  onCart,
  onFavorite,
  onAssistant,
  className,
}: AddToCartBarProps) {
  return (
    <div {...markers} className={['flex w-full items-center gap-24 bg-card py-6 pl-16 pr-9', className].filter(Boolean).join(' ')} style={barStyle}>
      <div className="flex shrink-0 items-center gap-18">
        <span role="button" aria-label="购物车" onClick={onCart} className={['relative flex', onCart && 'cursor-pointer'].filter(Boolean).join(' ')}>
          <Icon name="Cart" size={24} className="icon-primary" />
          {cartCount > 0 && <CartBadge count={cartCount} />}
        </span>
        <span role="button" aria-label="收藏" onClick={onFavorite} className={['flex', onFavorite && 'cursor-pointer'].filter(Boolean).join(' ')}>
          <Icon name="Star" size={24} className={favorited ? 'text-price' : 'icon-primary'} />
        </span>
        <span
          role="button"
          aria-label="AI助手"
          onClick={onAssistant}
          className={['relative flex', onAssistant && 'cursor-pointer'].filter(Boolean).join(' ')}
        >
          <img src={aiIcon} alt="" className="size-24" />
          <span
            className="absolute left-9 -top-8 whitespace-nowrap rounded-3 bg-status-error px-3 py-2 text-inverse"
            style={{ font: vars.addToCartBar.aiBadgeText }}
          >
            AI助手
          </span>
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <Button size="xlarge" fullWidth disabled={outOfStock} onPress={onAdd}>
          {outOfStock ? '到货提醒' : '加入购物车'}
        </Button>
      </div>
    </div>
  )
}
