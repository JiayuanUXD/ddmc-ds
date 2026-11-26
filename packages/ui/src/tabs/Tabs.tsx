// 视觉源：Figma An7YbG0EWIpL2ha3r1Wd0B 8284:16424。只搬运 task-12-brief.md
// 明确圈定的范围——横向 2–4 等分列、竖向分类左栏；设计稿的「五列」「滚动」超出本任务范围，见 rules.md
// 「决策：横向列数——不设 columns prop，2–4 项按 items.length 派生」。
import type { KeyboardEvent } from 'react'
import { useState } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { useRovingFocus } from '../behavior/roving-focus.js'
import { componentMarkers } from '../contract/index.js'
import { tabsMeta } from './tabs.meta.js'

export type TabsOrientation = 'horizontal' | 'vertical'

export interface TabsItemData {
  /** 标识，传给 onChange 回调；也是 value/defaultValue 比对的依据 */
  key: string
  /** 文案 */
  label: string
  disabled?: boolean
}

export interface TabsProps {
  items: TabsItemData[]
  /** 横向（默认，2–4 个等分列）或竖向（分类页左栏，固定宽度、每项固定高度） */
  orientation?: TabsOrientation
  textSize?: 'default' | 'large'
  appearance?: 'default' | 'search'
  /** 受控当前选中值 */
  value?: string
  /** 非受控默认选中值，仅用于首次渲染 */
  defaultValue?: string
  onChange?: (payload: { key: string }) => void
  /** 整组 tablist 的无障碍名称，供屏幕阅读器朗读这是一个什么标签组；必须传 */
  'aria-label': string
  className?: string
}

const markers = componentMarkers(tabsMeta)

/** Track C（fix-wave.md）：与 tab-bar/TabBar.js、menu/Menu.js、select-button/SelectButton.js 共用
 * 同一份实现（`behavior/roving-focus.ts`），不再各自维护一份拷贝。这里重新导出只是为了保留既有的
 * 深路径导入 `import { wrapIndex } from '../src/tabs/Tabs.js'`（单测用），不从 index.ts 的公开桶
 * 重新导出——公开桶统一走 `export * from './behavior/index.js'`（见 src/index.ts），避免同名导出
 * 在多个组件目录各自出现一遍、在 `export *` 桶里撞出 TS2308。 */
export { wrapIndex } from '../behavior/roving-focus.js'

// 横向 tab 内容高度 42px（paddingTop 12 + 文字行高 16 + paddingBottom 14，设计取值）不足 44px 触控最小值；用 `hit-area-min-y` 工具类（Track B：CONVENTIONS.md §8）在不改变
// 视觉的前提下纵向扩展点击热区（只扩纵向：横向 tab 彼此贴边等分列宽，扩横向会跟相邻 tab 的热区
// 重叠——task-12-rulings.md 裁决 4 明确"adjacent targets must not overlap"，贴边本身就是等分列的
// 预期效果，不是"没扩到"的缺口）。竖向分类行高 48px 已经 ≥44px，同一个
// 工具类在这里是天然的 no-op（`max(100%, 44px)` 取 100%）——两种朝向统一套用同一个类，不需要按行高
// 分支判断要不要加。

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
 * - 越界回绕（`useRovingFocus`，与 TabBar/Menu/SelectButton 共用同一份 `behavior/roving-focus.ts`
 *   实现，Track C）。
 *
 * 只渲染标签条本身，不渲染内容面板（裁决 2「Tabs renders only the strip」），因此不出现
 * `aria-controls`（设计稿竖向模式连带画了右侧内容区，这部分不搬——面板内容
 * 由调用方自己组合，与 `TabBar` 不渲染路由页面是同一层次的取舍）。
 */
