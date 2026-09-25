// Icon.tsx 的原始 SVG 内容来源，单独拆成这一个文件（fix round 1 #2）：apps/export 的导出期图标
// 子集插件（apps/export/scripts/icon-subset.ts）按文件路径整体替换这个文件的内容，把全量 glob
// 换成只含本页用到的图标名的窄 glob——按路径匹配而不是正则改写 Icon.tsx 的源码，不会因为
// Icon.tsx 未来的实现变化（比如换一种写法）而失效。库自身的构建/开发服务器/测试都是这里写的
// 全量版本，不受导出期插件影响。
export const RAW_SVGS = import.meta.glob('./svg/**/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
