import type { ReactElement } from 'react'
import { componentMarkers } from '../contract/index.js'
import { iconContract } from './icon.contract.js'
import type { IconName } from './names.js'
import { RAW_SVGS } from './raw-svgs.js'

export type IconSize = 12 | 16 | 24 | 32

export interface IconProps {
  /** 图标名，对应 src/icon/svg/ 下的目录名 */
  name: IconName
  /** 尺寸，默认 24 */
  size?: IconSize
  /** 设计变量颜色工具类，如 "icon-primary"；不传则继承父元素 currentColor */
  className?: string
}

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
    // 可选链兜底：import.meta.env 只在经过 Vite 转换的模块里才存在（Vitest 的 "unit" project
    // 底层也是 vite-node，一样有这个对象）。真正脱离 Vite 的纯 node 环境（比如直接用 `tsx` 跑，
    // 见 test/icon-node-safety.test.ts）里 import.meta.env 是 undefined，裸访问 `.DEV` 会抛
    // "Cannot read properties of undefined"——一个不存在的图标名不应该在这类环境下把整个渲染
    // 打断，只是少打一行调试用的 console.warn。
    if (import.meta.env?.DEV) {
      console.warn(`[Icon] 未找到图标：name="${name}" size=${size}`)
    }
    // 占位元素：保持与正常渲染一致的尺寸，避免布局塌陷。`data-ddmc-icon-missing` 是安全网标记
    // （fix round 1 #2）：apps/export 的导出期图标子集插件按页算出的子集如果漏算了某个图标，
    // 导出产物里会出现这个标记而不是无声无息地少一个图标；导出测试对默认态/每个声明的状态/
    // 打开浮层后分别断言这个标记出现次数为 0。
    return <span {...markers} data-ddmc-icon-missing={`${name}/${size}`} className={rootClassName} />
  }

  return <span {...markers} className={rootClassName} dangerouslySetInnerHTML={{ __html: svg }} />
}
