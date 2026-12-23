// 真实页面渲染助手（接手 T4，计划 Task 4 Interfaces）：真实页面的浏览器测试一律放 packages/page/test/browser/ 并用它
// （packages/blocks 不能依赖 @ddmc-ds/page，依赖方向只能是 blocks ← page）。
//
// renderRealPage(pageId, state?, { theme }?)：读 content/pages/<id>/page.json（过 pageConfigSchema），mock 与资产用 import.meta.glob
// 组出 ContentSource（与文档站预览 apps/docs/src/data/content-source.ts 同样的组法），注册表用 @ddmc-ds/blocks 的全部楼层与骨架，
// 视口设成参考机型后渲染 PageView。theme（组件暗黑模式 D5）原样交给 PageView，写到页面根节点的 data-theme；不传就不写（跟随系统，测试浏览器是浅色）。
// 渲染时 PageView 报出任何问题（未知楼层、props 不合法、引用缺失……）都直接抛错——
// 真实页面必须干干净净地渲染出来，测试才有意义（`pnpm check:pages` 在 node 端守同一件事）。
import { blocks, templates } from '@ddmc-ds/blocks'
import { values } from '@ddmc-ds/tokens'
import { page } from 'vitest/browser'
import { render, type RenderResult } from 'vitest-browser-react'
import { PageView } from '../../src/PageView.js'
import type { ContentSource } from '../../src/refs.js'
import type { Registry } from '../../src/registry.js'
import { pageConfigSchema, type PageConfig } from '../../src/schema.js'
import type { Issue } from '../../src/validate.js'

// 参考机型（layout.screen；设计负责人 2026-09-30 决定 D-7 起为 390×844）：视口一律从设计变量取，不写死数字（守卫：tools/structure/test/device-viewport.test.ts）
const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }

const pageModules = import.meta.glob('../../../../content/pages/*/page.json', { eager: true, import: 'default' }) as Record<string, unknown>
const mockModules = import.meta.glob('../../../../content/mocks/*.json', { eager: true, import: 'default' }) as Record<string, unknown>
const assetModules = import.meta.glob('../../../../content/assets/**/*', { eager: true, query: '?url', import: 'default' }) as Record<string, string>

/** glob 键里 marker 之后的部分（"…/content/assets/product/x.jpg" → "product/x.jpg"），与文档站 content-source.ts 的 keyAfter 同规则 */
function keyAfter(path: string, marker: string): string {
  const idx = path.indexOf(marker)
  return idx === -1 ? path : path.slice(idx + marker.length)
}

const pages = new Map<string, unknown>()
for (const [path, value] of Object.entries(pageModules)) pages.set(keyAfter(path, 'content/pages/').replace(/\/page\.json$/, ''), value)

const mocks: Record<string, unknown> = {}
for (const [path, value] of Object.entries(mockModules)) mocks[keyAfter(path, 'content/mocks/').replace(/\.json$/, '')] = value

const assetUrls = new Map<string, string>()
for (const [path, url] of Object.entries(assetModules)) assetUrls.set(keyAfter(path, 'content/assets/'), url)

/** 真实页面用的内容源：content/mocks 按文件名分组，assetUrl 查 content/assets 的 Vite URL 表 */
export const realContent: ContentSource = { mocks, assetUrl: (path) => assetUrls.get(path) }

/** 真实页面用的注册表：@ddmc-ds/blocks 的全部楼层与骨架（与文档站预览、单文件导出相同） */
export const realRegistry: Registry = { blocks, templates }

/** content/pages 下全部页面 id */
export function realPageIds(): string[] {
  return [...pages.keys()].sort()
}

/** content/pages/<id>/page.json 原文（未过 schema），给需要在测试里派生配置的用例用 */
export function realPageRaw(pageId: string): unknown {
  const raw = pages.get(pageId)
  if (raw === undefined) throw new Error(`content/pages/${pageId}/page.json 不存在（现有：${realPageIds().join('、')}）`)
  return raw
}

/** 渲染选项（组件暗黑模式 D5） */
export interface RenderPageOptions {
  /** 页面主题，原样交给 PageView 的 theme（写到页面根节点的 data-theme）；不传就跟随系统 */
  theme?: 'light' | 'dark'
  /** 页面跳转回调，原样交给 PageView 的 onNavigate */
  onNavigate?: (to: string, options?: { back: true }) => void
}

export async function renderRealPage(pageId: string, state?: string, options: RenderPageOptions = {}): Promise<RenderResult> {
  return renderPageConfig(pageConfigSchema.parse(realPageRaw(pageId)), pageId, state, options)
}

/** 用真实注册表与内容源渲染一份页面配置（接手 T14 修复轮：给只在测试里派生的配置用，例如给页面变量挂一个显示位置）；
 * 视口与「渲染时报问题即抛错」的规则与 renderRealPage 相同 */
export async function renderPageConfig(config: PageConfig, label: string, state?: string, options: RenderPageOptions = {}): Promise<RenderResult> {
  await page.viewport(DEVICE.width, DEVICE.height)
  const issues: Issue[] = []
  const screen = await render(
    <PageView config={config} registry={realRegistry} content={realContent} state={state} theme={options.theme} onNavigate={options.onNavigate} onIssue={(issue) => issues.push(issue)} />,
  )
  if (issues.length > 0) {
    throw new Error(`页面 ${label}${state ? `（状态 ${state}）` : ''} 渲染时报出 ${issues.length} 个问题：${issues.map((i) => `${i.code} ${i.path} ${i.message}`).join('；')}`)
  }
  return screen
}
