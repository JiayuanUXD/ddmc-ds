import type { KeyboardEvent } from 'react'
import { useEffect, useRef, useState } from 'react'
import { vars } from '@ddmc-ds/tokens'
import type { BadgeData } from '../badge/Badge.js'
import { Badge } from '../badge/Badge.js'
import { componentMarkers } from '../contract/index.js'
import { HomeIndicator } from '../home-indicator/HomeIndicator.js'
import { Icon } from '../icon/Icon.js'
import type { IconName } from '../icon/names.js'
import { AI_CIRCLE_SRC, AI_TEXT_LAYER, TAB_ICON_ASSET_LAYERS } from './assets/layers.js'
import type { TabBarIconAssetKey } from './assets/layers.js'
import { tabBarContract } from './tab-bar.contract.js'

export type { TabBarIconAssetKey } from './assets/layers.js'

/** 徽标数据形状（CONVENTIONS.md §7）：与 CartButton/NavBar/AddToCartBar 共用同一个形状，直接复用
 * `Badge.tsx` 的 `BadgeData`，不重新声明。保留这个类型别名是为了不破坏已有的
 * `import type { TabBarBadgeData }` 写法；新代码建议直接用 `BadgeData`。 */
export type TabBarBadgeData = BadgeData

export interface TabBarItemData {
  key: string
  label: string
  /** fix round 1（P3-R19）：`variant:'ai'` 的广告位 tab 没有图标概念，`icon` 不适用，因此这里放宽成
   * 可选——普通 tab 仍然必须传（rules.md「关键 Props」有说明，属于文档层面的约定，不是类型层面的
   * 强制，与本仓库其它 item 数据形状一贯的"扁平可选字段"写法一致，见 menu/Menu.tsx 的 menuItemSchema） */
  icon?: IconName
  selectedIcon?: IconName
  /** 精确复刻 ddds 分层图形（P3-R19，见 rules.md「决策：iconAsset——精确复刻 ddds 图形」）。传入后
   * 忽略 icon/selectedIcon，改用 ddds 原始资产按选中/未选中状态分层渲染；不传时走 icon/selectedIcon
   * 的通用配色路径（文档化为"generic path"）。 */
  iconAsset?: TabBarIconAssetKey
  badge?: TabBarBadgeData
  /** 默认标准 tab（图标+文案）。'ai' 对应 ddds 的"AI 广告位"（displayType:'全图片'，见 rules.md
   * 「决策：AI 广告位」）：38×38 渐变圆 + "Ai✦" 文字，没有 label/badge，无障碍名称改用 aria-label。 */
  variant?: 'ai'
}

export interface TabBarProps {
  items: TabBarItemData[]
  /** 受控当前选中值 */
  value?: string
  /** 非受控默认选中值，仅用于首次渲染 */
  defaultValue?: string
  onChange?: (payload: { key: string }) => void
  /** 默认 true，见 rules.md「决策：Home Indicator」 */
  showHomeIndicator?: boolean
  /** 整组 tablist 的无障碍名称；默认"主导航"（CONVENTIONS.md §5），可覆盖 */
  ariaLabel?: string
  className?: string
}

const markers = componentMarkers(tabBarContract)

/** 从 from 按 direction（+1/-1）移动一步，越界回绕；length 为 0 时返回 -1（没有可移动的目标）。
 * 纯函数，导出供单测直接验证边界数学（方向键实际是否移动焦点由浏览器交互测试覆盖），与
 * menu/Menu.tsx 的 wrapIndex 同一个算法——TabBar 没有 disabled 概念（不像 select-button 的
 * nextEnabledIndex 需要跳过禁用项），不需要额外参数。 */
export function wrapIndex(length: number, from: number, direction: 1 | -1): number {
  if (length === 0) return -1
  return ((from + direction) % length + length) % length
}

/** 照抄 ddds `底部导航.tsx:51-55` 的 LayerImg helper：绝对定位的包装 div（`inset` 百分比，见
 * `assets/layers.ts` 顶部注释）套一个铺满 100%×100% 的 `<img>`，`alt=""`+`aria-hidden` 保持纯装饰。 */
