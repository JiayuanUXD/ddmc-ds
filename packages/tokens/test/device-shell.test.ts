// 手机外壳的设计变量（设计负责人 2026-10-13 加外壳；2026-10-14 要求改为 iPhone 16 Pro 外观、去掉顶部的灵动岛）。
// App 页面预览——文档站页面详情、页面总览卡片、导出查看器——的手机外壳，组件预览不加。
// 外壳是展示层，不对应 Figma 节点：尺寸与颜色登记在 app 层（src/app/device-shell.json），不进 Figma 回写、暂定清单与覆盖率（README「app 级别」一节）。
// 这里钉住：登记位置与写法（中文标签、出处、暂定、取值依据）、iPhone 16 Pro 外观的取值（屏幕仍是参考机型 390×844，外壳按 390/402 缩放）、
// 两个主题取值相同（机身都是黑色）、几个尺寸之间的关系（外圆角与屏幕圆角同心、侧键排列、查看器断点）；
// 外壳本身的渲染在 packages/ui/test/browser/device-shell.test.tsx，三处接入在文档站与导出的测试里。
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { loadTokenManifest, type TokenEntry } from '../src/manifest.js'

const PKG_ROOT = fileURLToPath(new URL('..', import.meta.url))
const SOURCE = join(PKG_ROOT, 'src/app/device-shell.json')
const DIST = join(PKG_ROOT, 'dist')
const SOURCE_NOTE = '设计负责人 2026-10-14 要求改为 iPhone 16 Pro 外观、去掉灵动岛'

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

/** 外壳要用到的全部变量：尺寸（机身、屏幕、侧键）与颜色（机身、边缘、侧键、相机控制）。iPhone 16 Pro 没有刘海，按要求也不画灵动岛：没有 notch-* */
const EXPECTED_PATHS = [
  'device-shell.bezel-width',
  'device-shell.edge-width',
  'device-shell.body-radius',
  'device-shell.screen-radius',
  'device-shell.button-width',
  'device-shell.action-button-top',
  'device-shell.action-button-height',
  'device-shell.volume-up-top',
  'device-shell.volume-down-top',
  'device-shell.volume-button-height',
  'device-shell.power-button-top',
  'device-shell.power-button-height',
  'device-shell.camera-control-top',
  'device-shell.camera-control-height',
  'device-shell.body-color',
  'device-shell.edge-color',
  'device-shell.button-color',
  'device-shell.camera-control-color',
]

/** 没有官方数值、按产品图目测的取值（侧键的凸出宽度、位置与长度） */
const EYEBALLED = [
  'button-width',
  'action-button-top',
  'action-button-height',
  'volume-up-top',
  'volume-down-top',
  'volume-button-height',
  'power-button-top',
  'power-button-height',
  'camera-control-top',
  'camera-control-height',
]
/** 由公开资料估算的取值（黑边、机身边缘、屏幕圆角）：不是官方规格 */
const ESTIMATED = ['bezel-width', 'edge-width', 'screen-radius']

