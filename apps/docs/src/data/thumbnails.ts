// 组件总览缩略图地址（方案 §5.1）：thumbnailPaths 给出每个契约第一张示例基准图的仓库相对路径，这里用
// 同一批 PNG 的 ?url glob 换成构建后的地址。glob 会让全部基准图作为静态资源进入 dist（约 4.6 MB，
// 不进首屏，只有被引用的那些会被浏览器下载）——比逐个生成绝对路径 import 简单可靠（代为决定，见验收记录）。
import { thumbnailPaths } from 'virtual:ddmc-thumbnails'

const urls = import.meta.glob('../../../../packages/*/test/browser/__screenshots__/**/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

export function thumbnailUrl(contractName: string): string | undefined {
  const rel = thumbnailPaths[contractName]
  return rel ? urls[`../../../../${rel}`] : undefined
}
