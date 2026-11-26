/** 设计稿展示快照，不用于生产优惠计算。源稿标签/正文冲突的修订见rules.md。 */
export const cartActivityExamples=[
 {name:'reduction-unqualified',label:'满减·未达门槛',kind:'reduction',qualification:'unqualified',description:'每满60元立减20元，还差6.6元',actionText:'去凑单',repeatable:true,quantity:6},
 {name:'reduction-qualified',label:'满减·每满达标',kind:'reduction',qualification:'qualified',description:'每满60元立减20元，已减40元',actionText:'查看活动',repeatable:true,quantity:14},
 {name:'discount-unqualified',label:'满折·未达门槛',kind:'discount',qualification:'unqualified',description:'满3件立享8.8折，还差1件',actionText:'去凑单',quantity:2},
 {name:'discount-qualified',label:'满折·已享折扣',kind:'discount',qualification:'qualified',description:'满2件立享8.8折，已享8.8折',actionText:'查看活动',quantity:2},
 {name:'coupon-unqualified',label:'返券·未达门槛',kind:'coupon',qualification:'unqualified',description:'满2件获5元优惠券，还差2件',actionText:'去凑单',quantity:1,checked:false},
 {name:'coupon-qualified',label:'返券·已获优惠券',kind:'coupon',qualification:'qualified',description:'满2件获5元优惠券，已获5元优惠券',actionText:'查看活动',quantity:2},
 {name:'gift-unqualified',label:'满赠·未达门槛',kind:'gift',qualification:'unqualified',description:'满2件，赠以下商品（赠完即止）还差2件',actionText:'去凑单',quantity:1,checked:false},
 {name:'gift-qualified',label:'满赠·达标',kind:'gift',qualification:'qualified',description:'满2件，赠以下商品（赠完即止）',actionText:'查看活动',quantity:2},
 {name:'gift-multiple',label:'满赠·多件赠品',kind:'gift',qualification:'qualified',description:'满2件，赠以下商品（赠完即止）',actionText:'查看活动',quantity:2,giftQuantity:2},
 {name:'gift-sold-out',label:'满赠·已赠完',kind:'gift',qualification:'qualified',description:'满2件，赠以下商品（赠完即止）',actionText:'查看活动',quantity:2,giftAvailable:false},
 {name:'fixed-bundle-unqualified',label:'M元N件·未达门槛',kind:'fixed-bundle',qualification:'unqualified',description:'仅需16元，可任选2件，还差2件',actionText:'去凑单',badge:'2件16元',quantity:1,checked:false},
 {name:'fixed-bundle-qualified',label:'M元N件·下一轮优惠',kind:'fixed-bundle',qualification:'qualified',description:'已选3件，已减11.2元，再选1件可再次享受优惠',actionText:'查看活动',badge:'M元N件',quantity:3},
 {name:'mix-match-unqualified',label:'组合随心配·类别不足',kind:'mix-match',qualification:'unqualified',description:'16.9元搭配购2件，尚未凑成优惠，再选1件牛奶果汁可凑优惠',actionText:'去凑单',quantity:2},
 {name:'mix-match-qualified',label:'组合随心配·已优惠',kind:'mix-match',qualification:'qualified',description:'16.9元搭配购2件，已优惠2.9元',actionText:'查看活动',quantity:2},
 {name:'nth-item-unqualified',label:'多买优惠·未达门槛',kind:'nth-item',qualification:'unqualified',description:'每第2件1元，还差2件',actionText:'去凑单',quantity:1,checked:false},
] as const
