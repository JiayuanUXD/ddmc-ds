import { values } from '@ddmc-ds/tokens'
import type { Demo } from '../contract/index.js'
import { DeviceProvider } from '../device/index.js'
import { ImageViewer } from './ImageViewer.js'

/** 参考机型整屏 layout.screen（设计负责人 2026-09-30 决定 D-7 起为 390×844） */
const SCREEN = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }

/** 生成一张"照片占位"图片：纯色矩形 + 居中文字，内嵌 SVG data URI（不依赖任何外部/二进制图片
 * 资源，见 swiper/rules.md「决策：示例幻灯片用内嵌 SVG data URI」同样的理由）。颜色取自本仓库色板
 * primitive 层，不是写死的十六进制字面量。尺寸是参考机型整屏。 */
function placeholderImage(label: string, bg: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SCREEN.width}" height="${SCREEN.height}"><rect width="${SCREEN.width}" height="${SCREEN.height}" fill="${bg}"/><text x="50%" y="50%" font-size="28" fill="${values.color.white['1000']}" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif">${label}</text></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

const IMAGE_1 = placeholderImage('Image 1', values.color.green['500'])
const IMAGE_2 = placeholderImage('Image 2', values.color.blue['500'])
const IMAGE_3 = placeholderImage('Image 3', values.color.orange['500'])

// 打开态截图：DeviceProvider 内渲染 visible=true 的settled 状态（与 Sheet/Dialog/Menu 的示例惯例一致）。
export const demos: Demo[] = [
  {
    name: 'single',
    label: '单图（打开态）',
    render: () => (
      <DeviceProvider>
        <ImageViewer visible images={[IMAGE_1]} onClose={() => {}} onIndexChange={() => {}} />
      </DeviceProvider>
    ),
  },
  {
    name: 'multi',
    label: '多图（打开态，可切换）',
    render: () => (
      <DeviceProvider>
        <ImageViewer visible images={[IMAGE_1, IMAGE_2, IMAGE_3]} onClose={() => {}} onIndexChange={() => {}} />
      </DeviceProvider>
    ),
  },
]
