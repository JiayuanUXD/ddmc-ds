/**
 * 将 SDK 打包产物中影响全局 body 的排版规则约束到画布根容器，
 * 避免污染 Next.js 宿主工作台，同时完整保留 :root 与 [data-theme] 变量声明。
 */
export function scopeSdkCss(css: string, scopeClass = '.ddmc-canvas-root'): string {
  return css
    .replace(/:root\s+body(?=[\s,{:])/g, () => scopeClass)
    .replace(/(^|[}{\n;])\s*body(?=[\s,{:])/g, (_, prefix: string) => `${prefix}${scopeClass}`)
    .replace(/,\s*body(?=[\s,{:])/g, () => `,${scopeClass}`)
}
