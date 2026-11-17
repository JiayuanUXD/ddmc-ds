import {z} from 'zod'
export const cartActivitySchema=z.object({
 divider:z.boolean().optional().meta({label:'活动条分隔线'}),
 tone:z.enum(['promotion','member']).optional().meta({label:'活动标签色调'}),
 kind:z.enum(['reduction','discount','coupon','gift','exchange','fixed-bundle','mix-match','nth-item','gift-coupon','blind-box','free-vegetable']).meta({label:'活动类型'}),
 qualification:z.enum(['unqualified','qualified']).meta({label:'达标状态'}),
 description:z.string().meta({label:'活动进度文案',description:'业务提供，不按展示文字推算优惠'}),
 actionText:z.string().optional().meta({label:'活动入口文案'}),
 label:z.string().optional().meta({label:'标签文案',description:'固定金额任选时可传2件16元等活动名'}),
 repeatable:z.boolean().optional().meta({label:'是否每满可重复'}),
})
export const CART_ACTIVITY_LABELS={reduction:'满减',discount:'满折',coupon:'返券',gift:'满赠',exchange:'换购','fixed-bundle':'M元N件','mix-match':'组合随心配','nth-item':'多买优惠','gift-coupon':'赠品券','blind-box':'盲盒','free-vegetable':'绿卡领菜'} as const
