import { describe, it, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { HomeHeaderActions } from '../src/home-header/HomeHeaderActions.js'

describe('首页福利及消息组合', () => {
  it('保留三层福利素材及免费菜文案，未绑定消息时不渲染按钮', () => {
    const html = renderToStaticMarkup(<HomeHeaderActions />)
    expect(html.match(/<img /g)).toHaveLength(3)
    expect(html).toContain('免费菜')
    expect(html).not.toContain('<button')
  })
  it('绑定消息时渲染可操作的消息入口', () => {
    const html = renderToStaticMarkup(<HomeHeaderActions onMessagePress={() => {}} />)
    expect(html).toContain('<button')
    expect(html).toContain('aria-label="消息"')
  })
})
