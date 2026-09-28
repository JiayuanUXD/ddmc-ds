import type { CSSProperties } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { Icon } from '../icon/Icon.js'
import { OptionalPressable } from '../pressable/Pressable.js'
import { touchTargetExpansion } from '../token-values.js'
import { WELFARE_LAYERS, WELFARE_STAMP_TOP_PERCENT } from './assets/layers.js'
import { locationBarContract } from './location-bar.contract.js'

export interface LocationBarProps {
  address?: string
  site?: string
  /** CONVENTIONS.md §2：单一点击目标统一按 on<Target>Press 命名，原名 onAddressClick */
  onAddressPress?: () => void
  /** CONVENTIONS.md §2：单一点击目标统一按 on<Target>Press 命名，原名 onMessageClick */
  onMessagePress?: () => void
  className?: string
}

const markers = componentMarkers(locationBarContract)

// 地址按钮自己没有显式 height（只靠 items-center 在整条 24px 高的根节点里居中），它的自然渲染高度
// 由内部最高的子元素决定——地图图钉 Icon size=16（16px）、地址文字行高 16px（location-bar.address-text
// 的 font.line-height.16）、站点胶囊行高 14px+py-1 上下各 1px（同样凑到 16px）三者一致，都是 16，
// 下拉箭头 Icon size=12 更矮，不是最高项。用 touchTargetExpansion 在不改变视觉的前提下把这个 16px
// 扩到 44px（token-values.ts，见 notice-bar/rules.md 的既有先例）——**不能**再给这个按钮额外设置
// 显式 height：Tailwind preflight 全局 box-sizing:border-box，显式 height 会让 padding 侵占内容区
// 而不是撑大边框盒，扩展量会被吃掉，量出来的仍是显式 height 那个数字，不会到 44（曾经这样写过，被
// 浏览器测试的"触控热区≥44"实测量出 24 抓到，见 task-11-report.md）。
const ADDRESS_CONTENT_HEIGHT_PX = 16
const addressSlop = touchTargetExpansion(ADDRESS_CONTENT_HEIGHT_PX)
const addressHitStyle: CSSProperties = { paddingTop: addressSlop, paddingBottom: addressSlop, marginTop: -addressSlop, marginBottom: -addressSlop }

// 消息图标本身是 24×24（定位.tsx 第 101 行），四边对称扩展——右侧是组件外缘，左侧离福利中心装饰图形
// 还有 space.12 的间距，扩展量（下面算出是 10px）小于这个间距，不会侵入福利中心的可见范围，也不存在
// "相邻可交互目标重叠"的问题（福利中心本身不是可交互目标）。
const MESSAGE_ICON_SIZE = 24
const messageSlop = touchTargetExpansion(MESSAGE_ICON_SIZE)
const messageHitStyle: CSSProperties = {
  paddingTop: messageSlop,
  paddingBottom: messageSlop,
  paddingLeft: messageSlop,
  paddingRight: messageSlop,
  marginTop: -messageSlop,
  marginBottom: -messageSlop,
  marginLeft: -messageSlop,
  marginRight: -messageSlop,
}

/**
 * 首页顶部地址栏：收货地址 + 站点名称 + 消息入口，叠在首页头图（绿色/深色背景）上，文字/图标固定
 * 反白（`text-inverse`/`icon-inverse`）。对应 ddds `src/components/定位`，不是楼层「定位栏」
 * （`src/blocks/定位栏`，那是页面楼层，包一层业务逻辑）——task-11-rulings.md 裁决 3。
 *
 * 两个可选交互点都用 `OptionalPressable`（task-11-rulings.md 裁决 3）：`onAddressPress` 缺席时
 * 地址区域（地址文字 + 站点胶囊 + 下拉箭头，是同一个点击目标，与 ddds 一致）视觉不变但不可交互；
 * `onMessagePress` 缺席时消息图标同理。右侧的福利中心装饰图形 ddds 本身没有点击回调（`aria-hidden`，
 * 见 rules.md「决策：福利中心图形简化」），不是可选交互点，不用 `OptionalPressable`。
 */
export function LocationBar({ address = '张建创业工坊', site = '唐镇站', onAddressPress, onMessagePress, className }: LocationBarProps) {
  return (
    <div
      {...markers}
      className={['relative flex w-full items-center justify-between px-9', className].filter(Boolean).join(' ')}
      style={{ height: vars.size['24'] }}
    >
      <OptionalPressable onPress={onAddressPress} className="flex min-w-0 flex-1 items-center gap-3" style={addressHitStyle}>
        {/* fix round 1（P3-R19）：无障碍名称改为完全来自可见内容（WCAG 2.5.3 label-in-name）——
            视觉隐藏的前缀给出上下文，紧跟着的地址/站点文案原样朗读，不再有覆盖内容的静态 aria-label。 */}
        <span className="sr-only">收货地址：</span>
        <Icon name="Location" size={16} className="icon-inverse shrink-0" />
        <span className="min-w-0 overflow-hidden text-ellipsis whitespace-nowrap" style={{ font: vars.locationBar.addressText, color: vars.color.text.inverse }}>
          {address}
        </span>
        <span
          className="shrink-0 whitespace-nowrap rounded-3 px-3 py-1"
          style={{ backgroundColor: vars.locationBar.stationBadgeBg, font: vars.locationBar.siteText, color: vars.color.text.inverse }}
        >
          {site}
        </span>
        <Icon name="Down 2" size={12} className="icon-inverse shrink-0" />
      </OptionalPressable>

      <div className="flex shrink-0 items-center gap-12">
        {/* fix round 1（P3-R19）：福利中心图形改为 ddds 原始三层资产（outer1 渐变底 → outer2 白色
            遮罩 → inner 蔬果插画），不再是"渐变圆 + Icon(Gift)"的简化占位——见 rules.md「决策：
            福利中心图形」。 */}
        <div aria-hidden className="relative shrink-0" style={{ width: vars.size['24'], height: vars.size['24'] }}>
          {WELFARE_LAYERS.map((layer, index) => (
            <div key={index} style={{ position: 'absolute', inset: layer.inset }}>
              <img src={layer.src} alt="" aria-hidden style={{ display: 'block', width: '100%', height: '100%' }} />
            </div>
          ))}
          <span
            className="absolute whitespace-nowrap"
            style={{
              left: '50%',
              transform: 'translateX(-50%)',
              top: WELFARE_STAMP_TOP_PERCENT,
              font: vars.locationBar.welfareStampText,
              letterSpacing: vars.locationBar.welfareStampTextLetterSpacing,
              color: vars.locationBar.badgeText,
            }}
          >
            免费菜
          </span>
        </div>
        <OptionalPressable aria-label="消息" onPress={onMessagePress} className="relative flex shrink-0 items-center justify-center" style={messageHitStyle}>
          <Icon name="Bell" size={24} className="icon-inverse" />
        </OptionalPressable>
      </div>
    </div>
  )
}
