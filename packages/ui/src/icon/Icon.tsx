import type { ReactElement } from 'react'
import { componentMarkers } from '../contract/index.js'
import { iconContract } from './icon.contract.js'
import type { IconName } from './names.js'

export type IconSize = 12 | 16 | 24 | 32

export interface IconProps {
  /** 图标名，对应 src/icon/svg/ 下的目录名 */
  name: IconName
  /** 尺寸，默认 24 */
  size?: IconSize
  /** 设计变量颜色工具类，如 "icon-primary"；不传则继承父元素 currentColor */
  className?: string
}

// 构建时把 svg/ 下全部 199×4 个 SVG 作为原始字符串预打包（Vite glob，eager 加载）。
const RAW_SVGS = import.meta.glob('./svg/**/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<
  string,
  string
>

const SVG_KEY_PATTERN = /^\.\/svg\/(.+)\/(12|16|24|32)\.svg$/

/** SVG 内的具体 hex 颜色（fill/stroke）统一替换为 currentColor，交给外部通过 CSS color 控制 */
function toCurrentColor(raw: string): string {
  return raw
    .replace(/stroke="#[0-9A-Fa-f]{3,8}"/g, 'stroke="currentColor"')
    .replace(/fill="#[0-9A-Fa-f]{3,8}"/g, 'fill="currentColor"')
}

/** `${IconName}/${IconSize}` → 已替换颜色的 svg 字符串，模块加载时构建一次 */
const ICON_SVGS: Map<string, string> = new Map()
for (const [path, raw] of Object.entries(RAW_SVGS)) {
  const matched = SVG_KEY_PATTERN.exec(path)
  if (!matched) continue
  const [, name, size] = matched
  ICON_SVGS.set(`${name}/${size}`, toCurrentColor(raw))
}

const SIZE_CLASS: Record<IconSize, string> = {
  12: 'w-icon-12 h-icon-12',
  16: 'w-icon-16 h-icon-16',
  24: 'w-icon-24 h-icon-24',
  32: 'w-icon-32 h-icon-32',
}

const markers = componentMarkers(iconContract)

/**
 * 所有需要图标的场景必须使用这个组件，禁止内联 SVG 或引入第三方图标库（见 rules.md）。
 * 颜色不是独立的 prop：SVG 内部已替换为 currentColor，通过 `className` 传入设计变量
 * 颜色工具类（如 `icon-primary`）来设置 CSS `color`，从而控制图标颜色。
 */
export function Icon({ name, size = 24, className }: IconProps): ReactElement {
  const svg = ICON_SVGS.get(`${name}/${size}`)
  const rootClassName = ['inline-flex items-center justify-center shrink-0', SIZE_CLASS[size], className]
    .filter(Boolean)
    .join(' ')

  if (!svg) {
    if (import.meta.env.DEV) {
      console.warn(`[Icon] 未找到图标：name="${name}" size=${size}`)
    }
    // 占位元素：保持与正常渲染一致的尺寸，避免布局塌陷
    return <span {...markers} className={rootClassName} />
  }

  return <span {...markers} className={rootClassName} dangerouslySetInnerHTML={{ __html: svg }} />
}
