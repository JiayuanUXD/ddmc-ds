import type { KeyboardEvent } from 'react'
import { useEffect, useState } from 'react'
import { vars } from '@ddmc-ds/tokens'
import type { BadgeData } from '../badge/Badge.js'
import { Badge } from '../badge/Badge.js'
import { useRovingFocus } from '../behavior/roving-focus.js'
import { componentMarkers } from '../contract/index.js'
import { HomeIndicator } from '../home-indicator/HomeIndicator.js'
import { Icon } from '../icon/Icon.js'
import type { IconName } from '../icon/names.js'
import { LayeredImage, LayerImg } from '../layered-image.js'
import { AI_CIRCLE_SRC, AI_TEXT_LAYER, TAB_ICON_ASSET_LAYERS } from './assets/layers.js'
import type { TabBarIconAssetKey } from './assets/layers.js'
import './tab-bar-icon-swap.css'
import { tabBarMeta } from './tab-bar.meta.js'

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
  /** 原始分层图形（P3-R19，见 rules.md「决策：选中态视觉改由颜色区分」一节的 iconAsset 补充）。传入后
   * 忽略 icon/selectedIcon，改用原始资产按选中/未选中状态分层渲染；不传时走 icon/selectedIcon
   * 的通用配色路径（文档化为"generic path"）。 */
  iconAsset?: TabBarIconAssetKey
  badge?: TabBarBadgeData
  /** 默认标准 tab（图标+文案）。'ai' 对应底部导航中间的"AI 广告位"（整格一张图，见 rules.md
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

const markers = componentMarkers(tabBarMeta)

/** Track C（fix-wave.md）：与 tabs/Tabs.js、menu/Menu.js、select-button/SelectButton.js 共用同一份
 * 实现（`behavior/roving-focus.ts`）。重新导出只是为了保留既有的深路径导入
 * `import { wrapIndex } from '../src/tab-bar/TabBar.js'`（单测用），不从 index.ts 的公开桶重新导出
 * ——见 tabs/index.ts 顶部注释同一个理由。 */
export { wrapIndex } from '../behavior/roving-focus.js'

/** `iconAsset` 精确复刻路径：30×30 容器（`size['30']`），按选中/未选中状态渲染原始分层资产
 * （见 rules.md 的 iconAsset 补充说明）。「吃什么」以外的容器都 `overflow:hidden`
 * （「吃什么」的 Union 轮廓本来就略微溢出，见 assets/layers.ts 的 `overflowHidden`）。分层渲染
 * 用共享的 `LayeredImage`（Track C：与 LocationBar 的福利中心图形共用同一份实现，不再各自维护一份
 * LayerImg 拷贝，见 `src/layered-image.tsx`）。
 *
 * 选中/未选中切换动画（设计负责人 2026-10-27 决定）：两套分层图**始终同时挂载**、绝对定位重叠在
 * 同一个 30×30 容器里，由 `data-state` 决定哪一套可见；切换时按 `tab-bar-icon-swap.css` 的
 * 透明度 + 轻微缩放做交叉过渡（200ms、标准缓动，`prefers-reduced-motion` 下直接切换）。这样做的
 * 原因是精确复刻的选中/未选中是两套完全不同的图层组合，直接换图只能瞬切；两套叠放不改变布局尺寸，
 * 也不会让相邻 tab 跳动。 */
function TabBarAssetIcon({ assetKey, selected }: { assetKey: TabBarIconAssetKey; selected: boolean }) {
  const spec = TAB_ICON_ASSET_LAYERS[assetKey]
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
      <span className="tab-bar-icon-swap" data-state={selected ? 'selected' : 'default'} aria-hidden="true">
        {(['default', 'selected'] as const).map((state) => (
          <span key={state} className="tab-bar-icon-swap__layer" data-layer={state}>
            <LayeredImage layers={spec[state]} />
          </span>
        ))}
      </span>
    </div>
  )
}

/** `variant:'ai'` 广告位：38×38 渐变圆铺满容器（非绝对定位），
 * "Ai✦" 文字层叠在上面；同一张图不区分选中态（见 rules.md「决策：AI 广告位」）。 */
function TabBarAIIcon() {
  return (
    <div style={{ position: 'relative', width: vars.tabBar.aiCircleSize, height: vars.tabBar.aiCircleSize, flexShrink: 0 }}>
      <img src={AI_CIRCLE_SRC} alt="" aria-hidden style={{ display: 'block', width: '100%', height: '100%' }} />
      <LayerImg src={AI_TEXT_LAYER.src} inset={AI_TEXT_LAYER.inset} />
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
 * - 没有 tab panel：不渲染 `aria-controls`（裁决 1 第 8 条，底部导航切的是整页路由，不是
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
  const [activeIndex, setActiveIndex] = useState(selectedIndex >= 0 ? selectedIndex : 0)
  // Track C：索引计算/DOM 焦点移动交给共享 hook（与 Tabs/Menu/SelectButton 同一份实现）；hook 返回
  // 目标下标后这里只更新 activeIndex，不连带提交——TabBar 是手动激活（方向键只移动焦点，不切换选中
  // 值），这个"不提交"的决定权正是共享 hook 特意留给调用方的地方，见 roving-focus.ts 顶部注释。
  const { itemRef, handleKeyDown: rovingKeyDown } = useRovingFocus<HTMLButtonElement>({ length: items.length })

  useEffect(() => {
    if (selectedIndex >= 0) setActiveIndex(selectedIndex)
  }, [selectedIndex])

  // 点击任一 tab 都无条件触发切换，即使点的是当前已选中的
  // tab（不像 select-button 的 commit 会跳过"点击已选中项"）——保留这个差异，不额外发明去重逻辑。
  function commit(index: number): void {
    const item = items[index]
    if (!item) return
    if (!isControlled) setInternal(item.key)
    onChange?.({ key: item.key })
  }

  function handleKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number): void {
    const target = rovingKeyDown(e, index)
    if (target === undefined) return
    setActiveIndex(target)
  }

  return (
    <div
      {...markers}
      className={['flex w-full shrink-0 flex-col', className].filter(Boolean).join(' ')}
      // 底色 tab-bar.bg：浅色是页面底（与原来的 bg-page 同值），夜间按夜间稿是卡片底（组件暗黑模式 D4）；
      // 上边线 tab-bar.top-border：分割线，浅色与原来的描边·默认同值，夜间 #515151（设计负责人 2026-10-14，主会话裁定）
      style={{ backgroundColor: vars.tabBar.bg, borderTopWidth: vars.size['0-5'], borderTopStyle: 'solid', borderTopColor: vars.tabBar.topBorder }}
    >
      <div role="tablist" aria-label={ariaLabel} className="flex w-full" style={{ height: vars.size['44'] }}>
        {items.map((item, index) => {
          const selected = item.key === current
          const isAI = item.variant === 'ai'
          const iconName = selected ? (item.selectedIcon ?? item.icon) : item.icon
          return (
            <button
              key={item.key}
              ref={itemRef(index)}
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
                  <span className={['tab-bar-label', 'type-standard-11', 'whitespace-nowrap', selected ? 'text-brand' : 'text-secondary'].join(' ')}>{item.label}</span>
                </>
              )}
            </button>
          )
        })}
      </div>
      {/* 横条不传 mode：跟随页面主题（浅色黑条、暗黑模式白条，组件暗黑模式 D3），底部导航本身在暗黑模式下是深色 */}
      {showHomeIndicator && <HomeIndicator />}
    </div>
  )
}
