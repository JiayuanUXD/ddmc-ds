// registerIconSvgs：内部/仅文档站使用的图标注册扩展点（阶段 3 任务 4 需求 5，文档站图标包）。
// 见 src/icon/Icon.tsx 里该函数自己的注释与 src/icon/rules.md「内部扩展点」一节：唯一的调用方是
// 文档站外壳里 Icon 组件页的「全部图标」图库（apps/docs/src/pages/components/IconGallery.tsx）在渲染*之前*
// 异步注册全量图标（组件预览 iframe 不注册），Icon 组件自己的渲染路径保持同步不变。
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import * as publicBarrel from '../src/index.js'
import { Icon } from '../src/icon/Icon.js'
import { registerIconSvgs } from '../src/icon/registry.js'

describe('registerIconSvgs', () => {
  it('注册一个新的图标条目后，Icon 用同样的 name/size 能渲染出来（不再是缺失占位）', () => {
    registerIconSvgs({ './svg/__test_registered__/24.svg': '<svg viewBox="0 0 24 24"><path fill="#123456" /></svg>' })
    const html = renderToStaticMarkup(<Icon name={'__test_registered__' as never} size={24} />)
    expect(html).toContain('<svg')
    expect(html).not.toContain('data-ddmc-icon-missing')
  })

  it('注册的 SVG 内容同样经过 toCurrentColor 处理——十六进制颜色替换成 currentColor，与 raw-svgs.ts 里默认注册的图标行为一致', () => {
    registerIconSvgs({ './svg/__test_registered_color__/16.svg': '<svg><path fill="#ABCDEF" stroke="#123456" /></svg>' })
    const html = renderToStaticMarkup(<Icon name={'__test_registered_color__' as never} size={16} />)
    expect(html).toContain('fill="currentColor"')
    expect(html).toContain('stroke="currentColor"')
    expect(html).not.toMatch(/(?:stroke|fill)="#[0-9A-Fa-f]{3,8}"/)
  })

  it('同一个 name/size 重复注册时后一次覆盖前一次（与 Map.set 的既定语义一致，不是"追加/忽略"）', () => {
    registerIconSvgs({ './svg/__test_overwrite__/12.svg': '<svg data-v="1" />' })
    registerIconSvgs({ './svg/__test_overwrite__/12.svg': '<svg data-v="2" />' })
    const html = renderToStaticMarkup(<Icon name={'__test_overwrite__' as never} size={12} />)
    expect(html).toContain('data-v="2"')
  })

  it('路径形状不匹配 "./svg/<name>/<size>.svg"（如尺寸不是 12/16/24/32）时跳过，不抛异常，也不注册', () => {
    expect(() => registerIconSvgs({ 'not-a-valid-path.svg': '<svg></svg>', './svg/__test_bad_size__/99.svg': '<svg></svg>' })).not.toThrow()
    const html = renderToStaticMarkup(<Icon name={'__test_bad_size__' as never} size={99 as never} />)
    expect(html).toContain('data-ddmc-icon-missing')
  })

  it('不出现在 @ddmc-ds/ui 的公开入口（src/index.ts）——只能通过深路径 "@ddmc-ds/ui/icon-registry" 导入，页面/业务代码用不到它', () => {
    expect('registerIconSvgs' in publicBarrel).toBe(false)
  })
})
