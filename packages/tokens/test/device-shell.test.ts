// 手机外壳的设计变量（设计负责人 2026-10-13：App 页面预览——文档站页面详情、页面总览卡片、导出查看器——加 iPhone 刘海屏真机外观的手机外壳，组件预览不加）。
// 外壳是展示层，不对应 Figma 节点：尺寸与颜色登记在 app 层（src/app/device-shell.json），不进 Figma 回写、暂定清单与覆盖率（README「app 级别」一节）。
// 这里钉住：登记位置与写法（中文标签、出处、暂定）、两个主题取值相同（机身都是黑色）、几个尺寸之间的关系（外圆角与屏幕圆角同心）；
// 外壳本身的渲染在 packages/ui/test/browser/device-shell.test.tsx，三处接入在文档站与导出的测试里。
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { loadTokenManifest, type TokenEntry } from '../src/manifest.js'

const PKG_ROOT = fileURLToPath(new URL('..', import.meta.url))
const SOURCE = join(PKG_ROOT, 'src/app/device-shell.json')
const DIST = join(PKG_ROOT, 'dist')
const SOURCE_NOTE = '设计负责人 2026-10-13 参考图（iPhone 刘海屏真机外观）'

interface SourceToken {
  $type: string
  $value: string
  $description?: string
  $extensions?: { 'com.ddmc'?: { label?: string; provisional?: boolean } }
}

const source = (): Record<string, SourceToken> => (JSON.parse(readFileSync(SOURCE, 'utf8')) as { 'device-shell': Record<string, SourceToken> })['device-shell']
const manifest = () => loadTokenManifest(join(DIST, 'tokens.json'))
const shellTokens = (): TokenEntry[] => manifest().tokens.filter((t) => t.path.startsWith('device-shell.'))
const px = (path: string): number => {
  const token = manifest().tokens.find((t) => t.path === path)
  expect(token, `${path} 要有登记`).toBeDefined()
  expect(String(token!.value), `${path} 是像素值`).toMatch(/^\d+(?:\.\d+)?px$/)
  return Number.parseFloat(String(token!.value))
}

/** 外壳要用到的全部变量：尺寸（机身、屏幕、刘海、侧键）与颜色（机身、边缘、侧键） */
const EXPECTED_PATHS = [
  'device-shell.bezel-width',
  'device-shell.edge-width',
  'device-shell.body-radius',
  'device-shell.screen-radius',
  'device-shell.notch-width',
  'device-shell.notch-height',
  'device-shell.notch-radius',
  'device-shell.notch-ear-radius',
  'device-shell.button-width',
  'device-shell.silent-switch-top',
  'device-shell.silent-switch-height',
  'device-shell.volume-up-top',
  'device-shell.volume-down-top',
  'device-shell.volume-button-height',
  'device-shell.power-button-top',
  'device-shell.power-button-height',
  'device-shell.body-color',
  'device-shell.edge-color',
  'device-shell.button-color',
]

