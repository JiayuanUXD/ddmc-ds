// 组件标记元信息（Track F，final-review.md I3）：componentMarkers 只需要 name/version 这两个
// 字面量，不需要整份契约（zod props/variants/states/callbacks 的中文名与说明、jsonSchema）——
// 同目录下的组件实现文件从这里导入，不再 import 同目录的 <kebab>.contract.ts，运行时
// bundle 因此不再因为渲染这个组件而连带打包整份契约。<kebab>.contract.ts 反过来从这里
// import，用 ...xxxMeta 展开，保证两处的 name/version 永远同步，不会分岔。
export const productImageTagMeta = { name: 'ProductImageTag', version: '1.0.0' } as const
