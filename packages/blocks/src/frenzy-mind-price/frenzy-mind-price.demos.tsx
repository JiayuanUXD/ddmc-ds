import { useState } from 'react'
import { showToast } from '@ddmc-ds/ui'
import { vars } from '@ddmc-ds/tokens'
import type { Demo } from '@ddmc-ds/ui/contracts'
import { demoBlockContext } from '../define.js'
import { frenzyMindPriceBlock } from './index.js'
import { frenzyMindPriceDef } from './frenzy-mind-price.contract.js'
import berries from '../../../biz/src/frenzy-product-card/assets/berries.jpg'
import bread from '../../../biz/src/frenzy-product-card/assets/bread.jpg'
import milk from '../../../biz/src/frenzy-product-card/assets/milk.png'
function Preview() {
 const [cart, setCart] = useState<number[]>([])
 return <div>{frenzyMindPriceBlock.render(frenzyMindPriceDef.props.parse({ products: [
 { image: berries, title: '泰国进口山竹 山竹', price: '36.76', originalPrice: '18.8', channelLabel: undefined, unit: '/份', tags: [], compactPriceStyle: 'member' },
 { image: bread, title: '18mm厚切软酸面包100g', price: '217.55', originalPrice: '18.8', unit: '/份', tags: [], compactPriceStyle: 'standard' },
 { image: milk, title: '高品质鲜牛奶250g/份', price: '13.8', originalPrice: '18.8', unit: '/份', compactPriceStyle: 'standard' },
 { image: bread, title: '18mm厚切软酸面包100g', price: '13.8', unit: '/份', compactPriceStyle: 'standard' },
 ] }), demoBlockContext('frenzy-mind-price', (event: string, payload?: unknown) => { if (event === 'buyPress') { setCart((items) => [...items, (payload as { index: number }).index]); showToast('加购成功') } }))}{cart.length > 0 && <output aria-live="polite" style={{ display: 'block', font: vars.text.standard['10'], color: vars.color.text.tertiary }}>示例购物车：{cart.length}件（本地演示）</output>}</div>
}
export const demos: Demo[] = [{ name: 'default', label: '默认楼层，可横滑', render: () => <Preview /> }]
