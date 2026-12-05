import { z } from 'zod'
import { blockDef } from '../define.js'

const tipBulletSchema = z.object({
  lead: z.string().meta({ label: '要点加粗前缀' }),
  detail: z.string().meta({ label: '要点正文' }),
})

export const aiButlerChatProps = z.object({
  title: z.string().default('AI饮食管家').meta({ label: '页头标题' }),
  dailyTitle: z.string().default('每日小知识').meta({ label: '知识卡标题' }),
  dateText: z.string().meta({ label: '日期与农历' }),
  weatherMain: z.string().meta({ label: '当前天气温度' }),
  weatherRange: z.string().meta({ label: '温度区间' }),
  alertLead: z.string().meta({ label: '提醒加粗前缀' }),
  alertBody: z.string().meta({ label: '提醒正文' }),
  tipHeading: z.string().meta({ label: '饮食建议小标题' }),
  tips: z.array(tipBulletSchema).meta({ label: '饮食建议条目' }),
  userQuestion: z.string().meta({ label: '用户提问气泡' }),
  aiReply: z.string().meta({ label: 'AI 主回复文案' }),
  aiFollowUp: z.string().meta({ label: 'AI 结尾引导文案' }),
})

export const aiButlerChatDef = blockDef({
  name: 'AiButlerChat',
  label: 'AI 饮食管家对话流',
  version: '1.0.0',
  status: 'draft',
  summary: 'AI 饮食管家顶部标题栏、每日天气饮食小知识卡片以及用户问答对话气泡流',
  source: 'packages/blocks/src/ai-butler-chat',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25704:74493' },
  props: aiButlerChatProps,
  slots: ['content'],
  events: [
    { name: 'back', label: '点击返回' },
    { name: 'cartPress', label: '点击购物车' },
    { name: 'feedbackPress', label: '点击反馈工具（朗读/复制/点赞/分享）', payload: z.object({ action: z.string() }) },
  ],
  variants: [
    {
      name: 'default',
      label: '默认对话',
      props: {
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
      },
    },
    {
      // 空态：没有小知识条目（`tips` 允许为空数组）
      name: 'no-tips',
      label: '无小知识条目（空态）',
      props: {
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
      },
    },
    {
      // 多状态：减脂食谱推荐（真实页面 `ai-diet-butler` 的 `dietPlan` 状态）
      name: 'diet-plan',
      label: '减脂食谱推荐',
      props: {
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
      },
    },
    {
      // 多状态：不传 dailyTitle（可选），用契约默认的「每日小知识」
      name: 'no-daily-title',
      label: '无每日小知识标题（用默认）',
      props: {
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
      },
    },
  ],
})
