import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { aiButlerChatBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认对话',
    render: () =>
      aiButlerChatBlock.render(
        aiButlerChatBlock.props.parse({
          title: 'AI饮食管家',
          dailyTitle: '每日小知识',
          dateText: '3月20日  农历 2月20',
          weatherMain: '晴 34°',
          weatherRange: '最低27° 最高 33°',
          alertLead: '高温天气提醒，',
          alertBody: '夏日高温，多补水防中暑',
          tipHeading: '健康饮食小知识：清爽饮食更轻松',
          tips: [
            { lead: '优先选择清淡食材，', detail: '工作日午餐可选蔬菜汤、凉拌菜，减少油腻，帮助身体减负。' },
            { lead: '避免过量冷饮降温，', detail: '天气炎热，建议饮用常温水或绿豆汤，保护肠胃不受伤。' },
          ],
          userQuestion: '今天吃什么',
          aiReply: '结合饮食偏好和本餐需求，近日上海阴雨微凉，更适合使用温润健脾的应季食材，以下是为您生成的菜谱',
          aiFollowUp: '如果需要调整也可以告诉我哟',
        }),
        demoBlockContext('ai-butler-chat-default'),
      ),
  },
]
