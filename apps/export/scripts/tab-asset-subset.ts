// 导出页用：底部导航的超市吉祥物是位图，只有中间位配成超市的页面需要它。
// 其它页面把这张图换成空串，不打进单文件（首页体积余量很小）。
import type { Plugin } from 'vite'
import type { PagePlan } from './page-plugin.js'

const STORE_ASSET = /tab-bar[\\/]assets[\\/]store\.png$/

export function usesStoreTab(config: PagePlan['config']): boolean {
  return /"(middleTab|iconAsset)":"store"/.test(JSON.stringify(config))
}

export function tabAssetSubsetPlugin(config: PagePlan['config']): Plugin {
  const keep = usesStoreTab(config)
  return {
    name: 'ddmc-tab-asset-subset',
    enforce: 'pre',
    load(id) {
      return !keep && STORE_ASSET.test(id) ? 'export default ""' : null
    },
  }
}
