import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { values } from '@ddmc-ds/tokens'

// 参考机型（layout.screen；设计负责人 2026-09-30 决定 D-7 起为 390×844）：视口一律从设计变量取，不写死数字（守卫：tools/structure/test/device-viewport.test.ts）
const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }

/**
 * 从 base64 编码的 PNG 里读出 IHDR 块的宽高（大端 uint32，偏移量 16/20，PNG 规范固定布局：
 * 8 字节签名 + 4 字节块长度 + 4 字节 "IHDR" + 4 字节宽 + 4 字节高 + ...）。
 */
function decodePngSize(base64: string): { width: number; height: number } {
  const binary = atob(base64)
  const readUint32BE = (offset: number): number =>
    ((binary.charCodeAt(offset) << 24) | (binary.charCodeAt(offset + 1) << 16) | (binary.charCodeAt(offset + 2) << 8) | binary.charCodeAt(offset + 3)) >>> 0
  return { width: readUint32BE(16), height: readUint32BE(20) }
}

describe('截图像素比例必须是 1:1（CSS px 等于 PNG px）', () => {
  it('固定尺寸元素（size-72，72×72px）截图后 PNG 宽高正好是 72×72，不受编排页面缩放影响', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const screen = await render(<div data-testid="fixed-size-probe" className="size-72" />)
    // save: false：只取 base64、不落盘，避免每次运行在 __screenshots__/ 下留下未跟踪文件
    const base64 = await screen.getByTestId('fixed-size-probe').screenshot({ save: false })
    const { width, height } = decodePngSize(base64)
    expect(width).toBe(72)
    expect(height).toBe(72)
  })
})
