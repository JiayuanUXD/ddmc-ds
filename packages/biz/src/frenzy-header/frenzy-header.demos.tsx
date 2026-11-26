import { useState } from 'react'
import type { Demo } from '@ddmc-ds/ui/contracts'
import { FrenzyHeader, type FrenzyHeaderProps } from './FrenzyHeader.js'
function InteractiveHeader(callbacks: FrenzyHeaderProps) { const [action, setAction] = useState('尚未选择'); return <div><FrenzyHeader badge={{ count: 7 }} onBackPress={() => { setAction('返回'); callbacks.onBackPress?.() }} onCartPress={() => { setAction('购物车'); callbacks.onCartPress?.() }} onSharePress={() => { setAction('分享'); callbacks.onSharePress?.() }} onMorePress={() => { setAction('更多'); callbacks.onMorePress?.() }} /><output aria-live="polite">当前入口：{action}</output></div> }
export const demos: Demo[] = [
 { name: 'default', label: '频道标题栏', render: () => <FrenzyHeader /> },
 { name: 'interactive', label: '导航回调与购物车数量', render: () => <InteractiveHeader onBackPress={() => {}} onCartPress={() => {}} onSharePress={() => {}} onMorePress={() => {}} /> }
]