function TabBarLayerImg({ src, inset }: { src: string; inset: string }) {
  return (
    <div style={{ position: 'absolute', inset }}>
      <img src={src} alt="" aria-hidden style={{ display: 'block', width: '100%', height: '100%' }} />
    </div>
  )
}

/** `iconAsset` 精确复刻路径：30×30 容器（`size['30']`），按选中/未选中状态渲染 ddds 原始分层资产
 * （见 rules.md「决策：iconAsset——精确复刻 ddds 图形」）。「吃什么」以外的容器都 `overflow:hidden`
 * （ddds 故意让「吃什么」的 Union 轮廓略微溢出，见 assets/layers.ts 的 `overflowHidden`）。 */
function TabBarAssetIcon({ assetKey, selected }: { assetKey: TabBarIconAssetKey; selected: boolean }) {
  const spec = TAB_ICON_ASSET_LAYERS[assetKey]
  const layers = selected ? spec.selected : spec.default
  return (
    <div
      style={{
        position: 'relative',
        width: vars.size['30'],
        height: vars.size['30'],
        overflow: spec.overflowHidden ? 'hidden' : 'visible',
        flexShrink: 0,
      }}
    >
      {layers.map((layer, index) => (
        <TabBarLayerImg key={index} src={layer.src} inset={layer.inset} />
      ))}
    </div>
  )
}

/** `variant:'ai'` 广告位：38×38 渐变圆铺满容器（非绝对定位，与 ddds `底部导航.tsx:181` 一致），
 * "Ai✦" 文字层叠在上面；同一张图不区分选中态（见 rules.md「决策：AI 广告位」）。 */
function TabBarAIIcon() {
  return (
    <div style={{ position: 'relative', width: vars.tabBar.aiCircleSize, height: vars.tabBar.aiCircleSize, flexShrink: 0 }}>
      <img src={AI_CIRCLE_SRC} alt="" aria-hidden style={{ display: 'block', width: '100%', height: '100%' }} />
      <TabBarLayerImg src={AI_TEXT_LAYER.src} inset={AI_TEXT_LAYER.inset} />
    </div>
  )
}

/**
 * 应用主框架底部 Tab Bar。`role="tablist"` 包一组 `role="tab"`（WAI-ARIA APG 的 tabs 模式，
 * task-11-rulings.md 裁决 1）：
 * - roving tabindex：只有当前"激活"的 tab（`activeIndex`，见下）能被 Tab 键聚焦到，其余是 -1；
 * - **手动激活**：方向键（ArrowLeft/ArrowRight，越界回绕）与 Home/End 只移动焦点/`activeIndex`，
 *   不调用 `onChange`——Tab 是应用级导航，焦点移动不应该连带触发页面跳转。Enter/Space 由原生
 *   `<button>` 自带行为触发下面的 `onClick={() => commit(index)}`，不需要手动分支处理（与
 *   select-button/SelectButton.tsx 同样的理由）；
 * - 没有 tab panel：不渲染 `aria-controls`（裁决 1 第 8 条，ddds 底部导航切的是整页路由，不是
 *   同页 tabpanel）。
 *
 * `activeIndex`（roving tabindex 的落点）与"当前选中值"是两件事分开维护的状态：选中值变化时
 * （无论是 commit 触发的，还是受控 `value` 从外部变化），下面的 effect 让 `activeIndex` 跟随过去
 * ——tablist 的惯例是"当前选中的 tab 也是能被 Tab 键聚焦到的那个"，与 select-button/SelectButton.tsx
 * 的 radiogroup 模式一致；但方向键移动焦点时只更新 `activeIndex`、不触碰选中值，这正是"手动激活"
 * 与 SelectButton 的自动激活模式的关键区别。
 */
