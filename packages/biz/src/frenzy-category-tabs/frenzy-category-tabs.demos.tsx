import { useState } from 'react'
import { vars } from '@ddmc-ds/tokens'
import type { Demo } from '@ddmc-ds/ui/contracts'
import { DeviceProvider } from '@ddmc-ds/ui'
import { FrenzyCategoryTabs } from './FrenzyCategoryTabs.js'
import { FrenzyHeader } from '../frenzy-header/FrenzyHeader.js'
import { FrenzyFlipEntry } from '../frenzy-flip-entry/FrenzyFlipEntry.js'
const items = ['推荐', '水果鲜花', '蔬菜豆制品', '肉禽蛋', '水产海鲜', '乳品烘焙', '冻品面点', '酒水饮料', '快手菜', '休闲零食', '粮油调味'].map((label, index) => ({ key: String(index), label }))
function Example({ expanded = false, onChange }: { expanded?: boolean; onChange: () => void }) {
 const [value, setValue] = useState('0')
 return <DeviceProvider><div style={{ minHeight: vars.layout.screen.height, background: vars.color.bg.page }}><FrenzyHeader /><div style={{ padding: vars.space['9'], background: vars.color.price.default }}><FrenzyFlipEntry /></div><FrenzyCategoryTabs items={items} value={value} onChange={p => { setValue(p.key); onChange() }} defaultExpanded={expanded} /><output style={{ display: 'block', padding: vars.space['12'], color: vars.color.text.secondary, font: vars.text.standard['12'] }}>当前分类：{items.find(i => i.key === value)?.label}</output></div></DeviceProvider>
}
export const demos: Demo[] = [
 { name: 'default', label: '折叠分类，可点击展开', render: () => <Example onChange={() => {}} /> },
 { name: 'expanded', label: '展开全部分类', render: () => <Example expanded onChange={() => {}} /> },
]
