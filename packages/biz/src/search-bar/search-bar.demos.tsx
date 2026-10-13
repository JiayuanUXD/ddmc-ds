import { vars } from '@ddmc-ds/tokens'
import type { Demo } from '@ddmc-ds/ui'
import { withImageDim } from '@ddmc-ds/ui'
import { SearchBar } from './SearchBar.js'

/**
 * 示例衬底：代表首页头部的浅绿背景（背景图），搜索栏放在它上面。顶端的浅绿 #E8F5E9 设计变量里没有（只在示例里用，示例颜色守卫
 * tools/structure/test/demo-colors.test.ts 登记了这一处例外），底端取页面底；整层按对照表规则「背景图叠加60%的黑色」用 withImageDim 压暗——
 * 浅色这一层全透明、像素不变，夜间不再是一圈浅色（D4 评审 I2）。
 */
const HEADER_BACKDROP = withImageDim(`linear-gradient(180deg, #E8F5E9 0%, ${vars.color.bg.page} 100%)`)

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认态（含 AI 入口）',
    render: () => (
      <div style={{ width: vars.layout.screen.width, padding: '8px 0', background: HEADER_BACKDROP }}>
        <SearchBar hotword="有机鸡蛋" onSearch={() => {}} onScanPress={() => {}} onAiPress={() => {}} />
      </div>
    ),
  },
  {
    name: 'without-ai',
    label: '无 AI 入口',
    render: () => (
      <div style={{ width: vars.layout.screen.width, padding: '8px 0', background: HEADER_BACKDROP }}>
        <SearchBar hotword="日日鲜草莓" showAi={false} onSearch={() => {}} onScanPress={() => {}} />
      </div>
    ),
  },
]
