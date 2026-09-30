import { vars } from '@ddmc-ds/tokens'
import type { Demo } from '@ddmc-ds/ui'
import { MindBelt } from './MindBelt.js'

// 示例容器宽 = 页面里的卡片宽 = 参考机型屏宽 − 左右页边距（layout.screen.width − 2 × space.page.gutter，设计负责人 2026-09-30
// 决定 D-7 起为 390 − 2×9 = 372）。原来写死 357，是旧机型 375 − 2×9（ddds src/dev/component-docs/业务组件.tsx:24-25），接手 T2 修复轮 1（评审 M-7）改为由设计变量推导。
export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（有机汇专区）',
    render: () => (
      <div style={{ width: `calc(${vars.layout.screen.width} - 2 * ${vars.space.page.gutter})` }}>
        <MindBelt label="有机汇" onPress={() => {}} />
      </div>
    ),
  },
]
