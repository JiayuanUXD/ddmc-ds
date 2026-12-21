import { useState } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { FrenzyProductCard, type FrenzyProductCardProps } from '@ddmc-ds/biz'
import { Badge, showToast } from '@ddmc-ds/ui'
import grapes from '../../../../../packages/biz/src/frenzy-product-card/assets/grapes.png'
import berries from '../../../../../packages/biz/src/frenzy-product-card/assets/berries.jpg'

const columns = [
  { key: 'card', label: '卡片商卡', description: '商卡四周有间距' },
  { key: 'flush', label: '通栏商卡', description: '商卡四周无间距' },
  { key: 'compact', label: '泳道商卡', description: '头部模块使用' },
] as const
const states = [
  { key: 'regular', label: '常规品有库存', exclusive: false },
  { key: 'regular-added', label: '常规品有库存 · 已加购', exclusive: false, added: true },
  { key: 'regular-sold-out', label: '常规品无库存 · 未被加购', exclusive: false, soldOut: true },
  { key: 'regular-sold-out-added', label: '常规品无库存 · 已被加购', exclusive: false, soldOut: true, added: true },
  { key: 'channel', label: '专享价品有库存', exclusive: true },
  { key: 'channel-completed', label: '专享价品有库存 · 已完单', exclusive: true, completed: true },
  { key: 'channel-sold-out', label: '专享价品无库存', exclusive: true, campaignSoldOut: true },
] satisfies Array<{ key: string; label: string; exclusive: boolean; added?: boolean; soldOut?: boolean; completed?: boolean; campaignSoldOut?: boolean }>
type State = { key: string; label: string; exclusive: boolean; added?: boolean; soldOut?: boolean; completed?: boolean; campaignSoldOut?: boolean }

function StateCard({ state, column }: { state: State; column: typeof columns[number]['key'] }) {
  const [count, setCount] = useState(state.added ? 1 : 0)
  const compact = column === 'compact'
  const props: FrenzyProductCardProps = {
    layout: compact ? 'compact' : 'list', listStyle: column === 'card' ? 'card' : 'flush',
    image: compact ? berries : grapes, title: compact ? '泰国山竹 500g' : '智利进口红提 300g',
    price: compact ? '15.8' : '11.8', originalPrice: '18.8', unit: '/盒',
    subtitle: compact ? undefined : '放软更甜｜汁水充足｜饱满圆润',
    benefit: '低至6.3折', tags: state.exclusive ? ['近21天低价'] : ['满3件8折', '销量飙升30%'],
    priceType: state.exclusive ? 'channel' : 'regular', channelLabel: state.exclusive ? '频道专享价' : undefined,
    outOfStock: state.soldOut, orderCompleted: state.completed,
    campaignStock: state.campaignSoldOut ? 'sold-out' : 'available',
    progress: state.exclusive ? { value: state.campaignSoldOut ? 1 : 0.6, text: state.campaignSoldOut ? '已抢光' : '仅剩10件' } : undefined,
    badge: count ? { count } : undefined,
    onBuyPress: () => { setCount(n => n + 1); showToast('加购成功') },
    onBuyReject: ({ reason }) => showToast(reason === 'sold-out' ? '商品已抢光，看看别的吧' : '该商品频道价限购1件，更多购买可至频道外加购'),
  }
  return <div style={{ position: 'relative', zoom: '75%', width: compact ? vars.frenzyProductCard.compactWidth : vars.frenzyProductCard.listWidth }}>
    <FrenzyProductCard {...props} />
    {compact && count > 0 && <span style={{ position: 'absolute', right: 0, bottom: vars.space['24'], pointerEvents: 'none' }}><Badge count={count} /></span>}
  </div>
}

export default function FrenzyStateMatrix() {
  return <div style={{ overflowX: 'auto' }}>
    <table style={{ borderCollapse: 'separate', borderSpacing: vars.space['16'], color: vars.color.text.primary }}>
      <caption style={{ textAlign: 'left', font: vars.text.standard['12'], paddingBlock: vars.space['12'] }}>按商品类型、库存和购买状态对照；每行从左到右为同一状态的三种商卡。可横向滚动查看。</caption>
      <thead><tr><th scope="col">商品状态</th>{columns.map(column => <th key={column.key} scope="col" style={{ textAlign: 'left' }}><div>{column.label}</div><div style={{ font: vars.text.standard['12'], color: vars.color.text.secondary }}>{column.description}</div></th>)}</tr></thead>
      <tbody>{states.map(state => <tr key={state.key} id={`state-${state.key}`}><th scope="row" style={{ minWidth: vars.frenzyProductCard.regularImageSize, textAlign: 'left', font: vars.text.header['14'] }}>{state.label}</th>{columns.map(column => <td key={column.key} style={{ paddingBlock: vars.space['16'], verticalAlign: 'middle' }}><StateCard state={state} column={column.key} /></td>)}</tr>)}</tbody>
    </table>
  </div>
}
