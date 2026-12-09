import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { demoBlockContext } from '../define.js'
import { qualityChannelHeaderBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（有机汇）',
    render: () =>
      qualityChannelHeaderBlock.render(
        qualityChannelHeaderBlock.props.parse({
          title: '叮咚买菜 品质之爱',
          activeTopicId: 'organic',
          topics: [
            { id: 'rec', label: '推荐', image: placeholderImage('推荐', 96, 96) },
            { id: 'china', label: '寻味中国', image: placeholderImage('寻味', 96, 96) },
            { id: 'organic', label: '有机汇', image: placeholderImage('有机', 96, 96) },
            { id: 'lowgi', label: '低GI', image: placeholderImage('低GI', 96, 96) },
            { id: 'clean', label: '配料干净', image: placeholderImage('干净', 96, 96) },
            { id: 'slim', label: '减脂', image: placeholderImage('减脂', 96, 96) },
          ],
        }),
        demoBlockContext('quality-channel-header-default'),
      ),
  },
  {
    // 空态：没有话题（`topics` 允许为空数组）
    name: 'empty',
    label: '无话题（空态）',
    render: () =>
      qualityChannelHeaderBlock.render(
        qualityChannelHeaderBlock.props.parse({ title: '叮咚买菜 品质之爱', activeTopicId: 'organic', topics: [] }),
        demoBlockContext('quality-channel-header-empty'),
      ),
  },
  {
    // 边界：只有一个话题（真实数据 `quality-love.topics` 的第一项）
    name: 'single-topic',
    label: '单个话题',
    render: () =>
      qualityChannelHeaderBlock.render(
        qualityChannelHeaderBlock.props.parse({
          title: '叮咚买菜 品质之爱',
          activeTopicId: 'rec',
          topics: [{ id: 'rec', label: '推荐', image: placeholderImage('推荐', 96, 96) }],
        }),
        demoBlockContext('quality-channel-header-single-topic'),
      ),
  },
  {
    // 多状态：选中「低GI」话题（真实页面 `quality-love` 的 `activeTopicId` 变量取值之一）
    name: 'lowgi-topic',
    label: '低GI 话题',
    render: () =>
      qualityChannelHeaderBlock.render(
        qualityChannelHeaderBlock.props.parse({
          title: '叮咚买菜 品质之爱',
          activeTopicId: 'lowgi',
          topics: [
            { id: 'rec', label: '推荐', image: placeholderImage('推荐', 96, 96) },
            { id: 'lowgi', label: '低GI', image: placeholderImage('低GI', 96, 96) },
            { id: 'clean', label: '配料干净', image: placeholderImage('干净', 96, 96) },
          ],
        }),
        demoBlockContext('quality-channel-header-lowgi-topic'),
      ),
  },
]
