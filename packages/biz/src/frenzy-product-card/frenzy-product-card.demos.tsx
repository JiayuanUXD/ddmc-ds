import { useState } from 'react'
import { vars } from '@ddmc-ds/tokens'
import type { Demo } from '@ddmc-ds/ui/contracts'
import { FrenzyProductCard } from './FrenzyProductCard.js'
import berries from './assets/berries.jpg'
import sandwich from './assets/sandwich.png'
import vegetable from './assets/vegetable.png'
import grapes from './assets/grapes.png'
import plums from './assets/plums.png'
import toast from './assets/toast.png'

function InteractiveCard({ onPress, onBuyPress }: { onPress: () => void; onBuyPress: () => void }) {
  const [count, setCount] = useState(0)
  const [viewCount, setViewCount] = useState(0)
  return <div style={{ display: 'flex', flexDirection: 'column', gap: vars.space['12'] }}>
    <FrenzyProductCard layout="list" image={sandwich} title="【日日鲜】黄天鹅溏心蛋鸡肉亲子丼三明治135g" price="11.8" originalPrice="13.8" unit="/盒" tags={['近21天低价', '买1赠1']} onPress={() => { setViewCount((n) => n + 1); onPress() }} onBuyPress={() => { setCount((n) => n + 1); onBuyPress() }} />
    <output aria-live="polite" style={{ font: vars.text.standard['12'], color: vars.color.text.secondary }}>示例查看：{viewCount} 次；抢购：{count} 次（未接真实下单）</output>
  </div>
}
const listProduct = { layout: 'list' as const, image: plums, title: '智利西梅 约250g', subtitle: '放软更甜｜汁水充足｜饱满圆润', price: '11.8', originalPrice: '13.8', unit: '/盒', benefit: '低至6.3折', tags: ['满3件8折', '销量飙升30%', '29万人已买'] }
export const demos: Demo[] = [
  { name: 'mind', label: '省心价列表卡', render: () => <FrenzyProductCard {...listProduct} image={vegetable} title="日日鲜 莴笋丝 200g" priceType="mind" /> },
  { name: 'channel', label: '频道专享价、进度和限购', render: () => <FrenzyProductCard {...listProduct} image={grapes} title="智利进口红提 300g" priceType="channel" progress={{ value: 0.6, text: '仅剩10件' }} limitLabel="仅剩10件" tags={['满3件8折']} benefit="低至6.3折 限购1份" /> },
  { name: 'sold-out', label: '售罄，未加购', render: () => <SoldOutActions onRemindPress={() => {}} onSimilarPress={() => {}} /> },
  { name: 'sold-out-added', label: '售罄，已加购', render: () => <FrenzyProductCard {...listProduct} image={toast} title="叮咚定制 日式生吐司 400g" outOfStock badge={{ count: 1 }} /> },
  { name: 'channel-added', label: '专享价，有库存，已加购', render: () => <FrenzyProductCard {...listProduct} image={berries} title="泰国山竹 500g" priceType="channel" badge={{ count: 1 }} progress={{ value: 0.9, text: '仅剩2件' }} tags={['近21天低价']} /> },
  { name: 'campaign-sold-out', label: '活动库存售罄', render: () => <FrenzyProductCard {...listProduct} image={berries} title="泰国山竹 500g" priceType="channel" campaignStock="sold-out" progress={{ value: 1, text: '已抢光' }} tags={['近21天低价']} /> },
  { name: 'channel-sold-out', label: '专享价，全部库存售罄', render: () => <FrenzyProductCard {...listProduct} image={berries} title="泰国山竹 500g" priceType="channel" outOfStock tags={['近21天低价']} /> },

  { name: 'compact', label: '秒杀小卡', render: () => <FrenzyProductCard image={berries} title="泰国山竹 山竹" price="15.8" originalPrice="18.8" tags={['低至6.5折', '仅剩10件']} channelLabel="频道专享价" /> },
  { name: 'list', label: '疯抢列表卡', render: () => <FrenzyProductCard {...listProduct} /> },
  { name: 'default', label: '默认可售态', render: () => <FrenzyProductCard image={berries} title="泰国山竹 500g" price="15.8" /> },
  { name: 'long-content', label: '长标题与多位价格', render: () => <FrenzyProductCard image={berries} title="泰国进口山竹 超长商品名称两行后截断示例" price="190.88" originalPrice="299.00" /> },
  { name: 'interactive', label: '抢购回调示例', render: () => <InteractiveCard onPress={() => {}} onBuyPress={() => {}} /> },
]

function SoldOutActions({ onRemindPress, onSimilarPress }: { onRemindPress: () => void; onSimilarPress: () => void }) {
 const [action, setAction] = useState('尚未选择')
 return <div><FrenzyProductCard {...listProduct} outOfStock onRemindPress={() => { setAction('到货提醒'); onRemindPress() }} onSimilarPress={() => { setAction('找相似'); onSimilarPress() }} /><output style={{ font: vars.text.standard['12'], color: vars.color.text.secondary }}>当前入口：{action}（仅演示事件，未提交订阅）</output></div>
}
