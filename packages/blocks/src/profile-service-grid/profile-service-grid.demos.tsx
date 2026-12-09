import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { profileServiceGridBlock } from './index.js'

// 接手 T9：服务图标用占位图（真实页面用 $asset content/assets/profile/service/ 下的 Figma 导出素材）。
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
    label: '两行 10 项（「我的」页）',
    render: () =>
      profileServiceGridBlock.render(
        { items: NAMES.map(([id, label]) => ({ id, label, image: placeholderImage(label.slice(0, 2), 24, 24) })) },
        demoBlockContext('profile-service-grid-demo'),
      ),
  },
  {
    // 空态：没有服务入口（`items` 允许为空数组）
    name: 'empty',
    label: '空服务宫格（空态）',
    render: () => profileServiceGridBlock.render({ items: [] }, demoBlockContext('profile-service-grid-demo-empty')),
  },
  {
    // 边界：只有一个入口（真实数据 `profile.serviceGrid.items` 的第一项）
    name: 'single-item',
    label: '单个入口',
    render: () =>
      profileServiceGridBlock.render(
        { items: [{ id: 'favorites', label: '商品收藏', image: placeholderImage('商品', 24, 24) }] },
        demoBlockContext('profile-service-grid-demo-single-item'),
      ),
  },
  {
    // 多状态：三个入口（真实数据的前三项）
    name: 'few-items',
    label: '三个入口',
    render: () =>
      profileServiceGridBlock.render(
        {
          items: [
            { id: 'favorites', label: '商品收藏', image: placeholderImage('商品', 24, 24) },
            { id: 'recipes', label: '菜谱', image: placeholderImage('菜谱', 24, 24) },
            { id: 'address', label: '收货地址', image: placeholderImage('收货', 24, 24) },
          ],
        },
        demoBlockContext('profile-service-grid-demo-few-items'),
      ),
  },
]
