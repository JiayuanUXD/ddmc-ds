import { useState } from 'react'
import { vars } from '@ddmc-ds/tokens'
import type { Demo } from '@ddmc-ds/ui/contracts'
import { FrenzyProductCard } from './FrenzyProductCard.js'
import berries from './assets/berries.jpg'
import sandwich from './assets/sandwich.png'

function InteractiveCard({ onPress, onBuyPress }: { onPress: () => void; onBuyPress: () => void }) {
  const [count, setCount] = useState(0)
  const [viewCount, setViewCount] = useState(0)
  return <div style={{ display: 'flex', flexDirection: 'column', gap: vars.space['12'] }}>
    <FrenzyProductCard layout="list" image={sandwich} title="【日日鲜】黄天鹅溏心蛋鸡肉亲子丼三明治135g" price="11.8" originalPrice="13.8" unit="/盒" tags={['近21天低价', '买1赠1']} onPress={() => { setViewCount((n) => n + 1); onPress() }} onBuyPress={() => { setCount((n) => n + 1); onBuyPress() }} />
    <output aria-live="polite" style={{ font: vars.text.standard['12'], color: vars.color.text.secondary }}>示例查看：{viewCount} 次；抢购：{count} 次（未接真实下单）</output>
  </div>
}
export const demos: Demo[] = [
  { name: 'compact', label: '秒杀小卡', render: () => <FrenzyProductCard image={berries} title="叮咚定制混合莓 混合莓" price="15.8" originalPrice="18.8" benefit="近14天低价" channelLabel="频道专享价" /> },
  { name: 'list', label: '疯抢列表卡', render: () => <FrenzyProductCard layout="list" image={sandwich} title="【日日鲜】黄天鹅溏心蛋鸡肉亲子丼三明治135g" price="11.8" originalPrice="13.8" unit="/盒" tags={['近21天低价', '买1赠1']} /> },
  { name: 'default', label: '默认可售态', render: () => <FrenzyProductCard image={berries} title="叮咚定制混合莓" price="15.8" /> },
  { name: 'long-content', label: '长标题与多位价格', render: () => <FrenzyProductCard image={berries} title="叮咚定制混合莓 超长商品名称两行后截断示例" price="190.88" originalPrice="299.00" /> },
  { name: 'interactive', label: '抢购回调示例', render: () => <InteractiveCard onPress={() => {}} onBuyPress={() => {}} /> },
]
