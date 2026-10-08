import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { profileServiceGridBlock } from './index.js'

// 接手 T9：服务图标用占位图（真实页面用 $asset content/assets/profile/service/ 下 ddds 的 Figma 导出素材）。
const NAMES: [string, string][] = [
  ['favorites', '商品收藏'],
  ['recipes', '菜谱'],
  ['address', '收货地址'],
  ['service', '客服与帮助'],
  ['invoice', '开具发票'],
  ['feedback', '意见反馈'],
  ['enterprise', '企业采购'],
  ['wechat', '微信公众号'],
  ['recruit', '人才招募'],
  ['scan', '扫一扫'],
]

export const demos: Demo[] = [
  {
    name: 'default',
    label: '两行 10 项（ddds 我的.tsx）',
    render: () =>
      profileServiceGridBlock.render(
        { items: NAMES.map(([id, label]) => ({ id, label, image: placeholderImage(label.slice(0, 2), 24, 24) })) },
        demoBlockContext('profile-service-grid-demo'),
      ),
  },
]
