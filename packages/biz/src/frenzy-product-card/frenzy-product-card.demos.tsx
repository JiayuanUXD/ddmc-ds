import { useState } from 'react'
import { showToast } from '@ddmc-ds/ui'
import { vars } from '@ddmc-ds/tokens'
import type { Demo } from '@ddmc-ds/ui/contracts'
import { FrenzyProductCard, type FrenzyProductCardProps } from './FrenzyProductCard.js'
import berries from './assets/berries.jpg'
import sandwich from './assets/sandwich.png'
import vegetable from './assets/vegetable.png'
import grapes from './assets/grapes.png'
import plums from './assets/plums.png'
import toast from './assets/toast.png'


/** 预览购物车独立于真实业务；先记录数量和计价方式，再显示返回提示。 */
export function PurchaseCard({ limit, initialCount = 0, onBuyPress, onBuyReject, ...props }: FrenzyProductCardProps & { limit?: number; initialCount?: number }) {
  const [cart, setCart] = useState({ count: initialCount, priceBasis: '频道价' })
  function add(payload: { title: string; price: string }) {
    const overLimit = limit !== undefined && cart.count >= limit
    setCart({ count: cart.count + 1, priceBasis: overLimit ? '非专享价' : '频道价' })
    onBuyPress?.(payload)
    showToast(overLimit ? '已超优惠件数，将以「非专享价」加购' : limit !== undefined ? `加购成功，频道价限购${limit}件哟` : '加购成功')
  }
  return <div><FrenzyProductCard {...props} onBuyPress={add} onBuyReject={(payload) => { onBuyReject?.(payload); showToast(payload.reason === 'sold-out' ? '商品已抢光，看看别的吧' : '该商品频道价限购1件，更多购买可至频道外加购') }} />{cart.count > initialCount && <output aria-live="polite" style={{ display: 'block', font: vars.text.standard['10'], color: vars.color.text.tertiary }}>示例购物车：{cart.count}件 · {cart.priceBasis}（本地演示）</output>}</div>
}