describe('手机外壳的设计变量（设计负责人 2026-10-13；2026-10-14 改为 iPhone 16 Pro 外观）', () => {
  it('登记在 app 层的 src/app/device-shell.json，路径正好是外壳用到的这些，tier 是 app（不进 Figma 回写、暂定清单与覆盖率）', () => {
    expect(Object.keys(source()).map((key) => `device-shell.${key}`).sort()).toEqual([...EXPECTED_PATHS].sort())
    const tokens = shellTokens()
    expect(tokens.map((t) => t.path).sort()).toEqual([...EXPECTED_PATHS].sort())
    for (const token of tokens) expect(token.tier, token.path).toBe('app')
  })

  it('每条：中文标签以「手机外壳·」开头、标暂定，说明写出处（设计负责人 2026-10-14 要求改为 iPhone 16 Pro 外观、去掉灵动岛），不写 Figma 节点（没有对应节点）', () => {
    for (const [key, token] of Object.entries(source())) {
      const meta = token.$extensions?.['com.ddmc']
      expect(meta?.label, key).toMatch(/^手机外壳·[一-龥]/)
      expect(meta?.provisional, `${key} 标暂定`).toBe(true)
      expect(token.$description, `${key} 的说明写出处`).toContain(SOURCE_NOTE)
      expect(token.$description, `${key} 不写 Figma 节点`).not.toMatch(/\d+:\d+/)
      expect(token.$description, `${key} 不再写上一版的出处（刘海屏参考图）`).not.toContain('刘海屏真机外观')
    }
  })

  it('尺寸写 iPhone 16 Pro 的依据，并说明屏幕仍是参考机型 390×844、外壳按屏幕宽度比 390/402 缩放', () => {
    for (const [key, token] of Object.entries(source())) {
      if (token.$type !== 'dimension') continue
      expect(token.$description, `${key} 的说明写规格依据`).toContain('iPhone 16 Pro')
    }
    for (const key of ['bezel-width', 'edge-width', 'screen-radius']) {
      expect(source()[key]!.$description, `${key} 写缩放比`).toContain('390/402')
    }
  })

  // 没有官方数值的明确写「目测近似」「公开资料估算」，不写成官方规格；目测的不写换算出来的毫米数（假精度，上一轮评审 M4）
  it('没有官方数值的取值写明来历：侧键位置与长度是「目测近似」（不写毫米数），黑边、机身边缘、屏幕圆角是「公开资料估算」', () => {
    for (const key of EYEBALLED) {
      const description = source()[key]!.$description!
      expect(description, key).toContain('目测近似')
      expect(description, `${key} 不写毫米数`).not.toMatch(/\d\s*mm/)
    }
    for (const key of ESTIMATED) expect(source()[key]!.$description, key).toContain('公开资料估算')
    // 评审修复（主会话裁定）：黑边与边缘合计 14 按公开尺寸估算，怎么拆按产品图目测
    for (const key of ['bezel-width', 'edge-width']) expect(source()[key]!.$description, `${key} 的拆分是目测`).toContain('目测近似')
    for (const [key, token] of Object.entries(source())) expect(token.$description, `${key} 不说成官方规格`).not.toMatch(/官方规格[是为]/)
  })

  // 主会话裁定的取值：黑边 + 机身边缘 = 屏幕边缘到机身外沿约 14.8 pt × 0.970 ≈ 14；评审修复时拆分由 7/7 改为黑边 10、边缘 4（黑色钛金属边框正面看是一圈细边）；
  // 屏幕圆角约 62 pt × 0.970 ≈ 60；机身外圆角同心 74
  it('iPhone 16 Pro 外观的取值：黑边 10、机身边缘 4（合计 14）、屏幕圆角 60、机身外圆角 74；侧键凸出 3', () => {
    expect(px('device-shell.bezel-width')).toBe(10)
    expect(px('device-shell.edge-width')).toBe(4)
    expect(px('device-shell.screen-radius')).toBe(60)
    expect(px('device-shell.body-radius')).toBe(74)
    expect(px('device-shell.button-width')).toBe(3)
  })

  it('侧键的位置与长度（从机身上沿量，含边缘）：操作按钮 140/44、音量加 205/62、音量减 285/62、侧边按钮 220/96、相机控制 520/62', () => {
    expect([px('device-shell.action-button-top'), px('device-shell.action-button-height')]).toEqual([140, 44])
    expect([px('device-shell.volume-up-top'), px('device-shell.volume-down-top'), px('device-shell.volume-button-height')]).toEqual([205, 285, 62])
    expect([px('device-shell.power-button-top'), px('device-shell.power-button-height')]).toEqual([220, 96])
    expect([px('device-shell.camera-control-top'), px('device-shell.camera-control-height')]).toEqual([520, 62])
  })

  it('没有刘海：不再登记 device-shell.notch-*，也没有静音键（换成操作按钮）', () => {
    const paths = shellTokens().map((t) => t.path)
    expect(paths.filter((path) => path.includes('notch'))).toEqual([])
    expect(paths.filter((path) => path.includes('silent'))).toEqual([])
  })

  it('颜色引用原始色，不写死：机身是纯黑 color.neutral.1000，机身边缘与侧键是深灰（原始灰阶里的一档）；相机控制是另一档灰，与边缘分得开', () => {
    const tokens = source()
    expect(tokens['body-color']!.$value).toBe('{color.neutral.1000}')
    for (const key of ['edge-color', 'button-color', 'camera-control-color']) expect(tokens[key]!.$value, key).toMatch(/^\{color\.neutral\.\d+\}$/)
    const values = Object.fromEntries(shellTokens().map((t) => [t.path, String(t.value)]))
    expect(values['device-shell.body-color']).toBe('#000000')
    expect(values['device-shell.edge-color'], '边缘是灰，不是机身的纯黑').not.toBe('#000000')
    expect(values['device-shell.button-color'], '侧键是灰，不是机身的纯黑').not.toBe('#000000')
    expect(values['device-shell.camera-control-color'], '相机控制不是机身的纯黑').not.toBe('#000000')
    expect(values['device-shell.camera-control-color'], '相机控制与机身边缘颜色不同（它与边缘齐平，靠颜色看出来）').not.toBe(values['device-shell.edge-color'])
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

  // 评审 I1：导出查看器在视口窄于外壳时不画外壳。断点登记在 viewer 自己的 app 层变量里（媒体查询里不能用 var()，查看器运行时读它拼查询），
  // 取值钉住为外壳总宽（屏幕 + 两侧黑边、边缘、侧键）再加两侧各 space.16 的留白，外壳尺寸变了它要跟着改
  // 2026-10-14 外壳改为 iPhone 16 Pro 外观后外壳总宽 424（390 + 两侧各黑边 10 + 边缘 4 + 侧键 3），断点 = 424 + 2 × 16 = 456
  it('导出查看器显示外壳的最小视口宽度 viewer.breakpoint-device-shell = 外壳总宽（屏幕 + 两侧黑边、边缘、侧键）+ 两侧各 space.16', () => {
    const shellWidth = px('layout.screen.width') + 2 * (px('device-shell.bezel-width') + px('device-shell.edge-width') + px('device-shell.button-width'))
    expect(shellWidth).toBe(424)
    expect(px('viewer.breakpoint-device-shell')).toBe(shellWidth + 2 * px('space.16'))
    const token = manifest().tokens.find((t) => t.path === 'viewer.breakpoint-device-shell')!
    expect(token.tier).toBe('app')
    expect(token.label).toMatch(/^查看器·/)
  })

  it('侧键按从上到下的顺序排在机身里：左侧操作按钮、音量加、音量减互不重叠，右侧侧边按钮在相机控制上面，都落在机身直边以内（不碰圆角）', () => {
    const bodyHeight = px('layout.screen.height') + 2 * (px('device-shell.bezel-width') + px('device-shell.edge-width'))
    const radius = px('device-shell.body-radius')
    const span = (name: string, height = name) => [px(`device-shell.${name}-top`), px(`device-shell.${name}-top`) + px(`device-shell.${height}-height`)] as const
    const left = [span('action-button'), span('volume-up', 'volume-button'), span('volume-down', 'volume-button')]
    const right = [span('power-button'), span('camera-control')]
    for (const side of [left, right]) {
      for (let i = 1; i < side.length; i++) expect(side[i - 1]![1], `第 ${i} 个在第 ${i + 1} 个上面、不重叠`).toBeLessThan(side[i]![0])
      expect(side[0]![0], '最上面一个在圆角以下').toBeGreaterThan(radius)
      expect(side.at(-1)![1], '最下面一个在圆角以上').toBeLessThan(bodyHeight - radius)
    }
  })
})
