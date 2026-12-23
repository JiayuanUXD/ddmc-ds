// 导出页用：底部导航的超市吉祥物是位图，只有中间位配成超市的页面需要它。
// 其它页面把这张图换成空串，不打进单文件（首页体积余量很小）。
import type { Plugin } from 'vite'
import type { PagePlan } from './page-plugin.js'

const STORE_ASSET = /tab-bar[\\/]assets[\\/]store\.png$/

/**
 * 中间位是超市、或要到运行时才知道时返回 true。取值可以写成引用（$var、$mock），页面状态和动作还能改它，
 * 这时保守保留图片。
 */
export function usesStoreTab(config: PagePlan['config']): boolean {
  const surfaces = [config, ...Object.values(config.overlays ?? {})]
  // 整个骨架参数就是一个引用，里面有什么这里看不到
  if (surfaces.some(({ template }) => Object.keys(template.props ?? {}).some((key) => key.startsWith('$')))) return true
  return /"(middleTab|iconAsset)":("store"|\{)/.test(JSON.stringify(config))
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