export function Tabs({
  items,
  orientation = 'horizontal',
  textSize = 'default',
  appearance = 'default',
  value,
  defaultValue,
  onChange,
  'aria-label': ariaLabel,
  className,
}: TabsProps) {
  const [internal, setInternal] = useState(defaultValue)
  const isControlled = value !== undefined
  const current = isControlled ? value : internal
  const selectedIndex = items.findIndex((item) => item.key === current && !item.disabled)
  const tabbableIndex = selectedIndex >= 0 ? selectedIndex : items.findIndex((item) => !item.disabled)
  const isVertical = orientation === 'vertical'
  // Track C：方向键/Home/End 的索引计算与 DOM 焦点移动交给共享 hook（与 TabBar/Menu/SelectButton
  // 同一份实现）；hook 只管"移动到哪、把焦点放过去"，返回目标下标后由这里决定要不要连带提交——
  // Tabs 是自动激活（见下面 handleKeyDown），这个决定权正是共享 hook 不替调用方做主的原因。
  const { itemRef, handleKeyDown: rovingKeyDown } = useRovingFocus<HTMLButtonElement>({
    length: items.length,
    orientation: isVertical ? 'vertical' : 'horizontal',
    disabledFlags: items.map((item) => Boolean(item.disabled)),
  })

  function commit(index: number): void {
    const item = items[index]
    if (!item || item.disabled) return
    if (!isControlled) setInternal(item.key)
    onChange?.({ key: item.key })
  }

  function handleKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number): void {
    const target = rovingKeyDown(e, index)
    if (target === undefined) return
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
              ref={itemRef(index)}
              type="button"
              role="tab"
              disabled={item.disabled}
              aria-disabled={item.disabled || undefined}
              aria-selected={selected}
              tabIndex={index === tabbableIndex ? 0 : -1}
              onClick={() => commit(index)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className="hit-area-min-y relative flex w-full items-center justify-center bg-transparent"
              style={{
                height: vars.tabs.verticalRowHeight,
                backgroundColor: selected ? vars.color.bg.card : vars.tabs.verticalInactiveBg,
              }}
            >
              <span
                style={textSize === 'large' && !selected ? { font: vars.tabs.largeText } : undefined}
                className={[
                  selected
                    ? textSize === 'large'
                      ? 'type-header-18 text-brand'
                      : 'type-header-14 text-brand'
                    : textSize === 'large'
                      ? 'text-primary'
                      : 'type-standard-14 text-primary',
                  'whitespace-nowrap',
                ].join(' ')}
              >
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
      className={['flex bg-card', appearance === 'search' ? 'w-max gap-20' : 'w-full', className]
        .filter(Boolean)
        .join(' ')}
      style={{
        borderBottomWidth: appearance === 'search' ? 0 : vars.size['0-5'],
        borderBottomStyle: 'solid',
        borderBottomColor: vars.color.border.divider,
        // 二列布局左右各留白 60px（组件值 tabs.padding-x-two-col）；
        // 三/四列不设内边距——与 items.length 一一对应，不额外发明 columns prop（见 rules.md）。
        ...(appearance !== 'search' && items.length === 2
          ? { paddingLeft: vars.tabs.paddingXTwoCol, paddingRight: vars.tabs.paddingXTwoCol }
          : {}),
      }}
    >
      {items.map((item, index) => {
        const selected = item.key === current
        return (
          <button
            key={item.key}
            ref={itemRef(index)}
            type="button"
            role="tab"
            disabled={item.disabled}
            aria-disabled={item.disabled || undefined}
            aria-selected={selected}
            tabIndex={index === tabbableIndex ? 0 : -1}
            onClick={() => commit(index)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={
              appearance === 'search'
                ? 'hit-area-min-y relative flex h-32 shrink-0 items-center gap-4 bg-transparent'
                : 'hit-area-min-y relative flex min-w-0 flex-1 flex-col items-center bg-transparent pt-12'
            }
          >
            {appearance === 'search' ? (
              <>
                <span
                  className="relative inline-flex h-32 items-center"
                  style={{
                    font:
                      textSize === 'large'
                        ? selected
                          ? vars.text.header['18']
                          : vars.tabs.largeText
                        : selected
                          ? vars.text.header['16']
                          : vars.text.standard['16'],
                    color: selected ? vars.color.text.primary : vars.color.text.secondary,
                  }}
                >
                  {item.label}
                  {selected && (
                    <span
                      aria-hidden
                      className="absolute bottom-0 left-0 right-0 mx-auto rounded-full bg-brand"
                      style={{ width: vars.size['14'], height: vars.size['3'] }}
                    />
                  )}
                </span>
              </>
            ) : (
              <>
                <span
                  className={[
                    'pb-14',
                    selected
                      ? 'type-header-14 text-brand whitespace-nowrap'
                      : 'type-standard-14 text-primary whitespace-nowrap',
                  ].join(' ')}
                >
                  {item.label}
                </span>
                {selected && (
                  <span
                    aria-hidden
                    className="absolute bottom-0 left-0 w-full bg-brand"
                    style={{ height: vars.size['1'] }}
                  />
                )}
              </>
            )}
          </button>
        )
      })}
    </div>
  )
}
