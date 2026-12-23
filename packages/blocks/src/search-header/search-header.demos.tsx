import filter0 from '../../../../content/assets/search/filter-terunsu.png'
import filter1 from '../../../../content/assets/search/filter-jianai.jpg'
import filter2 from '../../../../content/assets/search/filter-all.jpg'
import filter3 from '../../../../content/assets/search/filter-yakult.jpg'
import filter4 from '../../../../content/assets/search/filter-guangming.jpg'
import filter5 from '../../../../content/assets/search/filter-organic.jpg'
import { StatusBar } from '@ddmc-ds/ui'
import { SearchHeaderArtwork } from './background.js'
import { vars } from '@ddmc-ds/tokens'
import type { CSSProperties } from 'react'
import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { searchHeaderBlock } from './index.js'
const appearanceFilters=[{key:"all",label:"常温/箱装",image:filter0},{key:"yoplait",label:"优诺",image:filter1},{key:"jianai",label:"简爱",image:filter2,badgeText:"端午节"},{key:"guangming",label:"光明",image:filter3},{key:"beihai",label:"北海牧场",image:filter4},{key:"organic",label:"吾岛",image:filter5}]
export const demos: Demo[] = [

  {
    name: 'discovery',
    label: '搜索发现头部',
    render: () =>
      searchHeaderBlock.render(
        searchHeaderBlock.props.parse({ view: 'discovery', sort: { key: 'relevance', order: 'default' } }),
        demoBlockContext('search-header-discovery'),
      ),
  },
  {
    name: 'results',
    label: '搜索结果头部',
    render: () =>
      searchHeaderBlock.render(
        searchHeaderBlock.props.parse({
          view: 'results',
          keyword: '酸奶',
          sort: { key: 'relevance', order: 'default' },
        }),
        demoBlockContext('search-header-results'),
      ),
  },
  {
    name: 'mixed',
    label: '带快筛和活动',
    render: () =>
      searchHeaderBlock.render(
        searchHeaderBlock.props.parse({
          view: 'mixed',
          keyword: '酸奶',
          sort: { key: 'relevance', order: 'default' },
        }),
        demoBlockContext('search-header-mixed'),
      ),
  },
  {
    // 空态：搜索无结果（搜索页真实状态 `empty` 的 view 与关键词）
    name: 'empty',
    label: '无结果头部（空态）',
    render: () =>
      searchHeaderBlock.render(
        searchHeaderBlock.props.parse({
          view: 'empty',
          keyword: '丑土豆',
          sort: { key: 'relevance', order: 'default' },
        }),
        demoBlockContext('search-header-empty'),
      ),
  },
  {
    // 异常：拼音纠错（搜索页真实状态 `corrected` 的 view 与关键词）
    name: 'corrected',
    label: '拼音纠错头部（异常）',
    render: () =>
      searchHeaderBlock.render(
        searchHeaderBlock.props.parse({
          view: 'corrected',
          keyword: 'niurou',
          sort: { key: 'relevance', order: 'default' },
        }),
        demoBlockContext('search-header-corrected'),
      ),
  },
  {
    // 多状态：单列结果（搜索页真实状态 `list`）
    name: 'list',
    label: '单列结果头部',
    render: () =>
      searchHeaderBlock.render(
        searchHeaderBlock.props.parse({
          view: 'results',
          keyword: '酸奶',
          layout: 'list',
          sort: { key: 'relevance', order: 'default' },
        }),
        demoBlockContext('search-header-list'),
      ),
  },
  {name:'dome',label:'穹顶头部',render:()=> <div style={{width:vars.layout.screen.width}}><div className="relative" style={undefined}><SearchHeaderArtwork appearance='dome' statusBarOnly/><StatusBar className="relative" density="compact" theme='light'/></div>{searchHeaderBlock.render(searchHeaderBlock.props.parse({appearance:'dome',view:'mixed',filters:appearanceFilters,selectedFilters:['jianai'],keyword:'酸奶',sort:{key:'relevance',order:'default'}}),demoBlockContext('search-header-dome'))}</div>},
  {name:'campaign-light',label:'浅色活动头图',render:()=> <div style={{width:vars.layout.screen.width}}><div className="relative" style={{'--color-text-primary':vars.searchHeader.lightInk} as CSSProperties}><SearchHeaderArtwork appearance='campaign-light' statusBarOnly/><StatusBar className="relative" density="compact" theme='dark'/></div>{searchHeaderBlock.render(searchHeaderBlock.props.parse({appearance:'campaign-light',view:'mixed',filters:appearanceFilters,selectedFilters:['jianai'],keyword:'酸奶',sort:{key:'relevance',order:'default'}}),demoBlockContext('search-header-campaign-light'))}</div>},
  {name:'campaign-dark',label:'深色活动头图',render:()=> <div style={{width:vars.layout.screen.width}}><div className="relative" style={undefined}><SearchHeaderArtwork appearance='campaign-dark' statusBarOnly/><StatusBar className="relative" density="compact" theme='light'/></div>{searchHeaderBlock.render(searchHeaderBlock.props.parse({appearance:'campaign-dark',view:'mixed',filters:appearanceFilters,selectedFilters:['jianai'],keyword:'酸奶',sort:{key:'relevance',order:'default'}}),demoBlockContext('search-header-campaign-dark'))}</div>},
]
