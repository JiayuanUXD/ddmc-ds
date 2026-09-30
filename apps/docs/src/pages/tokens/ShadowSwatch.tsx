// 阴影演示块（方案 §4：设计变量页的演示块展示变量本身的取值，不跟着深浅色变）。阴影是向外投的，
// 要落在浅色底上才看得出来：深色外壳里，如果演示块直接放在页面底色上，8%~14% 的黑色阴影落在近黑的
// 底上完全看不见。所以演示块和它外面托着的一圈底都用始终浅色的 `docs-bg-stage`（docs.color.stage，浅色画布：浅色、深色下
// 都是白色）。不要换成 docs.color.preview-stage（预览舞台色）：它在深色外壳里是深色，阴影又会看不见。
export function ShadowSwatch({ cssVar }: { cssVar: string }) {
  return (
    <div className="flex items-center justify-center rounded-12 p-16 docs-bg-stage">
      <div className="h-44 w-44 rounded-12 docs-bg-stage" style={{ boxShadow: `var(${cssVar})` }} />
    </div>
  )
}
