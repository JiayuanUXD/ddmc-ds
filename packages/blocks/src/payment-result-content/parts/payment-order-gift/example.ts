import type {PaymentGiftStep} from './PaymentOrderGift.js'
export const giftSteps:PaymentGiftStep[]=[
  {
    "key": "first",
    "kind": "coupon",
    "amount": "8.9",
    "label": "已到账",
    "status": "received"
  },
  {
    "key": "second",
    "kind": "coupon",
    "amount": "10",
    "label": "完单解锁",
    "status": "unlock"
  },
  {
    "key": "third",
    "kind": "gift",
    "label": "第3单",
    "status": "locked"
  },
  {
    "key": "fourth",
    "kind": "coupon",
    "amount": "12.88",
    "label": "第4单",
    "status": "locked"
  }
]
