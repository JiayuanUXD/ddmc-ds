// 视觉源：ddds `src/components/选项卡/选项卡.tsx`（Figma node 8284:16424）。只搬运 task-12-brief.md
// 明确圈定的范围——横向 2–4 等分列、竖向分类左栏；ddds 的「五列」「滚动」超出本任务范围，见 rules.md
// 「决策：横向列数——不设 columns prop，2–4 项按 items.length 派生」。
import type { KeyboardEvent } from 'react'
import { useRef, useState } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { spaceToPx, touchTargetExpansion } from '../token-values.js'
import { tabsContract } from './tabs.contract.js'

export type TabsOrientation = 'horizontal' | 'vertical'

export interface TabsItemData {
  /** 标识，传给 onChange 回调；也是 value/defaultValue 比对的依据 */
  key: string
  /** 文案 */
  label: string
}

export interface TabsProps {
  items: TabsItemData[]
  /** 横向（默认，2–4 个等分列）或竖向（分类页左栏，固定宽度、每项固定高度） */
  orientation?: TabsOrientation
  /** 受控当前选中值 */
  value?: string
  /** 非受控默认选中值，仅用于首次渲染 */
  defaultValue?: string
  onChange?: (payload: { key: string }) => void
  /** 整组 tablist 的无障碍名称，供屏幕阅读器朗读这是一个什么标签组；必须传 */
  'aria-label': string
  className?: string
}

const markers = componentMarkers(tabsContract)

/** 与 tab-bar/TabBar.js、menu/Menu.js 同一个算法（各自独立维护一份，不跨组件共享——见
 * tab-bar/TabBar.tsx 顶部注释）：从 from 按 direction（+1/-1）移动一步，越界回绕；length 为 0 时
 * 返回 -1。导出供单测直接验证边界数学，不从 index.ts 重新导出（会与 Menu 的同名导出在
 * src/index.ts 的 `export *` 桶里撞出 TS2308）。 */
export function wrapIndex(length: number, from: number, direction: 1 | -1): number {
  if (length === 0) return -1
  return ((from + direction) % length + length) % length
}

// 横向 tab 内容高度 42px（paddingTop 12 + 文字行高 16 + paddingBottom 14，ddds 选项卡.tsx 第 32/42/
// 50-51 行）不足 44px 触控最小值；用 touchTargetExpansion 在不改变视觉的前提下纵向扩展点击热区
// （只扩纵向：横向 tab 彼此贴边等分列宽，扩横向会跟相邻 tab 的热区重叠——task-12-rulings.md 裁决 4
// 明确"adjacent targets must not overlap"，贴边本身就是等分列的预期效果，不是"没扩到"的缺口）。
const HORIZONTAL_CONTENT_HEIGHT_PX = spaceToPx('12') + spaceToPx('16') + spaceToPx('14')
const horizontalExpand = touchTargetExpansion(HORIZONTAL_CONTENT_HEIGHT_PX)

// 竖向分类行高 48px（ddds 选项卡.tsx 第 177 行）已经 ≥44px，touchTargetExpansion 在这里返回 0，
// 不需要额外扩展（不是遗漏，是这个函数在已达标时天然的 no-op）。

/**
 * 页面内容区域的 Tab 切换（商详的详情/参数/评价，分类页的分类切换）。`role="tablist"` 包一组
 * `role="tab"`（WAI-ARIA APG tabs 模式），**自动激活**（automatic activation，task-12-rulings.md
 * 裁决 2，与 tab-bar/TabBar.tsx 的手动激活相反）：
 * - roving tabindex：只有当前选中的 tab 能被 Tab 键聚焦到，其余 `tabindex="-1"`；
 * - 方向键移动焦点的同时就完成选中并调用 `onChange`——不像 TabBar 需要额外的 `activeIndex` 状态
 *   区分"焦点位置"与"选中值"，这里两者永远是同一件事：`tabbableIndex` 直接从当前选中值算出，
 *   不需要单独的 state/effect；
 * - 横向用 ArrowLeft/ArrowRight，竖向（`orientation="vertical"`）用 ArrowUp/ArrowDown，
 *   `aria-orientation="vertical"` 标记方向（横向是 WAI-ARIA 默认值，不显式设置）；
 * - Home/End 跳到首/尾项，同样是自动激活的一部分，移动的同时触发 `onChange`（与 TabBar 的
 *   Home/End 只移动焦点、不触发 onChange 不同）；
 * - 越界回绕（`wrapIndex`，与 TabBar/Menu 同一算法）。
 *
 * 只渲染标签条本身，不渲染内容面板（裁决 2「Tabs renders only the strip」），因此不出现
 * `aria-controls`（ddds 竖向模式在 `选项卡.tsx` 里连带渲染了右侧 content 区，这部分不搬——面板内容
 * 由调用方自己组合，与 `TabBar` 不渲染路由页面是同一层次的取舍）。
 */
