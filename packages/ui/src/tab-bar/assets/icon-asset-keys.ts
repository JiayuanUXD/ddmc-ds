// Track C（fix-wave.md、final-review.md minor）：`tab-bar.contract.ts` 里手写的 zod enum 字面量
// 数组与 `layers.ts` 里 `TabBarIconAssetKey` 联合类型两处各自维护同一组"6 个标准 tab"的键名，容易
// 改一处忘另一处。单一来源到这个文件，两边都从这里取。
//
// 单独拆成一个不含任何 `.svg` 导入的文件：`tab-bar.contract.ts` 会被 node-safe 的
// `@ddmc-ds/ui/contracts` 入口加载（`pnpm manifest`/`check:pages` 等纯 tsx/node 脚本用），而
// `layers.ts` 导入了 6 组分层 `.svg` 资产——纯 node/tsx 环境没有 Vite 的资产转换管线，直接
// `import x from './xxx.svg'` 会报 `ERR_UNKNOWN_FILE_EXTENSION`（实测验证过）。这个文件只有字符串
// 字面量，两边都能安全导入。
export const ICON_ASSET_KEYS = ['home', 'category', 'eat', 'rank', 'cart', 'mine', 'store'] as const

/** `iconAsset` 支持的 7 个标准 tab，对应「底部导航」搬运来的那一套分层资产（榜单与超市页的吉祥物「叮咚便利」也在内——榜单
 * 虽然是"整张拼死的图"而不是分层，但同样有独立的 default/selected 两张资产）。 */
export type TabBarIconAssetKey = (typeof ICON_ASSET_KEYS)[number]
