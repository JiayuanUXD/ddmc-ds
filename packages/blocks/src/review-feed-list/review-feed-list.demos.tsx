import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { demoBlockContext } from '../define.js'
import { reviewFeedListBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认',
    render: () =>
      reviewFeedListBlock.render(
        reviewFeedListBlock.props.parse({
          activeFilter: 'all',
          reviews: [
            {
              id: 'r1',
              avatar: placeholderImage('头像', 72, 72),
              userName: '豆芽儿',
              isVip: true,
              date: '2023-05-12',
              stars: 5,
              repurchaseTag: '已购10次以上',
              tasterTag: '品鉴官心得',
              isQuality: true,
              dimensions: [
                { label: '口味', value: '很满意' },
                { label: '服务', value: '很满意' },
                { label: '包装', value: '很满意' },
              ],
              content: '用空气炸锅做非常方便，温度开到180度15分钟左右或者190度，微波炉也可以，囤起来！',
              photos: [
                placeholderImage('晒图1', 200, 200),
                placeholderImage('晒图2', 200, 200),
                placeholderImage('晒图3', 200, 200),
              ],
              replyText: '丁小咚回复：亲爱的咚友，很抱歉给您带来不好的体验，还请您原谅，祝您生活愉快~',
              replyTime: '2025-01-01 18:00',
              likeText: '1万+',
              liked: true,
            },
            {
              id: 'r2',
              avatar: placeholderImage('头像', 72, 72),
              userName: '豆芽儿',
              isVip: true,
              tenureTag: '3年',
              date: '2023-05-12',
              stars: 5,
              repurchaseTag: '已购10次以上',
              tasterTag: '品鉴官心得',
              dimensions: [
                { label: '口味', value: '很满意' },
                { label: '服务', value: '很满意' },
                { label: '包装', value: '很满意' },
              ],
              content: '用空气炸锅做非常方便，温度开到180度15分钟左右或者190度，微波炉也可以，囤起来！',
              photos: [],
              likeText: '抢首赞',
              liked: false,
            },
          ],
        }),
        demoBlockContext('review-feed-list-default'),
      ),
  },
  {
    // 空态：没有评价（`reviews` 允许为空数组）
    name: 'empty',
    label: '空评价列表（空态）',
    render: () =>
      reviewFeedListBlock.render(
        reviewFeedListBlock.props.parse({ activeFilter: 'all', reviews: [] }),
        demoBlockContext('review-feed-list-empty'),
      ),
  },
  {
    // 边界：只有一条评价（真实数据 `product-reviews.reviews` 的第一项）
    name: 'single-review',
    label: '单条评价',
    render: () =>
      reviewFeedListBlock.render(
        reviewFeedListBlock.props.parse({
          activeFilter: 'all',
          reviews: [
            {
              id: 'rv-1',
              avatar: placeholderImage('头像', 72, 72),
              userName: '豆芽儿',
              isVip: true,
              date: '2023-05-12',
              stars: 5,
              repurchaseTag: '已购10次以上',
              tasterTag: '品鉴官心得',
              isQuality: true,
              dimensions: [
                { label: '口味', value: '很满意' },
                { label: '服务', value: '很满意' },
                { label: '包装', value: '很满意' },
              ],
              content: '用空气炸锅做非常方便，温度开到180度15分钟左右或者190度，微波炉也可以，囤起来！',
              photos: [placeholderImage('晒图1', 200, 200), placeholderImage('晒图2', 200, 200), placeholderImage('晒图3', 200, 200)],
              replyText: '丁小咚回复：亲爱的咚友，很抱歉给您带来不好的体验，还请您原谅，祝您生活愉快~',
              replyTime: '2025-01-01 18:00',
              likeText: '1万+',
              liked: true,
            },
          ],
        }),
        demoBlockContext('review-feed-list-single-review'),
      ),
  },
  {
    // 多状态：切到「有图」筛选（真实页面 `product-reviews` 的 `activeFilter` 变量取值之一）
    name: 'with-photo-filter',
    label: '有图筛选',
    render: () =>
      reviewFeedListBlock.render(
        reviewFeedListBlock.props.parse({
          activeFilter: 'with-photo',
          reviews: [
            {
              id: 'rv-1',
              avatar: placeholderImage('头像', 72, 72),
              userName: '豆芽儿',
              isVip: true,
              date: '2023-05-12',
              stars: 5,
              repurchaseTag: '已购10次以上',
              dimensions: [
                { label: '口味', value: '很满意' },
                { label: '服务', value: '很满意' },
                { label: '包装', value: '很满意' },
              ],
              content: '用空气炸锅做非常方便，温度开到180度15分钟左右或者190度，微波炉也可以，囤起来！',
              photos: [placeholderImage('晒图1', 200, 200), placeholderImage('晒图2', 200, 200)],
              likeText: '1万+',
              liked: false,
            },
          ],
        }),
        demoBlockContext('review-feed-list-with-photo-filter'),
      ),
  },
]
