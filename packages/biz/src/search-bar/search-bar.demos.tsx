import { vars } from '@ddmc-ds/tokens'
import type { Demo } from '@ddmc-ds/ui'
import { SearchBar } from './SearchBar.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认态（含 AI 入口）',
    render: () => (
      <div style={{ width: vars.layout.screen.width, padding: '8px 0', background: 'linear-gradient(180deg, #E8F5E9 0%, #F5F5F5 100%)' }}>
        <SearchBar hotword="有机鸡蛋" onSearch={() => {}} onScanPress={() => {}} onAiPress={() => {}} />
      </div>
    ),
  },
  {
    name: 'without-ai',
    label: '无 AI 入口',
    render: () => (
      <div style={{ width: vars.layout.screen.width, padding: '8px 0', background: 'linear-gradient(180deg, #E8F5E9 0%, #F5F5F5 100%)' }}>
        <SearchBar hotword="日日鲜草莓" showAi={false} onSearch={() => {}} onScanPress={() => {}} />
      </div>
    ),
  },
]
