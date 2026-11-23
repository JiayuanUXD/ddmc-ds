import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { TitleTag } from '../src/title-tag/TitleTag.js'
describe('新品标签仅浅色', () => {
  it.each(['small','large'] as const)('%s 在夜间固定浅色，新品之外不扩散主题策略', size => {
    const html=renderToStaticMarkup(<div data-theme="dark"><TitleTag type="new" size={size}/><TitleTag type="frenzy" size={size}/></div>)
    expect(html).toMatch(/<span[^>]*data-theme="light"[^>]*data-ddmc-theme-support="light-only"/)
    expect(html.match(/data-theme="light"/g)).toHaveLength(1)
  })
})