export function TabBar({ items, value, defaultValue, onChange, showHomeIndicator = true, ariaLabel = '主导航', className }: TabBarProps) {
  const [internal, setInternal] = useState(defaultValue)
  const isControlled = value !== undefined
  const current = isControlled ? value : internal
  const selectedIndex = items.findIndex((item) => item.key === current)
  const refs = useRef<Array<HTMLButtonElement | null>>([])
  const [activeIndex, setActiveIndex] = useState(selectedIndex >= 0 ? selectedIndex : 0)

  useEffect(() => {
    if (selectedIndex >= 0) setActiveIndex(selectedIndex)
  }, [selectedIndex])

  // ddds 底部导航.tsx 的 onClick={() => onTabChange(tab)} 无条件调用，即使点的是当前已选中的
  // tab（不像 select-button 的 commit 会跳过"点击已选中项"）——保留这个差异，不额外发明去重逻辑。
  function commit(index: number): void {
    const item = items[index]
    if (!item) return
    if (!isControlled) setInternal(item.key)
    onChange?.({ key: item.key })
  }

  function handleKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number): void {
    let target = -1
    if (e.key === 'ArrowRight') target = wrapIndex(items.length, index, 1)
    else if (e.key === 'ArrowLeft') target = wrapIndex(items.length, index, -1)
    else if (e.key === 'Home') target = items.length > 0 ? 0 : -1
    else if (e.key === 'End') target = items.length > 0 ? items.length - 1 : -1
    if (target === -1) return
    e.preventDefault()
    setActiveIndex(target)
    refs.current[target]?.focus()
  }

  return (
    <div
      {...markers}
      className={['flex w-full shrink-0 flex-col bg-page', className].filter(Boolean).join(' ')}
      style={{ borderTopWidth: vars.size['0-5'], borderTopStyle: 'solid', borderTopColor: vars.color.border.default }}
    >
      <div role="tablist" aria-label={ariaLabel} className="flex w-full" style={{ height: vars.size['44'] }}>
        {items.map((item, index) => {
          const selected = item.key === current
          const isAI = item.variant === 'ai'
          const iconName = selected ? (item.selectedIcon ?? item.icon) : item.icon
          return (
            <button
              key={item.key}
              ref={(el) => {
                refs.current[index] = el
              }}
              type="button"
              role="tab"
              aria-selected={selected}
              // fix round 1（P3-R19）：'ai' 广告位没有可见文案，无障碍名称改用 aria-label（来自
              // label，数据里仍然必填——见 TabBarItemData.variant 的注释）；标准 tab 不传，无障碍
              // 名称继续来自下面可见的 <span>{item.label}</span>，不重复/不冲突。
              aria-label={isAI ? item.label : undefined}
              tabIndex={index === activeIndex ? 0 : -1}
              onClick={() => commit(index)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={isAI ? 'flex min-w-0 flex-1 items-center justify-center bg-transparent' : 'flex min-w-0 flex-1 flex-col items-center justify-center bg-transparent'}
              style={{ height: vars.size['44'] }}
            >
              {isAI ? (
                <TabBarAIIcon />
              ) : (
                <>
                  <span className="relative flex shrink-0">
                    {item.iconAsset ? (
                      <TabBarAssetIcon assetKey={item.iconAsset} selected={selected} />
                    ) : (
                      iconName && <Icon name={iconName} size={24} className={selected ? 'icon-brand' : 'icon-primary'} />
                    )}
                    {item.badge != null && (
                      <Badge
                        type={item.badge.type ?? 'count'}
                        size="small"
                        count={item.badge.count}
                        max={item.badge.max}
                        showZero={item.badge.showZero}
                        text={item.badge.text}
                        className="absolute -top-3 -right-3"
                      />
                    )}
                  </span>
                  <span className={['type-standard-11 whitespace-nowrap', selected ? 'text-brand' : 'text-secondary'].join(' ')}>{item.label}</span>
                </>
              )}
            </button>
          )
        })}
      </div>
      {showHomeIndicator && <HomeIndicator mode="light" />}
    </div>
  )
}
