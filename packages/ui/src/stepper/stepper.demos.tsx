import { useState } from 'react'
import { CartButton } from '../cart-button/CartButton.js'
import type { Demo } from '../contract/index.js'
import { Stepper } from './Stepper.js'

function ShoppingFlowDemo() {
  const [quantity, setQuantity] = useState(1)
  return quantity === 0
    ? <CartButton size="medium" onPress={() => setQuantity(1)} />
    : <Stepper variant="shopping" value={quantity} min={0} max={5} onChange={({ value }) => setQuantity(value)} />
}

export const demos: Demo[] = [
 {name:'compact',label:'紧凑·新版购物车',render:()=> <Stepper size="compact" defaultValue={1} max={999} onChange={()=>{}}/>},
 {name:'compact-long',label:'紧凑·长数量',render:()=> <Stepper size="compact" defaultValue={12222} onChange={()=>{}}/>},
 {name:'compact-editing',label:'紧凑·点击数字输入',render:()=> <Stepper size="compact" defaultValue={122} max={999} onChange={()=>{}}/>},
  {
    name: 'default',
    label: '大·默认',
    render: () => <Stepper defaultValue={5} onChange={() => {}} />,
  },
  {
    name: 'min-reached',
    label: '大·无法减少',
    render: () => <Stepper defaultValue={1} min={1} onChange={() => {}} />,
  },
  {
    name: 'max-reached',
    label: '大·无法增加',
    render: () => <Stepper defaultValue={10} max={10} onChange={() => {}} />,
  },
  {
    name: 'disabled',
    label: '大·禁用',
    render: () => <Stepper defaultValue={3} disabled onChange={() => {}} />,
  },
  {
    name: 'small-default',
    label: '小·默认',
    render: () => <Stepper size="small" defaultValue={5} onChange={() => {}} />,
  },
  {
    name: 'small-min-reached',
    label: '小·无法减少',
    render: () => <Stepper size="small" defaultValue={1} min={1} onChange={() => {}} />,
  },
  {
    name: 'small-max-reached',
    label: '小·无法增加',
    render: () => <Stepper size="small" defaultValue={10} max={10} onChange={() => {}} />,
  },
  {
    name: 'small-disabled',
    label: '小·禁用',
    render: () => <Stepper size="small" defaultValue={3} disabled onChange={() => {}} />,
  },
  {
    name: 'shopping',
    label: '导购·加购后（正常 / 达到购买上限）',
    render: () => (
      <div className="flex flex-col gap-24 p-12 bg-page">
        <Stepper variant="shopping" defaultValue={1} min={0} max={9} />
        <Stepper variant="shopping" defaultValue={1} min={0} max={1} />
      </div>
    ),
  },
  {
    name: 'shopping-flow',
    label: '导购·加购入口与步进器切换（减至 0 后恢复加购入口）',
    render: () => <ShoppingFlowDemo />,
  },
]
