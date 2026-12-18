import { useState } from 'react'
import type { Demo } from '@ddmc-ds/ui/contracts'
import { FrenzySectionTitle } from './FrenzySectionTitle.js'
function Example({ onMorePress }: { onMorePress: () => void }) {
 const [opened, setOpened] = useState(false)
 return <div><FrenzySectionTitle badge="省心价 闭眼买" onMorePress={() => { setOpened(true); onMorePress() }} />{opened && <div role="region" aria-label="省心价商品列表">省心价商品列表示例<button onClick={() => setOpened(false)}>返回</button></div>}</div>
}
export const demos: Demo[] = [{ name: 'default', label: '省心价标题', render: () => <Example onMorePress={() => {}} /> }]
