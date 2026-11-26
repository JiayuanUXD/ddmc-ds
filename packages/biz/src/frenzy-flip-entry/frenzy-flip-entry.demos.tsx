import { useState } from 'react'
import type { Demo } from '@ddmc-ds/ui/contracts'
import { FrenzyFlipEntry } from './FrenzyFlipEntry.js'
function InteractiveEntry({ onActivityPress }: { onActivityPress: () => void }) { const [opened, setOpened] = useState(false); return <div><FrenzyFlipEntry onActivityPress={() => { setOpened(true); onActivityPress() }} />{opened && <div role="region" aria-label="翻牌活动"><p>翻牌活动示例</p><button onClick={() => setOpened(false)}>返回入口</button></div>}</div> }
export const demos: Demo[] = [
 { name: 'default', label: '次数用完', render: () => <FrenzyFlipEntry /> },
 { name: 'browsing', label: '浏览任务进度', render: () => <FrenzyFlipEntry remainingSeconds={15} taskProgress={86 / 154} /> },
 { name: 'interactive', label: '活动入口回调', render: () => <InteractiveEntry onActivityPress={() => {}} /> }
]
