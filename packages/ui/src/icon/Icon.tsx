import { vars } from '@ddmc-ds/tokens'
import type { CSSProperties, ReactElement } from 'react'
import { componentMarkers } from '../contract/index.js'
import { iconMeta } from './icon.meta.js'
import type { IconName } from './names.js'
import { RAW_SVGS } from './raw-svgs.js'

export type IconSize = 11 | 12 | 14 | 16 | 24 | 32

export interface IconProps {
  /** 图标名，对应 src/icon/svg/ 下的目录名 */
  name: IconName
  /** 尺寸，默认 24；Cart 另有 11/14px；导购加减符号另有 14px 原生尺寸 */
  size?: IconSize
  /** 设计变量颜色工具类，如 "icon-primary"；不传则继承父元素 currentColor */
  className?: string
}

const SVG_KEY_PATTERN = /^\.\/svg\/(.+)\/(11|12|14|16|24|32)\.svg$/

/** SVG 内的具体 hex 颜色（fill/stroke）统一替换为 currentColor，交给外部通过 CSS color 控制 */
function toCurrentColor(raw: string): string {
  return raw
    .replace(/stroke="#[0-9A-Fa-f]{3,8}"/g, 'stroke="currentColor"')
    .replace(/fill="#[0-9A-Fa-f]{3,8}"/g, 'fill="currentColor"')
}

/** `${IconName}/${IconSize}` → 已替换颜色的 svg 字符串，模块加载时构建一次 */
const ICON_SVGS: Map<string, string> = new Map()

/** 把一份 raw-svgs.ts 同样形状的记录（"./svg/<name>/<size>.svg" → 文件内容）解析后合并进
 * ICON_SVGS；模块加载时的初始填充与下面 registerIconSvgs 的运行时追加都走这一份逻辑，不重复。 */
function registerRawSvgs(rawSvgs: Record<string, string>): void {
  for (const [path, raw] of Object.entries(rawSvgs)) {
    const matched = SVG_KEY_PATTERN.exec(path)
    if (!matched) continue
    const [, name, size] = matched
    ICON_SVGS.set(`${name}/${size}`, toCurrentColor(['Cart', 'Coupon Close'].includes(name) ? raw.replace(/(fill|stroke)="white"/g, '$1="currentColor"') : raw))
  }
}
registerRawSvgs(RAW_SVGS)

/**
 * 内部/仅文档站使用的图标注册扩展点（阶段 3 任务 4 需求 5）：把额外的原始 SVG（与 raw-svgs.ts 的
 * RAW_SVGS 同样的形状）合并进 Icon 组件自己的查表，不替换、只新增/覆盖同名条目。
 *
 * **不对页面/业务代码开放**：不从 packages/ui 的公开入口（src/index.ts、src/icon/index.ts）
 * 导出，只能通过 "@ddmc-ds/ui/icon-registry" 这个显式深路径导入（package.json exports 单独
 * 声明的子路径，与 "./icon-names" 是同一类"内部但需要被少数特定调用方用到"的深路径，不进公开
 * 桶）。真正的图标数据来源应该始终是 raw-svgs.ts 的全量 glob（库自身构建/开发/测试）或
 * apps/export 的图标子集插件（导出构建按页算出的窄子集）；这个函数唯一的调用方是文档站 Icon 组件页的
 * 「全部图标」图库（apps/docs/src/pages/components/IconGallery.tsx，渲染在文档站外壳里）——渲染图库*之前*
 * 把全量图标集异步注册进来。组件预览 iframe 不调用它：预览入口不能有按需加载（见 apps/docs/src/main-preview.tsx，
 * apps/docs/test/preview-entry.test.ts 守着）。这是"渲染前准备好数据"，不是"边渲染边异步加载"：
 * Icon 组件自己的渲染路径（下面的 Icon() 函数）全程保持同步，不因为这个函数的存在而改变
 * （src/icon/rules.md 已注明这条边界）。
 */
export function registerIconSvgs(rawSvgs: Record<string, string>): void {
  registerRawSvgs(rawSvgs)
}

const SIZE_CLASS: Record<IconSize, string> = {
  11: '',
  14: '',
  12: 'w-icon-12 h-icon-12',
  16: 'w-icon-16 h-icon-16',
  24: 'w-icon-24 h-icon-24',
  32: 'w-icon-32 h-icon-32',
}

const markers = componentMarkers(iconMeta)

/**
 * 所有需要图标的场景必须使用这个组件，禁止内联 SVG 或引入第三方图标库（见 rules.md）。
 * 颜色不是独立的 prop：SVG 内部已替换为 currentColor，通过 `className` 传入设计变量
 * 颜色工具类（如 `icon-primary`）来设置 CSS `color`，从而控制图标颜色。
 */
export function Icon({ name, size = 24, className }: IconProps): ReactElement {
  const svg = ICON_SVGS.get(`${name}/${size}`)
  const nativeSize = size === 11 ? vars.icon.size11 : size === 14 ? vars.icon.size14 : undefined
  const nativeStyle: CSSProperties | undefined = nativeSize ? { width: nativeSize, height: nativeSize } : undefined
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
    return <span {...markers} data-ddmc-icon-missing={`${name}/${size}`} className={rootClassName} style={nativeStyle} />
  }

  return <span {...markers} className={rootClassName} style={nativeStyle} dangerouslySetInnerHTML={{ __html: svg }} />
}
