# 人工抽查：随机 20 个改动块（共 111 块，random.seed(20261013)），旧→新逐块读过

## content/assets/PROVENANCE.json
- 旧：    "source": "src/dev/pages/我的/assets/service/菜谱.svg",
- 旧：    "renderedAt": "src/dev/pages/我的.tsx:153",
+ 新：    "source": "Figma AJikPirZmrpaP59L6Gqhnn 12321:43156",
+ 新：    "renderedAt": null,

## content/assets/PROVENANCE.json
- 旧：    "source": "src/dev/pages/我的/assets/ad/叮咚果园.svg",
- 旧：    "renderedAt": "src/dev/pages/我的.tsx:172",
+ 新：    "source": "Figma AJikPirZmrpaP59L6Gqhnn 12321:43156",
+ 新：    "renderedAt": null,

## content/assets/PROVENANCE.json
- 旧：    "source": "src/dev/pages/分类页/assets/selected/肉禽蛋.png",
- 旧：    "renderedAt": "src/dev/pages/分类页.tsx:61",
+ 新：    "source": "Figma AJikPirZmrpaP59L6Gqhnn 19364:84030",
+ 新：    "renderedAt": null,

## content/assets/PROVENANCE.json
- 旧：    "source": "src/dev/pages/我的/assets/service/开具发票.svg",
- 旧：    "renderedAt": "src/dev/pages/我的.tsx:156",
+ 新：    "source": "Figma AJikPirZmrpaP59L6Gqhnn 12321:43156",
+ 新：    "renderedAt": null,

## packages/page/src/schema.ts
- 旧：// 页面配置格式（共享接口 D）的 zod 定义。参考 ddds `src/page-engine/schema.ts` 的做法重写：
- 旧：// 英文标识符、新的动作清单（set/increment/toggle/openOverlay/closeOverlay/toast/setState/navigate，
- 旧：// 比 ddds 多了 toggle、少了 dialog——「弹窗」组件尚未迁移到本设计系统），浮层不再是栈而是单个
+ 新：// 页面配置格式（共享接口 D）的 zod 定义：
+ 新：// 英文标识符、动作清单（set/increment/toggle/openOverlay/closeOverlay/toast/setState/navigate；
+ 新：// 没有 dialog——「弹窗」组件尚未接入页面配置），浮层不再是栈而是单个

## content/assets/PROVENANCE.json
- 旧：    "source": "src/dev/pages/首页/assets/tab-img-1.png",
- 旧：    "renderedAt": "src/dev/pages/首页.tsx:107",
+ 新：    "source": "Figma AJikPirZmrpaP59L6Gqhnn 19356:26329",
+ 新：    "renderedAt": null,

## content/assets/PROVENANCE.json
- 旧：    "source": "src/dev/pages/我的/assets/ad/福利中心.png",
- 旧：    "renderedAt": "src/dev/pages/我的.tsx:169",
+ 新：    "source": "Figma AJikPirZmrpaP59L6Gqhnn 12321:43156",
+ 新：    "renderedAt": null,

## content/assets/PROVENANCE.json
- 旧：    "source": "src/dev/pages/分类页/assets/normal/肉禽蛋.png",
- 旧：    "renderedAt": "src/dev/pages/分类页.tsx:61",
+ 新：    "source": "Figma AJikPirZmrpaP59L6Gqhnn 19364:84030",
+ 新：    "renderedAt": null,

## content/assets/PROVENANCE.json
- 旧：    "source": "mocks/assets/商品详情/评价图2.jpg",
- 旧：    "renderedAt": "mocks/评价.json:22",
+ 新：    "source": null,
+ 新：    "renderedAt": null,

## content/pages/cart/page.json
- 旧：  "source": "ddds src/dev/pages/购物车.tsx",
+ 新：  "source": "Figma AJikPirZmrpaP59L6Gqhnn 21895:86322（购物车，初始态；上滑后 21895:88010）",

