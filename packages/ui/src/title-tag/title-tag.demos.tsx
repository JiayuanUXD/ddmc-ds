import type { ReactNode } from 'react'
import { TitleTag } from './TitleTag.js'

export interface Demo {
  name: string
  label: string
  render: () => ReactNode
}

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
    name: 'large',
    label: '大尺寸（商详页）',
    render: () => <TitleTag type="dingdongPick" size="large" />,
  },
  {
    name: 'with-title',
    label: '与商品标题连用',
    render: () => (
      <p className="type-standard-16 text-primary">
        <TitleTag type="frenzy" /> 阳山水蜜桃 精选一级果 5 斤装
      </p>
    ),
  },
]
