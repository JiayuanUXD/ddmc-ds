import type { ReactNode } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { OptionalPressable } from '@ddmc-ds/ui'

// 接手 T11：订单楼层里的 Large 按钮（OrderActionBar 的按钮组、OrderItem 的「申请退款」「加购物车」共用）。
// 取值以订单详情帧里的实例为准（D-2）：库母版（库文件 An7YbG0EWIpL2ha3r1Wd0B 3036:23570 Primary 实心绿、3036:23594 Secondary 绿描边）
// 在帧实例里被覆盖成灰描边黑字——Figma AJikPirZmrpaP59L6Gqhnn I25708:176003;10204:23451;3036:23571（Primary）、
// I25708:176003;10204:23454;3036:23595（Secondary）、I25708:176022;10204:24263;3036:23571（加购物车）：
// 高 30（size.30）、r=100（radius.full）、pad 6/12（左右 space.12）、描边 #CCCCCC 0.5 内侧（order-action-bar.button-border，由 color.neutral.200 推导；size.0-5）、
// 无填充、文字 14/16/400 #1A1A1A（type-standard-14、text-primary）。内侧描边用 inset box-shadow 画（同 quality-traceability 卡片描边）：
// 用 border 时 Chromium 在 1 倍屏上把 0.5px 取整成 1px，hit-area-min-y 的 ::before 只盖 padding box，热区左右各缺 1px。
// 只有组件母版待支付状态的「去支付」（10204:23454）是实心：渐变 #24D64E→#2DBA59（gradient.brand）、文字白色、无描边。

export function OrderButton({ onPress, filled = false, children }: { onPress?: () => void; filled?: boolean; children: ReactNode }) {
  return (
    <OptionalPressable
      onPress={onPress}
      className={`hit-area-min-y flex shrink-0 items-center justify-center cursor-pointer text-center whitespace-nowrap type-standard-14 ${filled ? 'text-inverse' : 'text-primary'}`}
      style={{
        position: 'relative',
        height: vars.size['30'],
        paddingLeft: vars.space['12'],
        paddingRight: vars.space['12'],
        borderRadius: vars.radius.full,
        ...(filled ? { backgroundImage: vars.gradient.brand } : { boxShadow: `inset 0 0 0 ${vars.size['0-5']} ${vars.orderActionBar.buttonBorder}` }),
      }}
    >
      {children}
    </OptionalPressable>
  )
}
