import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { planPage } from '../scripts/page-plugin.js'
import { usesStoreTab } from '../scripts/tab-asset-subset.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

describe('底部导航超市吉祥物只打进用到它的页面', () => {
  it('超市页保留，首页不打包', () => {
    expect(usesStoreTab(planPage(REPO_ROOT, 'supermarket').config)).toBe(true)
    expect(usesStoreTab(planPage(REPO_ROOT, 'home').config)).toBe(false)
  })

  it('取值写成引用时保留：是哪个页签要到运行时才知道', () => {
    const home = planPage(REPO_ROOT, 'home').config
    const withProps = (props: NonNullable<typeof home.template.props>) => usesStoreTab({ ...home, template: { ...home.template, props } })
    expect(withProps({ middleTab: { $var: 'middle' } })).toBe(true)
    expect(withProps({ middleTab: { $mock: 'home.middleTab' } })).toBe(true)
    expect(withProps({ $mock: 'home.template' })).toBe(true)
    expect(withProps({ middleTab: 'eat' })).toBe(false)
  })
})
