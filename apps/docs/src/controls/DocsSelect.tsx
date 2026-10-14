// 文档站共用的下拉框（设计负责人 2026-10-14「下拉框的样式修复一下」，附图是页面详情 /pages/cart 的「状态」下拉框）。
// 原来三处（页面详情的「状态」、动效页的「时长」「缓动」）各写一串同样的类名，appearance: auto，各浏览器自带外观，与外壳的其他控件不统一。
// 现在三处都用它：仍是原生 <select>（选项弹层、键盘操作、读屏都用系统自带的），只改外观，样式见 styles/controls.css。
// 向下的箭头是 Gravity UI 的 chevron-down（文档站页面上的控件图标——复制、外链、源码——都取这一套，见 icons/DocsIcon.tsx），经 DocsIcon 渲染（对读屏隐藏），
// 盖在 <select> 右侧、不挡点击（pointer-events: none），点在箭头上就是点下拉框。可访问名称照旧由外面的 <label> 给。
// 不收 className：外观统一由这里定；也不收 multiple、size（那是列表框，不是下拉框，这套外观不适用）。
import { ChevronDown } from '@gravity-ui/icons'
import type { SelectHTMLAttributes } from 'react'
import { DocsIcon } from '../icons/DocsIcon.js'

export type DocsSelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'className' | 'multiple' | 'size'>

export function DocsSelect({ children, ...props }: DocsSelectProps) {
  return (
    <span className="docs-select">
      <select {...props} className="docs-select-input docs-text-nav">
        {children}
      </select>
      <DocsIcon icon={ChevronDown} className="docs-select-icon" />
    </span>
  )
}
