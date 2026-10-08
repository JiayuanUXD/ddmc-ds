import { vars } from '@ddmc-ds/tokens'
import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { homeHeaderBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认首页头部',
    // 接手 T8：HomeHeader 自身透明、状态栏是白色图标（真实首页里透出 PrimaryTemplate heroImage 的头图与遮罩）。
    // 示例单独渲染时外包一层深色占位背景，否则白色状态栏与定位文字看不见；这层只在示例里，不属于楼层。
    render: () => (
      <div style={{ background: vars.color.text.primary }}>
        {homeHeaderBlock.render(
          {
            address: '张建创业工坊',
            site: '唐镇站',
            hotword: '有机鸡蛋',
            showAi: true,
          },
          demoBlockContext('home-header-demo'),
        )}
      </div>
    ),
  },
]
