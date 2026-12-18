import type { Demo } from '../contract/index.js'
import { Icon } from '../icon/Icon.js'
import { Button } from './Button.js'

export const demos: Demo[] = [
{name:'search-compact',label:'搜索原稿 · search-compact',render:()=><Button size="search" onPress={()=>{}}>搜索</Button>},{name:'inline-large',label:'搜索原稿 · inline-large',render:()=><Button size="inline-large" variant="secondary" onPress={()=>{}}>去逛逛</Button>},{name:'ranking',label:'搜索原稿 · ranking',render:()=><Button size="ranking" gradient="search-ranking-card.action-bg" textColor="search-ranking-card.action-text" onPress={()=>{}}>查看榜单</Button>},
  { name: 'neutral-large', label: '灰色描边·大', render: () => <Button variant="neutral" onPress={() => {}}>取消</Button> },
  {
    name: 'primary-large',
    label: '主要·大（默认）',
    render: () => <Button onPress={() => {}}>确认</Button>,
  },
  {
    name: 'primary-xlarge-fullwidth',
    label: '主要·超大·撑满（底部固定操作栏）',
    render: () => (
      <div style={{ width: 320 }}>
        <Button size="xlarge" fullWidth onPress={() => {}}>
          去结算
        </Button>
      </div>
    ),
  },
  {
    // 与契约变体 solid-xxlarge 同名：品牌纯色 44 高的整行确认按钮，用于半屏面板、弹层底部
    // （见 rules.md「变体选择」）。整行宽用 fullWidth，容器宽度沿用 primary-xlarge-fullwidth 的写法。
    name: 'solid-xxlarge',
    label: '品牌纯色·超大·撑满（半屏面板、弹层底部确认）',
    render: () => (
      <div style={{ width: 320 }}>
        <Button variant="solid" size="xxlarge" fullWidth onPress={() => {}}>
          确认
        </Button>
      </div>
    ),
  },
  {
    // 与契约变体 primary-xlarge 同名：撑满宽度不是这个变体本身的取值（见 button.contract.ts 的
    // primary-xlarge 变体 props 没有 fullWidth），单独给一个不撑满的示例，与上面的
    // primary-xlarge-fullwidth（额外演示 fullWidth 用法）区分开
    name: 'primary-xlarge',
    label: '主要·超大',
    render: () => <Button size="xlarge" onPress={() => {}}>去结算</Button>,
  },
  {
    name: 'primary-medium',
    label: '主要·中（列表行内操作）',
    render: () => <Button size="medium" onPress={() => {}}>购买</Button>,
  },
  {
    name: 'secondary-large',
    label: '次要·大（弹窗取消）',
    render: () => <Button variant="secondary" onPress={() => {}}>取消</Button>,
  },
  {
    name: 'secondary-medium',
    label: '次要·中（次要行内操作）',
    render: () => <Button variant="secondary" size="medium" onPress={() => {}}>换一批</Button>,
  },
  {
    name: 'primary-small',
    label: '主要·小（紧凑布局）',
    render: () => <Button size="small" onPress={() => {}}>去凑单</Button>,
  },
  {
    name: 'with-icons',
    label: '带左右图标',
    render: () => (
      <Button size="medium" iconLeft={<Icon name="Cart" />} iconRight={<Icon name="Right 2" />} onPress={() => {}}>
        购物车
      </Button>
    ),
  },
  {
    name: 'icon-only',
    label: '纯图标按钮（不传文案，必须传 aria-label）',
    render: () => <Button size="large" iconLeft={<Icon name="Share" />} aria-label="分享" onPress={() => {}} />,
  },
  {
    name: 'disabled',
    label: '禁用态',
    render: () => (
      <Button size="xlarge" fullWidth disabled>
        去结算
      </Button>
    ),
  },
  {
    // 与契约的 default 状态同名（见 button.contract.ts 的 states）：目录测试要求每个状态都有一个
    // 同名示例，disabled 状态复用上面的 "disabled" 变体示例，default 状态没有现成的同名变体/示例，
    // 单独补一个最小示例。
    name: 'default',
    label: '默认状态',
    render: () => <Button onPress={() => {}}>确认</Button>,
  },
  { name: 'coupon', label: '优惠券操作 · 标准', render: () => <Button size="coupon" gradient="coupon-card.cta-bg">去使用</Button> },
  { name: 'coupon-large', label: '优惠券操作 · 大字', render: () => <Button size="coupon-large" gradient="coupon-card.cta-bg">去使用</Button> },
  { name: 'inline-small', label: '行内小字操作', render: () => <Button size="inline-small" gradient="gradient.promo-red" onPress={() => {}}>使用最大优惠</Button> },
]