function InteractiveCard({ listStyle = 'flush', onPress, onBuyPress }: { listStyle?: FrenzyProductCardProps['listStyle']; onPress: () => void; onBuyPress: () => void }) {
  const [count, setCount] = useState(0)
  const [viewCount, setViewCount] = useState(0)
  return <div style={{ display: 'flex', flexDirection: 'column', gap: vars.space['12'] }}>
    <PurchaseCard layout="list" listStyle={listStyle} image={sandwich} title="【日日鲜】黄天鹅溏心蛋鸡肉亲子丼三明治135g" price="11.8" originalPrice="13.8" unit="/盒" tags={['近21天低价', '买1赠1']} onPress={() => { setViewCount((n) => n + 1); onPress() }} onBuyPress={() => { setCount((n) => n + 1); onBuyPress() }} />
    <output aria-live="polite" style={{ font: vars.text.standard['12'], color: vars.color.text.secondary }}>示例查看：{viewCount} 次；抢购：{count} 次（未接真实下单）</output>
  </div>
}
const listProduct = { layout: 'list' as const, image: plums, title: '智利西梅 约250g', subtitle: '放软更甜｜汁水充足｜饱满圆润', price: '11.8', originalPrice: '13.8', unit: '/盒', benefit: '低至6.3折', tags: ['满3件8折', '销量飙升30%', '29万人已买'] }
export const demos: Demo[] = [
  { name: 'mind', label: '通栏商卡 · 省心价列表卡', render: () => <PurchaseCard {...listProduct} image={vegetable} title="日日鲜 莴笋丝 200g" priceType="mind" /> },
  { name: 'channel', label: '通栏商卡 · 频道专享价、进度和限购', render: () => <PurchaseCard {...listProduct} image={grapes} title="智利进口红提 300g" priceType="channel" limit={1} progress={{ value: 0.6, text: '仅剩10件' }} tags={['满3件8折']} benefit="低至6.3折 限购1份" /> },
  { name: 'sold-out', label: '通栏商卡 · 售罄，未加购', render: () => <SoldOutActions onRemindPress={() => {}} onSimilarPress={() => {}} /> },
  { name: 'sold-out-added', label: '通栏商卡 · 售罄，已加购', render: () => <PurchaseCard {...listProduct} image={toast} title="叮咚定制 日式生吐司 400g" outOfStock badge={{ count: 1 }} /> },
  { name: 'channel-added', label: '通栏商卡 · 专享价，有库存，已加购', render: () => <PurchaseCard {...listProduct} image={berries} title="泰国山竹 500g" priceType="channel" badge={{ count: 1 }} progress={{ value: 0.9, text: '仅剩2件' }} tags={['近21天低价']} /> },
  { name: 'order-completed', label: '通栏商卡 · 专享价，已完单', render: () => <PurchaseCard {...listProduct} image={berries} title="泰国山竹 500g" priceType="channel" orderCompleted badge={{ count: 1 }} progress={{ value: 0.9, text: '仅剩2件' }} tags={['近21天低价']} /> },
  { name: 'campaign-sold-out', label: '通栏商卡 · 活动库存售罄', render: () => <PurchaseCard {...listProduct} image={berries} title="泰国山竹 500g" priceType="channel" onBuyReject={() => {}} campaignStock="sold-out" progress={{ value: 1, text: '已抢光' }} tags={['近21天低价']} /> },
  { name: 'channel-sold-out', label: '通栏商卡 · 专享价，全部库存售罄', render: () => <PurchaseCard {...listProduct} image={berries} title="泰国山竹 500g" priceType="channel" outOfStock tags={['近21天低价']} /> },

  { name: 'compact-order-completed', label: '泳道商卡 · 活动有库存，已完单', render: () => <PurchaseCard image={berries} title="18mm+啵啵脆蓝莓100g" price="15.8" originalPrice="18.8" channelLabel="频道专享价" benefit="低至4折" orderCompleted /> },
  { name: 'compact-campaign-sold-out', label: '泳道商卡 · 活动库存已售罄', render: () => <PurchaseCard image={berries} title="18mm+啵啵脆蓝莓100g" price="15.8" originalPrice="18.8" channelLabel="频道专享价" benefit="低至4折" campaignStock="sold-out" /> },
  { name: 'compact-sold-out', label: '泳道商卡 · 所有库存售罄', render: () => <PurchaseCard image={berries} title="18mm+啵啵脆蓝莓100g" price="15.8" originalPrice="18.8" channelLabel="频道专享价" benefit="低至4折" outOfStock /> },
  { name: 'compact', label: '秒杀小卡', render: () => <PurchaseCard image={berries} title="泰国山竹 山竹" price="15.8" originalPrice="18.8" tags={['近14天低价']} channelLabel="频道专享价" /> },
  { name: 'list', label: '通栏商卡（四周无间距）', render: () => <PurchaseCard {...listProduct} /> },
  { name: 'default', label: '默认可售态', render: () => <PurchaseCard image={berries} title="泰国山竹 500g" price="15.8" tags={['低至6.5折', '仅剩10件']} /> },
  { name: 'long-content', label: '长标题与多位价格', render: () => <PurchaseCard image={berries} title="泰国进口山竹 超长商品名称两行后截断示例" price="190.88" originalPrice="299.00" tags={['低至6.5折', '仅剩10件']} /> },
  { name: 'over-limit', label: '通栏商卡 · 超过优惠件数后按非专享价加购', render: () => <PurchaseCard {...listProduct} priceType="channel" limit={1} initialCount={1} /> },
  { name: 'interactive', label: '通栏商卡 · 抢购回调示例', render: () => <InteractiveCard onPress={() => {}} onBuyPress={() => {}} /> },
  { name: 'card', label: '卡片商卡（四周留白）', render: () => <PurchaseCard {...listProduct} listStyle="card" tags={['近21天低价', '买1赠1']} /> },
  { name: 'card-mind', label: '卡片商卡 · 省心价列表卡', render: () => <PurchaseCard {...listProduct} listStyle="card" image={vegetable} title="日日鲜 莴笋丝 200g" priceType="mind" /> },
  { name: 'card-channel', label: '卡片商卡 · 频道专享价、进度和限购', render: () => <PurchaseCard {...listProduct} listStyle="card" image={grapes} title="智利进口红提 300g" priceType="channel" limit={1} progress={{ value: 0.6, text: '仅剩10件' }} tags={['满3件8折']} benefit="低至6.3折 限购1份" /> },
  { name: 'card-sold-out', label: '卡片商卡 · 售罄，未加购', render: () => <SoldOutActions listStyle="card" onRemindPress={() => {}} onSimilarPress={() => {}} /> },
  { name: 'card-sold-out-added', label: '卡片商卡 · 售罄，已加购', render: () => <PurchaseCard {...listProduct} listStyle="card" image={toast} title="叮咚定制 日式生吐司 400g" outOfStock badge={{ count: 1 }} /> },
  { name: 'card-channel-added', label: '卡片商卡 · 专享价，有库存，已加购', render: () => <PurchaseCard {...listProduct} listStyle="card" image={berries} title="泰国山竹 500g" priceType="channel" badge={{ count: 1 }} progress={{ value: 0.9, text: '仅剩2件' }} tags={['近21天低价']} /> },
  { name: 'card-order-completed', label: '卡片商卡 · 专享价，已完单', render: () => <PurchaseCard {...listProduct} listStyle="card" image={berries} title="泰国山竹 500g" priceType="channel" orderCompleted badge={{ count: 1 }} progress={{ value: 0.9, text: '仅剩2件' }} tags={['近21天低价']} /> },
  { name: 'card-campaign-sold-out', label: '卡片商卡 · 活动库存售罄', render: () => <PurchaseCard {...listProduct} listStyle="card" image={berries} title="泰国山竹 500g" priceType="channel" onBuyReject={() => {}} campaignStock="sold-out" progress={{ value: 1, text: '已抢光' }} tags={['近21天低价']} /> },
  { name: 'card-channel-sold-out', label: '卡片商卡 · 专享价，全部库存售罄', render: () => <PurchaseCard {...listProduct} listStyle="card" image={berries} title="泰国山竹 500g" priceType="channel" outOfStock tags={['近21天低价']} /> },
  { name: 'card-over-limit', label: '卡片商卡 · 超过优惠件数后按非专享价加购', render: () => <PurchaseCard {...listProduct} listStyle="card" priceType="channel" limit={1} initialCount={1} /> },
  { name: 'card-interactive', label: '卡片商卡 · 抢购回调示例', render: () => <InteractiveCard listStyle="card" onPress={() => {}} onBuyPress={() => {}} /> },
]

function SoldOutActions({ listStyle = 'flush', onRemindPress, onSimilarPress }: { listStyle?: FrenzyProductCardProps['listStyle']; onRemindPress: () => void; onSimilarPress: () => void }) {
 const [action, setAction] = useState('尚未选择')
 return <div><PurchaseCard {...listProduct} listStyle={listStyle} outOfStock onRemindPress={() => { setAction('到货提醒'); onRemindPress() }} onSimilarPress={() => { setAction('找相似'); onSimilarPress() }} /><output style={{ font: vars.text.standard['12'], color: vars.color.text.secondary }}>当前入口：{action}（仅演示事件，未提交订阅）</output></div>
}
