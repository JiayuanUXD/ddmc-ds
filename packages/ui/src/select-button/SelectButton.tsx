import type { KeyboardEvent } from 'react'
import { useState } from 'react'
import { useRovingFocus } from '../behavior/roving-focus.js'
import { componentMarkers } from '../contract/index.js'
import { selectButtonContract } from './select-button.contract.js'
import { SelectButtonMark } from './SelectButtonOption.js'
import type { SelectButtonTheme } from './SelectButtonOption.js'

export interface SelectButtonOptionData {
  /** 选项值，onChange 与 value/defaultValue 都以它为准 */
  value: string
  /** 选项文案（ddds 的 选择按钮 本身不带文字，见 rules.md「组 API 决策」，标签文案由本组件补齐） */
  label: string
  /** 副标题，展示在文案下方（如地址的详细门牌号） */
  subtitle?: string
  /** 标签文案，展示在文案右侧（如配送时段的「最快」） */
  tag?: string
  /** 禁用（不可选）：ddds「不可选」状态，如已售罄规格、不支持的配送时段 */
  disabled?: boolean
}

export interface SelectButtonProps {
  options: SelectButtonOptionData[]
  /** 选中值（受控）：传入后组件不再维护内部选中状态，以它为准；需配合 onChange 使用 */
  value?: string
  /** 默认选中值（非受控）：仅用于首次渲染；不传表示初始未选中（ddds「未选中」状态） */
  defaultValue?: string
  /** 类型：default=默认绿色（默认），green-card=绿卡会员金色；整组统一，不支持单个选项单独换主题 */
  type?: SelectButtonTheme
  /** 整组禁用：任何选项都不可点击、不触发 onChange；与单个选项自己的 disabled 相互独立、可叠加 */
  disabled?: boolean
  onChange?: (payload: { value: string }) => void
  /** 无障碍名称（如"选择收货地址"），供屏幕阅读器朗读这是一个什么单选组；必填 */
  'aria-label': string
  className?: string
}

const markers = componentMarkers(selectButtonContract)

/** Track C（fix-wave.md）：与 tabs/Tabs.js、tab-bar/TabBar.js、menu/Menu.js 共用同一份实现
 * （`behavior/roving-focus.ts`）。重新导出只是为了保留既有的深路径导入
 * `import { nextEnabledIndex } from '../src/select-button/SelectButton.js'`（单测用），不从
 * index.ts 的公开桶重新导出——见 select-button/index.ts 顶部注释。 */
export { nextEnabledIndex } from '../behavior/roving-focus.js'

/**
 * 互斥单选的可访问选项组（地址、配送时段、规格），`role="radiogroup"` 包裹若干 `role="radio"`
 * 行——WAI-ARIA radio group 模式：roving tabindex（只有选中项可 Tab 到，未选中任何项时是第一个
 * 启用项）、方向键移动焦点的同时移动选中（越界回绕、跳过禁用项），Space 选中当前聚焦项（原生
 * `<button>` 自带，见下方「为什么不用自定义键盘处理」）。组 API 决策见 rules.md。
 */
export function SelectButton({ options, value, defaultValue, type = 'default', disabled = false, onChange, 'aria-label': ariaLabel, className }: SelectButtonProps) {
  const [internal, setInternal] = useState(defaultValue)
  const isControlled = value !== undefined
  const current = isControlled ? value : internal

  const disabledFlags = options.map((opt) => disabled || !!opt.disabled)
  const checkedIndex = options.findIndex((opt) => opt.value === current)
  const firstEnabledIndex = disabledFlags.findIndex((d) => !d)
  const tabbableIndex = checkedIndex >= 0 ? checkedIndex : firstEnabledIndex
  // Track C：索引计算（含跳过禁用项）/DOM 焦点移动交给共享 hook（与 Tabs/TabBar/Menu 同一份实现，
  // `orientation:'both'` 让 ArrowRight/ArrowDown 都前进、ArrowLeft/ArrowUp 都后退——本组件没有横竖
  // 概念，两组方向键历来等价）。`homeEnd:false`：原实现从不支持 Home/End，迁移只搬行为，不顺带新增。
  const { itemRef, handleKeyDown: rovingKeyDown } = useRovingFocus<HTMLButtonElement>({
    length: options.length,
    orientation: 'both',
    disabledFlags,
    homeEnd: false,
  })

  function commit(index: number): void {
    const opt = options[index]
    if (!opt || disabled || opt.disabled || opt.value === current) return
    if (!isControlled) setInternal(opt.value)
    onChange?.({ value: opt.value })
  }

  // 键盘处理只需要接管方向键：Space/Enter 是原生 <button> 自带的行为（keyup/keydown 触发它自己的
  // click），会走下面同一个 onClick={() => commit(index)}，不需要在这里再手动分支处理一遍
  // （与 pressable/rules.md「原生按钮行为，组件不需要额外接线」同样的理由）。
  function handleKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number): void {
    const target = rovingKeyDown(e, index)
    if (target === undefined) return
    commit(target)
  }

  return (
    <div {...markers} role="radiogroup" aria-label={ariaLabel} className={['flex flex-col', className].filter(Boolean).join(' ')}>
      {options.map((opt, index) => {
        const isDisabled = disabled || !!opt.disabled
        const state = opt.value === current ? 'selected' : isDisabled ? 'disabled' : 'unselected'
        return (
          <button
            key={opt.value}
            ref={itemRef(index)}
            type="button"
            role="radio"
            aria-checked={opt.value === current}
            disabled={isDisabled}
            tabIndex={index === tabbableIndex ? 0 : -1}
            onClick={() => commit(index)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className="flex w-full items-center gap-9 bg-transparent py-9 px-3 text-left"
          >
            <SelectButtonMark state={state} type={type} />
            <span className="flex min-w-0 flex-1 flex-col gap-3">
              <span className="flex items-center gap-6">
                <span className="type-standard-14 text-primary">{opt.label}</span>
                {opt.tag != null && <span className="type-standard-12 text-brand">{opt.tag}</span>}
              </span>
              {opt.subtitle != null && <span className="type-standard-12 text-tertiary">{opt.subtitle}</span>}
            </span>
          </button>
        )
      })}
    </div>
  )
}
