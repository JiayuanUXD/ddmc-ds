import type { KeyboardEvent } from 'react'
import { useEffect, useRef, useState } from 'react'
import { vars } from '@ddmc-ds/tokens'
import type { BadgeType } from '../badge/Badge.js'
import { Badge } from '../badge/Badge.js'
import { componentMarkers } from '../contract/index.js'
import { HomeIndicator } from '../home-indicator/HomeIndicator.js'
import { Icon } from '../icon/Icon.js'
import type { IconName } from '../icon/names.js'
import { tabBarContract } from './tab-bar.contract.js'

/** 与 Badge 的数据形状一致（不含 Badge 自己的 bordered/aria-label/className，那些由 TabBar 统一
 * 决定，见 tab-bar.contract.ts 顶部注释）。 */
export interface TabBarBadgeData {
  type?: BadgeType
  count?: number
  max?: number
  showZero?: boolean
  text?: string
}

export interface TabBarItemData {
  key: string
  label: string
  icon: IconName
  selectedIcon?: IconName
  badge?: TabBarBadgeData
}

export interface TabBarProps {
  items: TabBarItemData[]
  /** 受控当前选中值 */
  value?: string
  /** 非受控默认选中值，仅用于首次渲染 */
  defaultValue?: string
  onChange: (payload: { key: string }) => void
  /** 默认 true，见 rules.md「决策：Home Indicator」 */
  showHomeIndicator?: boolean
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
export function TabBar({ items, value, defaultValue, onChange, showHomeIndicator = true, className }: TabBarProps) {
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
    onChange({ key: item.key })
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
      <div role="tablist" aria-label="主导航" className="flex w-full" style={{ height: vars.size['44'] }}>
        {items.map((item, index) => {
          const selected = item.key === current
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
              tabIndex={index === activeIndex ? 0 : -1}
              onClick={() => commit(index)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className="flex min-w-0 flex-1 flex-col items-center justify-center bg-transparent"
              style={{ height: vars.size['44'] }}
            >
              <span className="relative flex shrink-0">
                <Icon name={iconName} size={24} className={selected ? 'icon-brand' : 'icon-primary'} />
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
            </button>
          )
        })}
      </div>
      {showHomeIndicator && <HomeIndicator mode="light" />}
    </div>
  )
}
