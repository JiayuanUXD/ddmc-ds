import type { Demo } from '../contract/index.js'
import { MarketingActivityTag } from './MarketingActivityTag.js'
import { Tag } from './Tag.js'

export const demos: Demo[] = [
{name:'search-history',label:'搜索历史28',render:()=><Tag size="28-search" color="neutral">牛肉</Tag>},{name:'search-corner',label:'搜索原稿 · search-corner',render:()=><Tag size="18-compact" shape="image-corner" variant="solid" color="red">端午节</Tag>},{name:'search-term',label:'搜索原稿 · search-term',render:()=><Tag size="24-search" pill tone={{bg:'search-field.term-bg',text:'color.text.inverse'}}>酸奶</Tag>},
  {
    name: 'basic',
    label: '基本·各颜色（默认，尺寸 24）',
    render: () => (
      <div className="flex items-center gap-6">
        <Tag color="green">自营</Tag>
        <Tag color="red">缺货</Tag>
        <Tag color="blue">预售</Tag>
        <Tag color="neutral">产地</Tag>
      </div>
    ),
  },
  {
    name: 'variants',
    label: '四种类型对比（颜色统一为绿色）',
    render: () => (
      <div className="flex items-center gap-6">
        <Tag variant="basic">基本</Tag>
        <Tag variant="solid">实心</Tag>
        <Tag variant="outline">空心实线</Tag>
        <Tag variant="dashed">空心虚线</Tag>
      </div>
    ),
  },
  {
    name: 'sizes',
    label: '四档尺寸',
    render: () => (
      <div className="flex items-center gap-6">
        <Tag size="28">尺寸28</Tag>
        <Tag size="24">尺寸24</Tag>
        <Tag size="18">尺寸18</Tag>
        <Tag size="14">尺寸14</Tag>
      </div>
    ),
  },
  {
    name: 'pill',
    label: '胶囊形对比',
    render: () => (
      <div className="flex items-center gap-6">
        <Tag size="24">直角</Tag>
        <Tag size="24" pill>
          胶囊
        </Tag>
      </div>
    ),
  },
  {
    // 与契约的 4 个「类型 × 颜色」变体一一同名（basic-green/solid-red/outline-blue/dashed-neutral）：
    // 上面的 basic/variants/sizes/pill 是给文档站看的对比示例，各自一次展示多个取值组合；
    // 这 4 个是每个变体各自独立的最小示例，供目录测试与截图基准逐变体覆盖。放在数组末尾，
    // 不改变已有示例的下标（final-fix-E3 会把"只截第一个示例"的截图测试换成遍历全部示例，
    // 在那之前不打乱既有基准图对应的下标）。
    name: 'basic-green',
    label: '基本·绿色（默认）',
    render: () => <Tag variant="basic" color="green">自营</Tag>,
  },
  {
    name: 'solid-red',
    label: '实心·红色（促销/限时）',
    render: () => <Tag variant="solid" color="red">秒杀</Tag>,
  },
  {
    name: 'outline-blue',
    label: '空心实线·蓝色（预售/冷冻/进口）',
    render: () => <Tag variant="outline" color="blue">预售</Tag>,
  },
  {
    name: 'dashed-neutral',
    label: '空心虚线·标准',
    render: () => <Tag variant="dashed" color="neutral">标准</Tag>,
  },
  {
    // 裁决 2：自定义色调/渐变。与契约的 custom-tone/custom-gradient 变体同名，取自促销栏真实会用到
    // 的两个组件值（满折标签、膨胀标签），既演示 API，也顺带验证这两个 promo-bar token 路径合法。
    name: 'custom-tone',
    label: '自定义色调（促销栏满折标签示例）',
    render: () => (
      <Tag tone={{ bg: 'promo-bar.discount-bg', text: 'color.text.inverse' }}>满折</Tag>
    ),
  },
  {
    name: 'custom-gradient',
    label: '自定义渐变（促销栏膨胀标签示例）',
    render: () => (
      <Tag gradient="promo-bar.surge-bg" tone={{ border: 'promo-bar.surge-border', text: 'promo-bar.surge-text' }}>
        膨胀
      </Tag>
    ),
  },
  { name: 'coupon-payment', label: '支付代金券20', render: () => <Tag size="20" tone={{ bg: 'color.status.info-subtle', text: 'color.status.info', border: 'color.status.info-border' }}>支付宝代金券</Tag> },
  {
    name: 'marketing-activity',
    label: '营销活动标签',
    render: () => (
      <div className="flex items-center gap-3">
        <MarketingActivityTag variant="discount">5折</MarketingActivityTag>
        <MarketingActivityTag variant="offer">2件28元</MarketingActivityTag>
        <MarketingActivityTag variant="member">满99减40</MarketingActivityTag>
      </div>
    ),
  },
]
