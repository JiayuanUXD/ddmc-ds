import { values } from '@ddmc-ds/tokens'
import type { Demo } from '../contract/index.js'
import { Swiper } from './Swiper.js'

/** 参考机型屏宽 layout.screen.width（设计负责人 2026-09-30 决定 D-7 起为 390） */
const SCREEN_WIDTH = Number.parseFloat(values.layout.screen.width)

/** 生成一张"照片占位"幻灯片：纯色矩形 + 居中文字，作为 data URI 内嵌 SVG（不依赖任何外部/二进制
 * 图片资源）。颜色取自本仓库色板（primitive 层，与设计稿无对应关系，仅用于区分示例中的几张幻灯片），
 * 不是写死的十六进制字面量。宽度取参考机型屏宽，整宽轮播里按 1:1 显示，高度仍是 280。 */
function placeholderSlide(label: string, bg: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SCREEN_WIDTH}" height="280"><rect width="${SCREEN_WIDTH}" height="280" fill="${bg}"/><text x="50%" y="50%" font-size="28" fill="${values.color.white['1000']}" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif">${label}</text></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

const SLIDE_1 = placeholderSlide('Slide 1', values.color.green['500'])
const SLIDE_2 = placeholderSlide('Slide 2', values.color.blue['500'])
const SLIDE_3 = placeholderSlide('Slide 3', values.color.orange['500'])

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（3 张，指示点）',
    render: () => (
      <Swiper aria-label="首页头图轮播" onIndexChange={() => {}}>
        <img src={SLIDE_1} alt="" className="block h-full w-full object-cover" />
        <img src={SLIDE_2} alt="" className="block h-full w-full object-cover" />
        <img src={SLIDE_3} alt="" className="block h-full w-full object-cover" />
      </Swiper>
    ),
  },
  {
    name: 'single',
    label: '单张（不显示指示点）',
    render: () => (
      <Swiper aria-label="商品主图">
        <img src={SLIDE_1} alt="" className="block h-full w-full object-cover" />
      </Swiper>
    ),
  },
]