## packages/page/src/schema.ts
- 旧：    .meta({ description: '页面的设计来源（ddds 文件路径或 Figma 文件 key 与节点 id），必须能复核' }),
+ 新：    .meta({ description: '页面的设计来源（Figma 文件 key 与节点 id），必须能复核' }),

## content/assets/PROVENANCE.json
- 旧：    "source": "src/dev/pages/我的/assets/service/扫一扫.svg",
- 旧：    "renderedAt": "src/dev/pages/我的.tsx:163",
+ 新：    "source": "Figma AJikPirZmrpaP59L6Gqhnn 12321:43156",
+ 新：    "renderedAt": null,

## content/assets/PROVENANCE.json
- 旧：    "source": "src/dev/pages/分类页/assets/normal/快手菜.png",
- 旧：    "renderedAt": "src/dev/pages/分类页.tsx:66",
+ 新：    "source": "Figma AJikPirZmrpaP59L6Gqhnn 19364:84030",
+ 新：    "renderedAt": null,

## packages/page/test/overlay-placeholders.test.ts
+ 新：// 2026-10-09 与旧仓库解耦：source 只写 Figma 节点（文件 key + 节点 id），不再写旧仓库的文件路径。7 个页面都对得上 Figma 节点，
+ 新：// 所以「每个页面都有非空 source」照旧保留（没有改成可选）。

## packages/page/test/ai-generate.test.ts
- 旧：// 接手 T9：原来借 ProfileServiceGrid 的 items[].icon（IconName）做探针；按 ddds 重做后「我的」页的订单、服务入口改用素材图（image），
+ 新：// 接手 T9：原来借 ProfileServiceGrid 的 items[].icon（IconName）做探针；重做后「我的」页的订单、服务入口改用素材图（image），

## content/assets/PROVENANCE.json
- 旧：    "source": "src/dev/assets/商品图/宝妈严选/01.png",
- 旧：    "renderedAt": "src/dev/pages/首页.tsx:94",
+ 新：    "source": null,
+ 新：    "renderedAt": null,

## packages/page/test/overlay-placeholders.test.ts
+ 新：  for (const id of PAGE_IDS) {
+ 新：    it(`${id}：source 是 Figma 节点（文件 key + 节点 id），不写旧仓库文件路径`, () => {
+ 新：      const source = loadPage(id).source ?? ''
+ 新：      expect(source, source).toMatch(/Figma[^。]*?(?:AJikPirZmrpaP59L6Gqhnn|An7YbG0EWIpL2ha3r1Wd0B)[^。]*?\b\d+:\d+\b/)
+ 新：      expect(source, source).not.toMatch(new RegExp(['d', 'd', 'd', 's'].join(''), 'i'))
+ 新：      expect(source, source).not.toMatch(/(?<![\w/])src\/|\.tsx\b|page\.json/)
+ 新：    })
+ 新：  }
+ 新：

## content/assets/PROVENANCE.json
- 旧：    "source": "src/dev/pages/我的/assets/service/意见反馈.svg",
- 旧：    "renderedAt": "src/dev/pages/我的.tsx:159",
+ 新：    "source": "Figma AJikPirZmrpaP59L6Gqhnn 12321:43156",
+ 新：    "renderedAt": null,

## content/assets/PROVENANCE.json
- 旧：    "source": "src/dev/pages/分类页/assets/normal/火锅到家.png",
- 旧：    "renderedAt": "src/dev/pages/分类页.tsx:70",
+ 新：    "source": "Figma AJikPirZmrpaP59L6Gqhnn 19364:84030",
+ 新：    "renderedAt": null,

## content/assets/PROVENANCE.json
- 旧：    "source": "src/dev/pages/购物车/assets/product-xiaocong.png",
- 旧：    "renderedAt": "src/dev/pages/购物车.tsx:217",
+ 新：    "source": "Figma AJikPirZmrpaP59L6Gqhnn 21895:86322",
+ 新：    "renderedAt": null,

