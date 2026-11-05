import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Badge } from '../src/badge/Badge.js'
import { badgeContract } from '../src/badge/badge.contract.js'

describe('Badge', () => {
  describe('count 类型', () => {
    it('显示数值，且不额外附加 aria-label（文字内容本身就是无障碍名称）', () => {
      const html = renderToStaticMarkup(<Badge type="count" count={5} />)
      expect(html).toContain('>5<')
      expect(html).not.toContain('aria-label')
      expect(html).toContain(`data-ddmc-component="${badgeContract.name}"`)
      expect(html).toContain(`data-ddmc-version="${badgeContract.version}"`)
    })

    it('超过 99（默认 max）显示 "99+"，且 aria-label 是"超过 99"这类中文朗读，不是字面的 "99+"', () => {
      const html = renderToStaticMarkup(<Badge type="count" count={150} />)
      expect(html).toContain('>99+<')
      expect(html).toContain('aria-label="超过 99"')
    })

    it('超过自定义 max 时按传入的 max 生成 "<max>+" 与对应的 aria-label', () => {
      const html = renderToStaticMarkup(<Badge type="count" count={40} max={30} />)
      expect(html).toContain('>30+<')
      expect(html).toContain('aria-label="超过 30"')
    })

    it('count 为 0 且未传 showZero 时不渲染（隐藏角标）', () => {
      const html = renderToStaticMarkup(<Badge type="count" count={0} />)
      expect(html).toBe('')
    })

    it('count 为 0 且 showZero 为 true 时仍显示 "0"', () => {
      const html = renderToStaticMarkup(<Badge type="count" count={0} showZero />)
      expect(html).toContain('>0<')
    })

    it('未传 count 时不渲染', () => {
      const html = renderToStaticMarkup(<Badge type="count" />)
      expect(html).toBe('')
    })
  })

  describe('dot 类型（accessible name）', () => {
    it('默认是装饰性的：aria-hidden="true"，没有 aria-label', () => {
      const html = renderToStaticMarkup(<Badge type="dot" />)
      expect(html).toContain('aria-hidden="true"')
      expect(html).not.toContain('aria-label')
    })

    it('传入 aria-label 时，改为朗读该文案，不再是 aria-hidden', () => {
      const html = renderToStaticMarkup(<Badge type="dot" aria-label="有新消息" />)
      expect(html).toContain('aria-label="有新消息"')
      expect(html).not.toContain('aria-hidden')
    })
  })

  describe('text 类型', () => {
    it('显示传入的文字，文字内容本身就是无障碍名称', () => {
      const html = renderToStaticMarkup(<Badge type="text" text="上新啦" />)
      expect(html).toContain('上新啦')
    })

    it('Track C：未传 text 时不渲染（不再有掩盖缺失数据的默认文案"标签"，与 count 类型未传 count 时的行为对称）', () => {
      const html = renderToStaticMarkup(<Badge type="text" />)
      expect(html).toBe('')
    })
  })

  describe('尺寸与描边', () => {
    it('bordered 为 true 时附加白色描边样式', () => {
      const html = renderToStaticMarkup(<Badge type="count" count={5} bordered />)
      expect(html).toContain('box-shadow:inset 0 0 0 var(--size-0-5) var(--color-text-inverse)')
      expect(html).not.toContain('border-width')
    })

    it('默认显示内描边，可显式关闭', () => {
      const html = renderToStaticMarkup(<Badge type="count" count={5} />)
      expect(html).toContain('box-shadow:inset')
      expect(renderToStaticMarkup(<Badge type="count" count={5} bordered={false} />)).not.toContain('box-shadow')
    })
  })

  describe('组件观测标记', () => {
    it('count/dot/text 三种类型都携带契约观测标记', () => {
      for (const html of [
        renderToStaticMarkup(<Badge type="count" count={1} />),
        renderToStaticMarkup(<Badge type="dot" />),
        renderToStaticMarkup(<Badge type="text" text="上新啦" />),
      ]) {
        expect(html).toContain(`data-ddmc-component="${badgeContract.name}"`)
      }
    })
  })
})