export function Tabs({ items, orientation = 'horizontal', value, defaultValue, onChange, 'aria-label': ariaLabel, className }: TabsProps) {
  const [internal, setInternal] = useState(defaultValue)
  const isControlled = value !== undefined
  const current = isControlled ? value : internal
  const refs = useRef<Array<HTMLButtonElement | null>>([])
  const selectedIndex = items.findIndex((item) => item.key === current)
  const tabbableIndex = selectedIndex >= 0 ? selectedIndex : 0
  const isVertical = orientation === 'vertical'

  function commit(index: number): void {
    const item = items[index]
    if (!item) return
    if (!isControlled) setInternal(item.key)
    onChange?.({ key: item.key })
  }

  function handleKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number): void {
    const forwardKey = isVertical ? 'ArrowDown' : 'ArrowRight'
    const backwardKey = isVertical ? 'ArrowUp' : 'ArrowLeft'
    let target = -1
    if (e.key === forwardKey) target = wrapIndex(items.length, index, 1)
    else if (e.key === backwardKey) target = wrapIndex(items.length, index, -1)
    else if (e.key === 'Home') target = items.length > 0 ? 0 : -1
    else if (e.key === 'End') target = items.length > 0 ? items.length - 1 : -1
    if (target === -1) return
    e.preventDefault()
    refs.current[target]?.focus()
    commit(target)
  }

  if (isVertical) {
    return (
      <div
        {...markers}
        role="tablist"
        aria-label={ariaLabel}
        aria-orientation="vertical"
        className={['flex shrink-0 flex-col', className].filter(Boolean).join(' ')}
        style={{ width: vars.tabs.verticalRailWidth }}
      >
        {items.map((item, index) => {
          const selected = item.key === current
          return (
            <button
              key={item.key}
              ref={(el) => {
                refs.current[index] = el
              }}
              type="button"
              role="tab"
              aria-selected={selected}
              tabIndex={index === tabbableIndex ? 0 : -1}
              onClick={() => commit(index)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className="flex w-full items-center justify-center bg-transparent"
              style={{ height: vars.tabs.verticalRowHeight, backgroundColor: selected ? vars.color.bg.card : vars.tabs.verticalInactiveBg }}
            >
              <span className={selected ? 'type-header-14 text-brand whitespace-nowrap' : 'type-standard-14 text-primary whitespace-nowrap'}>
                {item.label}
              </span>
            </button>
          )
        })}
      </div>
    )
  }

  return (
    <div
      {...markers}
      role="tablist"
      aria-label={ariaLabel}
      className={['flex w-full bg-card', className].filter(Boolean).join(' ')}
      style={{
        borderBottomWidth: vars.size['0-5'],
        borderBottomStyle: 'solid',
        borderBottomColor: vars.color.border.default,
        // 二列布局左右各留白 60px（组件值 tabs.padding-x-two-col，ddds 选项卡.tsx 第 122-123 行）；
        // 三/四列不设内边距——与 items.length 一一对应，不额外发明 columns prop（见 rules.md）。
        ...(items.length === 2 ? { paddingLeft: vars.tabs.paddingXTwoCol, paddingRight: vars.tabs.paddingXTwoCol } : {}),
      }}
    >
      {items.map((item, index) => {
        const selected = item.key === current
        return (
          <button
            key={item.key}
            ref={(el) => {
              refs.current[index] = el
            }}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={index === tabbableIndex ? 0 : -1}
            onClick={() => commit(index)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className="relative flex min-w-0 flex-1 flex-col items-center bg-transparent"
            style={{
              paddingTop: spaceToPx('12') + horizontalExpand,
              paddingBottom: horizontalExpand,
              marginTop: -horizontalExpand,
              marginBottom: -horizontalExpand,
            }}
          >
            <span
              className={selected ? 'type-header-14 text-brand whitespace-nowrap' : 'type-standard-14 text-primary whitespace-nowrap'}
              style={{ paddingBottom: spaceToPx('14') }}
            >
              {item.label}
            </span>
            {/* 选中态 1px 绿色下划线，与容器底部 0.5px 分隔线重叠（ddds 选项卡.tsx 第 59-60 行
             * `marginBottom: -1` 的等效写法）：absolute + bottom:horizontalExpand，在按钮自身的
             * padding-box 坐标系里精确落在"内容 42px 高度"结束的那条线上，不受触控热区扩展影响
             * （expand 让按钮的 padding-box 变高、又用等量负 margin 抵消回流布局尺寸，下划线的
             * bottom 偏移量取 horizontalExpand 正好补偿这一层，见 rules.md「决策：选中态下划线」）。 */}
            {selected && <span aria-hidden className="absolute left-0 w-full bg-brand" style={{ height: vars.size['1'], bottom: horizontalExpand }} />}
          </button>
        )
      })}
    </div>
  )
}
