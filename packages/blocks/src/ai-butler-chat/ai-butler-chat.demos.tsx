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
  {
    // 空态：没有小知识条目（`tips` 允许为空数组）
    name: 'no-tips',
    label: '无小知识条目（空态）',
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
          tips: [],
          userQuestion: '今天吃什么',
          aiReply: '结合饮食偏好和本餐需求，近日上海阴雨微凉，更适合使用温润健脾的应季食材，以下是为您生成的菜谱',
          aiFollowUp: '如果需要调整也可以告诉我哟',
        }),
        demoBlockContext('ai-butler-chat-no-tips'),
      ),
  },
  {
    // 多状态：减脂食谱推荐（真实页面 `ai-diet-butler` 的 `dietPlan` 状态）
    name: 'diet-plan',
    label: '减脂食谱推荐',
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
          tips: [{ lead: '优先选择清淡食材，', detail: '工作日午餐可选蔬菜汤、凉拌菜，减少油腻，帮助身体减负。' }],
          userQuestion: '减脂食谱',
          aiReply: '为您搭配高蛋白低GI晚餐：香煎谷饲牛肉粒配有机小黄瓜与低脂希腊酸奶，约 460 千卡，清爽有饱腹感。',
          aiFollowUp: '如果需要调整也可以告诉我哟',
        }),
        demoBlockContext('ai-butler-chat-diet-plan'),
      ),
  },
  {
    // 多状态：不传 dailyTitle（可选），用契约默认的「每日小知识」
    name: 'no-daily-title',
    label: '无每日小知识标题（用默认）',
    render: () =>
      aiButlerChatBlock.render(
        aiButlerChatBlock.props.parse({
          title: 'AI饮食管家',
          dateText: '3月20日  农历 2月20',
          weatherMain: '晴 34°',
          weatherRange: '最低27° 最高 33°',
          alertLead: '高温天气提醒，',
          alertBody: '夏日高温，多补水防中暑',
          tipHeading: '健康饮食小知识：清爽饮食更轻松',
          tips: [{ lead: '避免过量冷饮降温，', detail: '天气炎热，建议饮用常温水或绿豆汤，保护肠胃不受伤。' }],
          userQuestion: '今天吃什么',
          aiReply: '结合饮食偏好和本餐需求，近日上海阴雨微凉，更适合使用温润健脾的应季食材，以下是为您生成的菜谱',
          aiFollowUp: '如果需要调整也可以告诉我哟',
        }),
        demoBlockContext('ai-butler-chat-no-daily-title'),
      ),
  },
]
