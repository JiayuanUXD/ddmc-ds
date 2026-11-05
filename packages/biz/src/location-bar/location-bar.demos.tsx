import type { Demo } from '@ddmc-ds/ui/contracts'
import { LocationBar } from './LocationBar.js'

// 首页头图背景色（组件本身文字/图标固定反白，展示时需要叠在深色背景上才看得清，见本组件
// rules.md 的常见误用）——直接复用品牌绿，不新增取值。
const HERO_BG_CLASS = 'bg-brand-pressed'

// Track C（fix-wave.md）：address/site 从"组件自带默认值"改为必填 prop 后，demo 里原来靠不传参数
// 借用默认值的写法改成显式传值——画面上的文案与改之前完全一样（同一份示例数据，只是现在写在
// demo 里而不是藏在组件默认参数里），截图基准不受影响。
const DEFAULT_ADDRESS = '张建创业工坊'
const DEFAULT_SITE = '唐镇站'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '首页·默认（地址与站点）',
    render: () => (
      <div className={`p-9 ${HERO_BG_CLASS}`}>
        <LocationBar address={DEFAULT_ADDRESS} site={DEFAULT_SITE} />
      </div>
    ),
  },
  {
    name: 'long-address',
    label: '超长地址（截断）',
    render: () => (
      <div className={`p-9 ${HERO_BG_CLASS}`}>
        <LocationBar address="上海市浦东新区世纪大道1000号张江高科技园区创业工坊大厦A座" site={DEFAULT_SITE} />
      </div>
    ),
  },
  {
    name: 'interactive',
    label: '可交互（点击地址）',
    render: () => (
      <div className={`p-9 ${HERO_BG_CLASS}`}>
        <LocationBar address={DEFAULT_ADDRESS} site={DEFAULT_SITE} onAddressPress={() => {}} />
      </div>
    ),
  },
  { name: 'cart', label: '购物车配送地址', render: () => <div className="p-9 bg-card"><LocationBar variant="cart" address="鑫智汇科技产业园2号楼6楼" onAddressPress={() => {}} /></div> },
]
