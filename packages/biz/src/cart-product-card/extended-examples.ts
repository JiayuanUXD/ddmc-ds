import {placeholderImage} from '@ddmc-ds/ui/contracts'
const base={title:'元气森林气泡水乳酸菌味 1瓶',image:placeholderImage('商品',75,75),price:'8.9',originPrice:'12.8',unit:'/份',quantity:1,checked:true}
/** 来自5562:20222已读取的商卡状态；不增加页面状态选项。 */
export const cartProductExtendedExamples=[
 {name:'attached-exchange',label:'附属换购·固定数量',props:{...base,variant:'attached',checked:false,promiseText:'仅今日可配送'}},
 {name:'bundle',label:'组合装·子品摘要',props:{...base,checked:false,marketingTags:[{text:'组合装',detail:'共省3元'}],bundleSummary:{images:[placeholderImage('子品',20,20)],label:'共4种组合品'}}},
 {name:'buy-one-get-one',label:'买一赠一标签',props:{...base,marketingTags:[{text:'买一赠一'},{text:'买过N次',tone:'history'}]}},
 {name:'discount-reference',label:'满折·灰色售价与预估价',props:{...base,mutedPrice:true,estimatedPrice:'6.6',estimateLabel:'预估到手价'}},
 {name:'complete-information',label:'完整信息·配件、清仓与随心订',props:{...base,titleBadge:'meiQiLin',sourceText:'跨仓调货',promiseText:'仅今日可配送',processingText:'辅料/处理方式',accessoryText:'赠品配件 x1',marketingTags:[{text:'组合装',detail:'共省3元'},{text:'买一赠一'},{text:'买过N次',tone:'history'}],priceChangeText:'比加入时降¥2.6',clearance:{rule:'M件享¥xx清仓价，超出不享受此价格',stock:'库存仅剩3份',recovered:'清仓库存抢完啦，价格已恢复'},subscription:{price:'3.9',description:'购买随心订商品卡，每件立省5元'}}},
] as const
