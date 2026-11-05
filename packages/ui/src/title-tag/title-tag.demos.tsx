import type { Demo } from '../contract/index.js'
import { TitleTag } from './TitleTag.js'

export const demos: Demo[] = [
  {
    name: 'all-types',
    label: '全部 7 种业务类型（默认小尺寸，商品卡片场景）',
    render: () => (
      <div className="flex flex-wrap items-center gap-6">
        <TitleTag type="frenzy" />
        <TitleTag type="presale" />
        <TitleTag type="new" />
        <TitleTag type="trend" />
        <TitleTag type="momSelect" />
        <TitleTag type="dingdongPick" />
        <TitleTag type="meiQiLin" />
      </div>
    ),
  },
  {
    name: 'with-title-small',
    label: '与商品标题连用（14px 标题搭配小号标签）',
    render: () => (
      <p className="flex items-center gap-3 type-header-14 text-primary">
        <TitleTag type="frenzy" size="small" className="!static" />
        <span className="min-w-0">阳山水蜜桃 精选一级果 5 斤装</span>
      </p>
    ),
  },
  {
    name: 'large',
    label: '大尺寸（商详页，全部 7 种业务类型）',
    render: () => (
      <div className="flex flex-wrap items-center gap-6">
        <TitleTag type="frenzy" size="large" />
        <TitleTag type="presale" size="large" />
        <TitleTag type="new" size="large" />
        <TitleTag type="trend" size="large" />
        <TitleTag type="momSelect" size="large" />
        <TitleTag type="dingdongPick" size="large" />
        <TitleTag type="meiQiLin" size="large" />
      </div>
    ),
  },
  {
    name: 'with-title',
    label: '与商品标题连用（18px 标题搭配大号标签）',
    render: () => (
      <p className="flex items-center gap-4 type-header-18 text-primary">
        <TitleTag type="frenzy" size="large" className="!static" />
        <span className="min-w-0">阳山水蜜桃 精选一级果 5 斤装</span>
      </p>
    ),
  },
  {
    // 与契约的 7 个业务类型变体一一同名：上面的 all-types 是给文档站看的对比示例（一次展示全部
    // 7 种），这 7 个是每个变体各自独立的最小示例，供目录测试与截图基准逐变体覆盖。放在数组末尾，
    // 不改变已有示例的下标（原因见 tag.demos.tsx 同一处注释）。
    name: 'frenzy',
    label: '疯抢',
    render: () => <TitleTag type="frenzy" />,
  },
  {
    name: 'presale',
    label: '预售',
    render: () => <TitleTag type="presale" />,
  },
  {
    name: 'new',
    label: '新品',
    render: () => <TitleTag type="new" />,
  },
  {
    name: 'trend',
    label: '趋势',
    render: () => <TitleTag type="trend" />,
  },
  {
    name: 'mom-select',
    label: '宝妈严选',
    render: () => <TitleTag type="momSelect" />,
  },
  {
    name: 'dingdong-pick',
    label: '叮咚心选',
    render: () => <TitleTag type="dingdongPick" />,
  },
  {
    name: 'mei-qi-lin',
    label: '美麒麟',
    render: () => <TitleTag type="meiQiLin" />,
  },
]
