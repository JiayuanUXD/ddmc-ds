import { useState } from 'react'
import { showToast } from '@ddmc-ds/ui'
import { vars } from '@ddmc-ds/tokens'
import type { Demo } from '@ddmc-ds/ui/contracts'
import { demoBlockContext } from '../define.js'
import { frenzyFlashSaleBlock } from './index.js'
import { frenzyFlashSaleDef } from './frenzy-flash-sale.contract.js'
import berries from '../../../biz/src/frenzy-product-card/assets/berries.jpg'
import bread from '../../../biz/src/frenzy-product-card/assets/bread.jpg'
import milk from '../../../biz/src/frenzy-product-card/assets/milk.png'
function Preview() {
 const [cart, setCart] = useState<number[]>([])
 return <div>{frenzyFlashSaleBlock.render(frenzyFlashSaleDef.props.parse({ products: [
 { image: berries, title: '泰国进口山竹 山竹', price: '15.8', originalPrice: '18.8', channelLabel: "频道专享价", unit: '/份', tags: ["低至6.5折", "仅剩10件"], compactPriceStyle: 'frenzy' },
 { image: bread, title: '18mm厚切软酸面包100g', price: '14.8', originalPrice: '18.8', unit: '/份', tags: ["低至4折"], compactPriceStyle: 'frenzy' },
 { image: milk, title: '高品质鲜牛奶250g/份', price: '13.8', originalPrice: '18.8', unit: '/份', compactPriceStyle: 'frenzy' },
 { image: bread, title: '18mm厚切软酸面包100g', price: '13.8', unit: '/份', compactPriceStyle: 'frenzy' },
 ] }), demoBlockContext('frenzy-flash-sale', (event: string, payload?: unknown) => { if (event === 'buyPress') { setCart((items) => [...items, (payload as { index: number }).index]); showToast('加购成功') } }))}{cart.length > 0 && <output aria-live="polite" style={{ display: 'block', font: vars.text.standard['10'], color: vars.color.text.tertiary }}>示例购物车：{cart.length}件（本地演示）</output>}</div>
}
export const demos: Demo[] = [{ name: 'default', label: '默认楼层，可横滑', render: () => <Preview /> }]
