// 文档站外壳与页面上的图标（跟进计划 F2、R1；设计负责人 2026-09-30 的补充要求：文档站图标对齐 HeroUI）。
//
// 实测 heroui.com 文档站（v3.2.6）用两套第三方开源图标，文档站在同一处用同一个图标（几何数据逐个比对过，一致）：
// - lucide（lucide-react，ISC）：顶部栏的搜索、窄屏的菜单（panel-left）、深浅色切换的太阳、月亮、显示器（airplay）、搜索弹窗里的搜索、
//   本页目录标题的 text——heroui.com 的外壳（fumadocs）用的就是它。lucide-react 固定在 0.533.0：这是 moon 还是 heroui.com 画的那条路径的
//   最后一版（0.534.0 起 moon 被重画，1.x 里 text 也被重画），要升级先对照 heroui.com 现在画的是什么；
// - Gravity UI 图标（@gravity-ui/icons，MIT，YANDEX LLC）：复制、已复制（check）、关闭（xmark）、外链、源码——HeroUI 自己的组件与示例用的图标集。
// 两个包都只加在 apps/docs 里，图标一律按名字引入（`import { Search } from 'lucide-react'`）：包都标了 sideEffects: false，打包时只留下用到的，
// 首屏预算（test/build-lazy.test.ts 的 ENTRY_BUDGET_BYTES）照旧；test/icon-sources.test.ts 守着这个写法。
//
// 图标是装饰性的：控件（按钮、链接）自己带 aria-label 或文字，所以图标一律 aria-hidden，读屏不再另报一遍。lucide 默认就是这样，
// Gravity UI 的图标没有，统一由这里加上。尺寸不写在图标上：包里的图标自带 width/height 属性，样式表（styles/icons.css）按 data-size 用 --size-* 变量覆盖成
// HeroUI 实测的尺寸（源码里不写带单位的长度）。
import type { ComponentType, SVGProps } from 'react'

/** 图标包里的图标组件：lucide 与 Gravity UI 的图标都接受 SVG 的属性 */
export type DocsIconComponent = ComponentType<SVGProps<SVGSVGElement>>

/** 图标尺寸（px）。14 深浅色切换、16 顶部栏搜索/复制/关闭/外链/本页目录标题、18 窄屏的菜单、20 搜索弹窗里的搜索，都是 HeroUI 实测的（2026-09-30，1440×900）；
 * 12 是设计变量行里的复制，沿用原来的尺寸（HeroUI 没有对应的用法）。样式表里每个取值一条规则（styles/icons.css），要加新尺寸两处一起加 */
export type DocsIconSize = 12 | 14 | 16 | 18 | 20

export interface DocsIconProps {
  icon: DocsIconComponent
  /** 默认 16 */
  size?: DocsIconSize
  /** 补充的类名（比如取文字的灰度） */
  className?: string
  /** 画成实心：fill 取当前文字色，描边（图标包自带）还在。HeroUI 的深浅色切换把三个 lucide 图标画成实心，别处都是线条图标 */
  filled?: boolean
}

export function DocsIcon({ icon: Icon, size = 16, className, filled = false }: DocsIconProps) {
  // 不能写成 fill={filled ? 'currentColor' : undefined}：lucide 把传进来的属性铺在默认属性（fill="none"）后面，显式的 undefined 会把 fill="none" 盖掉，
  // 线条图标就全被涂黑了。不实心时一个 fill 也不传
  const fill = filled ? { fill: 'currentColor' } : undefined
  return <Icon className={className ? `docs-icon ${className}` : 'docs-icon'} data-size={size} aria-hidden="true" {...fill} />
}
