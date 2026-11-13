import type { PriceProps } from './price.types.js'

/** Figma Uj1oD0tCaUB7X71nbJKpWw 9:1195 中的逐项组合；只提供示例数据，不参与优惠计算。 */
export const priceExamples: Array<{ name: string; label: string; node: string; props: PriceProps }> = [
  {
    "name": "figma-1196",
    "label": "双列/单列 · 活动价+原价（划线）",
    "node": "9:1196",
    "props": {
      "size": "card",
      "value": "38.76",
      "unit": "/份",
      "layout": "inline",
      "originalPrice": "40.76"
    }
  },
  {
    "name": "figma-1212",
    "label": "单列 · 原价 · 折算单价",
    "node": "9:1212",
    "props": {
      "size": "card",
      "value": "38.76",
      "layout": "inline",
      "extra": "约￥57.25/500g",
      "extraPlacement": "inline"
    }
  },
  {
    "name": "figma-1219",
    "label": "双列/单列 · 原价",
    "node": "9:1219",
    "props": {
      "size": "card",
      "value": "38.76",
      "unit": "/份",
      "layout": "inline"
    }
  },
  {
    "name": "figma-1235",
    "label": "双列 · 原价+绿卡价",
    "node": "9:1235",
    "props": {
      "size": "card",
      "value": "38.76",
      "unit": "/份",
      "layout": "stacked",
      "memberPrice": "36.76"
    }
  },
  {
    "name": "figma-1246",
    "label": "单列 · 原价+绿卡价",
    "node": "9:1246",
    "props": {
      "size": "card",
      "value": "38.76",
      "unit": "/份",
      "layout": "inline",
      "memberPrice": "36.76"
    }
  },
  {
    "name": "figma-1257",
    "label": "单列 · 原价+绿卡价 · 折算单价",
    "node": "9:1257",
    "props": {
      "size": "card",
      "value": "38.76",
      "layout": "stacked",
      "memberPrice": "36.76",
      "extra": "约￥57.25/500g",
      "extraPlacement": "inline"
    }
  },
  {
    "name": "figma-1268",
    "label": "双列 · 绿卡价+原价",
    "node": "9:1268",
    "props": {
      "size": "card",
      "value": "36.76",
      "unit": "/份",
      "layout": "stacked",
      "tone": "member",
      "regularPrice": "38.76"
    }
  },
  {
    "name": "figma-1281",
    "label": "单列 · 绿卡价+原价",
    "node": "9:1281",
    "props": {
      "size": "card",
      "value": "36.76",
      "unit": "/份",
      "layout": "inline",
      "tone": "member",
      "regularPrice": "38.76"
    }
  },
  {
    "name": "figma-1294",
    "label": "单列 · 绿卡价+原价 · 折算单价",
    "node": "9:1294",
    "props": {
      "size": "card",
      "value": "36.76",
      "layout": "stacked",
      "tone": "member",
      "regularPrice": "38.76",
      "extra": "约￥57.25/500g",
      "extraPlacement": "inline"
    }
  },
  {
    "name": "figma-1307",
    "label": "双列/单列 · 绿卡价+活动价+原价（划线）",
    "node": "9:1307",
    "props": {
      "size": "card",
      "value": "36.76",
      "unit": "/份",
      "layout": "stacked",
      "tone": "member",
      "originalPrice": "40.76",
      "regularPrice": "38.76"
    }
  },
  {
    "name": "figma-1321",
    "label": "双列/单列 · 绿卡价+原价（划线） · 折算单价",
    "node": "9:1321",
    "props": {
      "size": "card",
      "value": "36.76",
      "layout": "stacked",
      "tone": "member",
      "originalPrice": "40.76",
      "extra": "约￥57.25/500g",
      "extraPlacement": "inline"
    }
  },
  {
    "name": "figma-1333",
    "label": "单列 · 绿卡价 · 折算单价",
    "node": "9:1333",
    "props": {
      "size": "card",
      "value": "36.76",
      "layout": "stacked",
      "tone": "member",
      "extra": "约￥57.25/500g",
      "extraPlacement": "inline"
    }
  },
  {
    "name": "figma-1344",
    "label": "单列 · 绿卡价+活动价+原价（划线） · 折算单价",
    "node": "9:1344",
    "props": {
      "size": "card",
      "value": "36.76",
      "layout": "stacked",
      "tone": "member",
      "originalPrice": "40.76",
      "regularPrice": "38.76",
      "extra": "约￥57.25/500g",
      "extraPlacement": "inline"
    }
  },
  {
    "name": "figma-1358",
    "label": "双列/单列 · 活动价+原价（划线价）+绿卡价",
    "node": "9:1358",
    "props": {
      "size": "card",
      "value": "38.76",
      "unit": "/份",
      "layout": "stacked",
      "originalPrice": "40.76",
      "memberPrice": "36.76"
    }
  },
  {
    "name": "figma-1370",
    "label": "双列/单列 · 原价 · 纯文字",
    "node": "9:1370",
    "props": {
      "size": "card",
      "value": "40.76",
      "layout": "inline",
      "prefix": "抢购价",
      "prefixStyle": "text"
    }
  },
  {
    "name": "figma-1378",
    "label": "单列 · 活动价+原价（划线） · 纯文字",
    "node": "9:1378",
    "props": {
      "size": "card",
      "value": "20.38",
      "layout": "inline",
      "originalPrice": "40.76",
      "prefix": "抢购价",
      "prefixStyle": "text"
    }
  },
  {
    "name": "figma-1388",
    "label": "双列（单列放不下时） · 活动价+原价（划线） · 纯文字",
    "node": "9:1388",
    "props": {
      "size": "card",
      "value": "20.38",
      "layout": "stacked",
      "originalPrice": "40.76",
      "prefix": "抢购价",
      "prefixStyle": "text"
    }
  },
  {
    "name": "figma-1429",
    "label": "双列/单列 · 预估价+原价",
    "node": "9:1429",
    "props": {
      "size": "card",
      "value": "38.76",
      "layout": "stacked",
      "estimate": "预估到手",
      "regularPrice": "40.76"
    }
  },
  {
    "name": "figma-1440",
    "label": "双列/单列 · 预估价+原价",
    "node": "9:1440",
    "props": {
      "size": "card",
      "value": "36.76",
      "layout": "stacked",
      "estimate": "3件预估单价",
      "regularPrice": "40.76"
    }
  },
  {
    "name": "figma-1453",
    "label": "单列 · 活动价+原价（划线） · 折算单价",
    "node": "9:1453",
    "props": {
      "size": "card",
      "value": "38.76",
      "layout": "stacked",
      "originalPrice": "40.76",
      "extra": "约￥57.25/500g",
      "extraPlacement": "inline"
    }
  },
  {
    "name": "figma-1462",
    "label": "双列/单列 · 绿卡预估价+原价",
    "node": "9:1462",
    "props": {
      "size": "card",
      "value": "36.76",
      "layout": "stacked",
      "tone": "member",
      "regularPrice": "40.76",
      "estimate": "3件预估单价"
    }
  },
  {
    "name": "figma-1478",
    "label": "双列/单列 · 绿卡预估价+原价",
    "node": "9:1478",
    "props": {
      "size": "card",
      "value": "36.76",
      "layout": "stacked",
      "tone": "member",
      "regularPrice": "40.76",
      "estimate": "预估到手"
    }
  },
  {
    "name": "figma-1628",
    "label": "三列/多列 · 原价",
    "node": "9:1628",
    "props": {
      "size": "compact",
      "value": "38.76",
      "unit": "/份",
      "layout": "stacked"
    }
  },
  {
    "name": "figma-1634",
    "label": "三列/多列 · 绿卡价+划线价",
    "node": "9:1634",
    "props": {
      "size": "compact",
      "value": "36.76",
      "unit": "/份",
      "layout": "stacked",
      "tone": "member",
      "originalPrice": "40.76"
    }
  },
  {
    "name": "figma-1636",
    "label": "三列/多列 · 活动价+原价（划线）",
    "node": "9:1636",
    "props": {
      "size": "compact",
      "value": "38.76",
      "unit": "/份",
      "layout": "stacked",
      "originalPrice": "40.76"
    }
  },
  {
    "name": "figma-1642",
    "label": "三列/多列 · 原价+绿卡价",
    "node": "9:1642",
    "props": {
      "size": "compact",
      "value": "38.76",
      "unit": "/份",
      "layout": "stacked",
      "memberPrice": "36.76"
    }
  },
  {
    "name": "figma-1650",
    "label": "三列/多列 · 预估价+原价",
    "node": "9:1650",
    "props": {
      "size": "compact",
      "value": "38.76",
      "layout": "stacked",
      "estimate": "预估到手",
      "regularPrice": "40.76"
    }
  },
  {
    "name": "figma-1652",
    "label": "购物车列表 · 活动价+原价（划线）+预估到手",
    "node": "9:1652",
    "props": {
      "size": "cart",
      "value": "8.9",
      "layout": "inline",
      "originalPrice": "12.8",
      "estimate": "预估到手价",
      "unit": "/份",
      "estimatedValue": "8.9"
    }
  },
  {
    "name": "figma-1658",
    "label": "购物车列表 · 活动价+原价（划线）+单价价格 · 折算单价",
    "node": "9:1658",
    "props": {
      "size": "cart",
      "value": "8.9",
      "unit": "/份",
      "layout": "inline",
      "originalPrice": "12.8",
      "extra": "约￥47.40/500g",
      "extraPlacement": "below"
    }
  },
  {
    "name": "figma-1663",
    "label": "购物车列表 · 绿卡价",
    "node": "9:1663",
    "props": {
      "size": "cart",
      "value": "8.9",
      "unit": "/份",
      "layout": "inline",
      "tone": "member"
    }
  },
  {
    "name": "figma-1670",
    "label": "价格 · 绿卡价+划线价",
    "node": "9:1670",
    "props": {
      "size": "cart",
      "value": "8.9",
      "unit": "/份",
      "layout": "inline",
      "tone": "member",
      "originalPrice": "12.8"
    }
  },
  {
    "name": "figma-1679",
    "label": "购物车列表 · 原价",
    "node": "9:1679",
    "props": {
      "size": "cart",
      "value": "8.9",
      "unit": "/份",
      "layout": "inline"
    }
  },
  {
    "name": "figma-1684",
    "label": "购物车列表 · 活动价+原价（划线）",
    "node": "9:1684",
    "props": {
      "size": "cart",
      "value": "8.9",
      "unit": "/份",
      "layout": "inline",
      "originalPrice": "12.8"
    }
  },
  {
    "name": "figma-1691",
    "label": "新版-商详、迷你商卡价格 · 原价",
    "node": "9:1691",
    "props": {
      "size": "detail",
      "value": "38.76",
      "unit": "/份",
      "layout": "inline"
    }
  },
  {
    "name": "figma-1698",
    "label": "新版-商详、迷你商卡价格 · 活动价+原价（划线）",
    "node": "9:1698",
    "props": {
      "size": "detail",
      "value": "38.76",
      "unit": "/份",
      "layout": "inline",
      "originalPrice": "40.76"
    }
  },
  {
    "name": "figma-1700",
    "label": "新版-商详、迷你商卡价格 · 绿卡价+原价（划线）",
    "node": "9:1700",
    "props": {
      "size": "detail",
      "value": "36.76",
      "unit": "/份",
      "layout": "inline",
      "tone": "member",
      "originalPrice": "40.76"
    }
  },
  {
    "name": "figma-1713",
    "label": "新版-商详、迷你商卡价格 · 原价+绿卡价",
    "node": "9:1713",
    "props": {
      "size": "detail",
      "value": "38.76",
      "unit": "/份",
      "layout": "inline",
      "memberPrice": "36.76"
    }
  },
  {
    "name": "figma-1724",
    "label": "新版-商详、迷你商卡价格 · 原价 · 折算单价",
    "node": "9:1724",
    "props": {
      "size": "detail",
      "value": "38.76",
      "unit": "/份",
      "layout": "inline",
      "extra": "约￥33.5/500g",
      "extraPlacement": "inline"
    }
  },
  {
    "name": "figma-1726",
    "label": "新版-商详、迷你商卡价格 · 绿卡价 · 折算单价",
    "node": "9:1726",
    "props": {
      "size": "detail",
      "value": "36.76",
      "unit": "/份",
      "layout": "inline",
      "tone": "member",
      "extra": "约￥33.5/500g",
      "extraPlacement": "inline"
    }
  },
  {
    "name": "figma-1738",
    "label": "新版-商详、迷你商卡价格 · 原价 · 纯文字",
    "node": "9:1738",
    "props": {
      "size": "detail",
      "value": "40.76",
      "unit": "/份",
      "layout": "inline",
      "prefix": "抢购价",
      "prefixStyle": "text"
    }
  },
  {
    "name": "figma-1766",
    "label": "新版-商详、迷你商卡价格 · 活动价+原价（划线） · 纯文字",
    "node": "9:1766",
    "props": {
      "size": "detail",
      "value": "20.76",
      "unit": "/份",
      "layout": "inline",
      "originalPrice": "40.76",
      "prefix": "抢购价",
      "prefixStyle": "text"
    }
  },
  {
    "name": "figma-1805",
    "label": "新版-商详、迷你商卡价格 · 标签+原价+单位价格 · 纯文字 · 折算单价",
    "node": "9:1805",
    "props": {
      "size": "detail",
      "value": "20.76",
      "layout": "inline",
      "prefix": "抢购价",
      "prefixStyle": "text",
      "extra": "约￥33.5/500g",
      "extraPlacement": "inline"
    }
  },
  {
    "name": "figma-1837",
    "label": "新版-商详、迷你商卡价格 · 预估价+原价",
    "node": "9:1837",
    "props": {
      "size": "detail",
      "value": "38.76",
      "layout": "inline",
      "estimate": "预估到手",
      "regularPrice": "40.76"
    }
  },
  {
    "name": "figma-1859",
    "label": "新版-商详、迷你商卡价格 · 绿卡预估价+原价",
    "node": "9:1859",
    "props": {
      "size": "detail",
      "value": "38.76",
      "layout": "inline",
      "tone": "member",
      "regularPrice": "40.76",
      "estimate": "预估到手"
    }
  },
  {
    "name": "figma-1886",
    "label": "三列/多列 · 绿卡预估价+原价",
    "node": "9:1886",
    "props": {
      "size": "compact",
      "value": "44.91",
      "layout": "stacked",
      "tone": "member",
      "regularPrice": "220.50",
      "estimate": "预估到手"
    }
  },
  {
    "name": "figma-1897",
    "label": "双列 · 绿卡价 · 折算单价",
    "node": "9:1897",
    "props": {
      "size": "card",
      "value": "36.76",
      "unit": "/份",
      "layout": "stacked",
      "tone": "member",
      "extra": "约￥57.25/500g",
      "extraPlacement": "below"
    }
  },
  {
    "name": "figma-1909",
    "label": "双列 · 原价 · 折算单价",
    "node": "9:1909",
    "props": {
      "size": "card",
      "value": "38.76",
      "unit": "/份",
      "layout": "stacked",
      "extra": "约￥57.25/500g",
      "extraPlacement": "below"
    }
  }
]

// 购物车2026组件集的结算金额使用18/20，独立于商品售价尺寸。
priceExamples.push({name:'cart-settle-2026',label:'购物车结算金额·2026',node:'8318:86358',props:{size:'settle',value:'35'}})

priceExamples.push({name:'cart-unavailable-2026',label:'失效商品·浅红价格',node:'8510:115087',props:{size:'cart',tone:'unavailable',value:'28.9',unit:'/盒'}})
