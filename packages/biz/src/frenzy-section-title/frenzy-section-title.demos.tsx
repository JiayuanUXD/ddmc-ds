import { useState } from 'react'
import { vars } from '@ddmc-ds/tokens'
import type { Demo } from '@ddmc-ds/ui/contracts'
import { FrenzySectionTitle } from './FrenzySectionTitle.js'
function Example({ onMorePress }: { onMorePress: () => void }) {
 const [count, setCount] = useState(0)
 return <div><FrenzySectionTitle badge="省心价 闭眼买" onMorePress={() => { setCount(n => n + 1); onMorePress() }} /><output style={{ font: vars.text.standard['12'], color: vars.color.text.secondary }}>查看全部：{count} 次（示例）</output></div>
}
export const demos: Demo[] = [{ name: 'default', label: '省心价标题', render: () => <Example onMorePress={() => {}} /> }]
