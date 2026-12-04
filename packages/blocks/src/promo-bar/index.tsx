import { Icon, OptionalPressable, Tag } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { promoBarDef } from './promo-bar.contract.js'

type RowBadgeData = { label: string; style: 'discount' | 'surge' | 'top' }
type Coupon = { label: string; style: 'gold' | 'red' }

// 任务 8（裁决 3）：手写标签样式改用 Tag 的自定义色调/渐变（裁决 2）。五个标签/券统一用 Tag
// size="18"——这是 Tag 尺寸阶梯里唯一一档总高度等于 18px 的（lineHeight 14 + paddingY 2×2），
// 与这里原本手写的 chipHeight（size.18）算出同一个数字。圆角/水平内边距/字号跟原手写值不完全
// 相等（Tag size="18" 固定用 radius.3/space.6/type-standard-11，原手写用 rounded-2/px-4，
// 4 个标签原本是 type-standard-12），差异与由来见 rules.md「决策：采用 Tag 后与原实现的像素差异」
// ——Tag 的 size 阶梯是它自己 Figma 组件的尺寸变体，不为促销栏这一个楼层单独加档，shrink-0
// 显式带上（Tag 默认不加，促销栏原来的手写标签都带，保持"内容多时不被压缩"的布局行为不变）。
function RowBadge({ badge }: { badge: RowBadgeData }) {
  if (badge.style === 'top') {
    return (
      <Tag gradient="promo-bar.top-tag-bg" tone={{ text: 'promo-bar.top-tag-text' }} size="18" className="w-32 shrink-0 justify-center">
        {badge.label}
      </Tag>
    )
  }
  if (badge.style === 'surge') {
    return (
      <Tag gradient="promo-bar.surge-bg" tone={{ border: 'promo-bar.surge-border', text: 'promo-bar.surge-text' }} size="18" className="shrink-0">
        {badge.label}
      </Tag>
    )
  }
  return (
    <Tag tone={{ bg: 'promo-bar.discount-bg', text: 'color.text.inverse' }} size="18" className="shrink-0">
      {badge.label}
    </Tag>
  )
}

function CouponChip({ coupon }: { coupon: Coupon }) {
  const isGold = coupon.style === 'gold'
  return (
    <Tag
      tone={
        isGold
          ? { bg: 'promo-bar.gold-chip-bg', border: 'promo-bar.gold-chip-border', text: 'promo-bar.gold-chip-text' }
          : { bg: 'promo-bar.red-chip-bg', border: 'promo-bar.red-chip-border', text: 'color.price.default' }
      }
      size="18"
      className="shrink-0"
    >
      {coupon.label}
    </Tag>
  )
}

export const promoBarBlock = defineBlock({
  ...promoBarDef,
  render: (props, ctx) => {
    // final-fix D4：page.json 里 promo.press 已绑定 openOverlay（打开优惠面板），但楼层本身不应该
    // 假设"press 一定会被绑定"——换成 OptionalPressable + ctx.handler，没绑定时整卡不可交互（P1-R11）。
    const press = ctx.handler('press')
    // 空态：`rows` 为空数组时不渲染整个楼层（与 ProductWaterfall「没有推荐商品时整个楼层不放」一致）。
    // 不加这一句时，rows 为空仍会画出整卡的可点击容器——一个没有内容、高度只有内边距的空按钮，
    // 触控热区达不到 44px（touch-targets 测试量到 396×18）。
    if (props.rows.length === 0) return null
    // fix round 1 #1（ruling P3-R15）：`mx-9 mt-9` 不能写在 OptionalPressable 自己
    // 的 className 上——有 press 绑定时它渲染成原生 <button>，shrink-wrap 到内容最宽的一行，不会撑满
    // 容器减去左右页面边距（`packages/ui/src/cell/Cell.tsx:123` 同样的坑）。改成外层套一个纯布局用的
    // <div> 负责页面边距，OptionalPressable 自己只管 `w-full` 撑满这个 <div>。
    return (
      <div className="mx-9 mt-9">
        <OptionalPressable onPress={press && (() => press())} className="flex w-full flex-col rounded-card bg-card p-9 text-left">
          {props.rows.map((row, i) => (
            <div key={`${row.title}-${i}`} className="flex h-36 items-center gap-24">
              <span className="type-standard-14 w-28 shrink-0 whitespace-nowrap text-secondary">{row.title}</span>
              <div className="flex min-w-0 flex-1 items-center gap-6">
                <div className="flex min-w-0 flex-1 items-center gap-6 overflow-hidden">
                  {row.badge && <RowBadge badge={row.badge} />}
                  {row.text && <span className="type-standard-14 whitespace-nowrap text-primary">{row.text}</span>}
                  {row.coupons.map((coupon, j) => (
                    <CouponChip key={`${coupon.label}-${j}`} coupon={coupon} />
                  ))}
                </div>
                <Icon name="Right 2" size={16} className="icon-tertiary" />
              </div>
            </div>
          ))}
        </OptionalPressable>
      </div>
    )
  },
})