describe('手机外壳的设计变量（设计负责人 2026-10-13）', () => {
  it('登记在 app 层的 src/app/device-shell.json，路径正好是外壳用到的这些，tier 是 app（不进 Figma 回写、暂定清单与覆盖率）', () => {
    expect(Object.keys(source()).map((key) => `device-shell.${key}`).sort()).toEqual([...EXPECTED_PATHS].sort())
    const tokens = shellTokens()
    expect(tokens.map((t) => t.path).sort()).toEqual([...EXPECTED_PATHS].sort())
    for (const token of tokens) expect(token.tier, token.path).toBe('app')
  })

  it('每条：中文标签以「手机外壳·」开头、标暂定，说明写出处（设计负责人 2026-10-13 参考图）', () => {
    for (const [key, token] of Object.entries(source())) {
      const meta = token.$extensions?.['com.ddmc']
      expect(meta?.label, key).toMatch(/^手机外壳·[一-龥]/)
      expect(meta?.provisional, `${key} 标暂定`).toBe(true)
      expect(token.$description, `${key} 的说明写出处`).toContain(SOURCE_NOTE)
    }
  })

  it('尺寸写参考机型规格的依据：说明里写 iPhone 12–14 刘海屏代际（与参考机型 layout.screen 390×844 同一代）', () => {
    for (const [key, token] of Object.entries(source())) {
      if (token.$type !== 'dimension') continue
      expect(token.$description, `${key} 的说明写规格依据`).toMatch(/iPhone 1[234]/)
    }
  })

  // 评审 M4：没有官方尺寸、按参考图目测的取值（侧键、机身边缘、刘海圆角与两肩），说明里只写取的 pt 值与「目测的近似值」，不写换算出来的毫米数（假精度）
  it('目测的取值不写毫米数：侧键、机身边缘、刘海圆角与两肩的说明写明「按参考图目测的近似值」', () => {
    const eyeballed = ['edge-width', 'notch-radius', 'notch-ear-radius', 'button-width', 'silent-switch-top', 'silent-switch-height', 'volume-up-top', 'volume-down-top', 'volume-button-height', 'power-button-top', 'power-button-height']
    for (const key of eyeballed) {
      const description = source()[key]!.$description!
      expect(description, key).toContain('按参考图目测的近似值')
      expect(description, `${key} 不写毫米数`).not.toMatch(/\d\s*mm/)
    }
  })

  it('颜色引用原始色，不写死：机身是纯黑 color.neutral.1000，机身边缘与侧键是深灰（原始灰阶里的一档）', () => {
    const tokens = source()
    expect(tokens['body-color']!.$value).toBe('{color.neutral.1000}')
    for (const key of ['edge-color', 'button-color']) expect(tokens[key]!.$value, key).toMatch(/^\{color\.neutral\.\d+\}$/)
    const values = Object.fromEntries(shellTokens().map((t) => [t.path, String(t.value)]))
    expect(values['device-shell.body-color']).toBe('#000000')
    expect(values['device-shell.edge-color'], '边缘是灰，不是机身的纯黑').not.toBe('#000000')
    expect(values['device-shell.button-color'], '侧键是灰，不是机身的纯黑').not.toBe('#000000')
  })

  it('深浅两主题取值相同（机身都是黑色）：没有 device-shell 的深色文件，tokens.json 不带 modes，tokens.css 只在 :root 里声明', () => {
    for (const token of shellTokens()) expect(token.modes, token.path).toBeUndefined()
    const css = readFileSync(join(DIST, 'tokens.css'), 'utf8')
    const rootBlock = css.slice(0, css.indexOf('\n}\n') + 3)
    expect(rootBlock.startsWith(':root {')).toBe(true)
    for (const path of EXPECTED_PATHS) expect(rootBlock, path).toContain(`--${path.replace(/\./g, '-')}:`)
    expect(css.slice(rootBlock.length), ':root 之外的主题块里没有 --device-shell-*').not.toContain('--device-shell-')
  })

  it('机身外圆角与屏幕圆角同心：外圆角 = 屏幕圆角 + 黑边 + 机身边缘', () => {
    expect(px('device-shell.body-radius')).toBe(px('device-shell.screen-radius') + px('device-shell.bezel-width') + px('device-shell.edge-width'))
  })

  it('刘海整块盖住页面自己画的灵动岛（状态栏 status-bar.pill-*，上边距 space.10）：比胶囊宽，下沿不高于胶囊下沿', () => {
    expect(px('device-shell.notch-width')).toBeGreaterThan(px('status-bar.pill-width'))
    expect(px('device-shell.notch-height')).toBeGreaterThanOrEqual(px('space.10') + px('status-bar.pill-height'))
  })

  // 评审 I1：导出查看器在视口窄于外壳时不画外壳。断点登记在 viewer 自己的 app 层变量里（媒体查询里不能用 var()，查看器运行时读它拼查询），
  // 取值钉住为外壳总宽（屏幕 + 两侧黑边、边缘、侧键）再加两侧各 space.16 的留白，外壳尺寸变了它要跟着改
  it('导出查看器显示外壳的最小视口宽度 viewer.breakpoint-device-shell = 外壳总宽（屏幕 + 两侧黑边、边缘、侧键）+ 两侧各 space.16', () => {
    const shellWidth = px('layout.screen.width') + 2 * (px('device-shell.bezel-width') + px('device-shell.edge-width') + px('device-shell.button-width'))
    expect(px('viewer.breakpoint-device-shell')).toBe(shellWidth + 2 * px('space.16'))
    const token = manifest().tokens.find((t) => t.path === 'viewer.breakpoint-device-shell')!
    expect(token.tier).toBe('app')
    expect(token.label).toMatch(/^查看器·/)
  })

  it('侧键按从上到下的顺序排在机身里：静音键在音量键上面，两个音量键不重叠，都落在机身高度以内', () => {
    const bodyHeight = px('layout.screen.height') + 2 * (px('device-shell.bezel-width') + px('device-shell.edge-width'))
    const silentBottom = px('device-shell.silent-switch-top') + px('device-shell.silent-switch-height')
    const volumeUpBottom = px('device-shell.volume-up-top') + px('device-shell.volume-button-height')
    expect(silentBottom).toBeLessThan(px('device-shell.volume-up-top'))
    expect(volumeUpBottom).toBeLessThan(px('device-shell.volume-down-top'))
    expect(px('device-shell.volume-down-top') + px('device-shell.volume-button-height')).toBeLessThan(bodyHeight)
    expect(px('device-shell.power-button-top') + px('device-shell.power-button-height')).toBeLessThan(bodyHeight)
    expect(px('device-shell.silent-switch-top')).toBeGreaterThan(px('device-shell.body-radius'))
  })
})
