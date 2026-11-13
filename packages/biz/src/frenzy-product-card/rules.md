# 新版疯抢商卡（FrenzyProductCard）使用规则

## 组件状态：draft

负责人：姚映映（疯抢页面整理）；公共业务组件由 CODEOWNERS 指定的刘家园审核。

已实现秒杀小卡、疯抢列表卡、动态商品数据与购买回调。转 stable 前还需要确认：夜间颜色与营销 SVG 的深色方案；未开始、已提醒和结束态；本次已补优惠信息、图片底部标签和售罄/加购状态。当前不将这些未核对状态伪装成可用变体。不包含库存判断、订单或提醒接口。

## 什么时候用

- 疯抢频道秒杀楼层中的上图下文商品：`layout="compact"`。
- 疯抢频道左图右文的商品列表：`layout="list"`。
- 商品图片、标题、售价、原价、标签由业务传入，不在组件里写死真实商品。

## 什么时候不用

- 普通商城卡片继续使用 `ProductCard`。
- 首页今日疯抢继续使用 `TodayFrenzy` / `HomeTodayFrenzy`。
- 只需要旧版浅红底价格标签时使用 `FrenzyPriceTag`，不要用新版商卡冒充标签。

## 设计来源与拆分决策

来源：Figma qnVwwUMzep6qH9JTRcfC4m 3373:32366（秒杀商卡）、Figma qnVwwUMzep6qH9JTRcfC4m 3891:35581（疯抢商卡）。2026-11-10 通过设计上下文核对，限定在用户指定的 13.11 页面范围。

既有 ProductCard 不具备这两种红底购买区、图片信息重叠与频道角标的组合；旧 FrenzyPriceTag 是 16px 标签，与这里的商卡购买区不同。因此新增频道业务卡片，保留公共组件 API 和原展示。

复用基础规范：`OptionalPressable`、`Tag`、CartButton、Badge、Icon、语义文字样式、价格字体、卡片底色与间距圆角。没有复制整套基础组件；没有新增 primitive 或 semantic 变量。

## 参数

| 参数 | 作用 |
| --- | --- |
| layout | compact 秒杀小卡 / list 列表卡，默认 compact |
| image / title / price | 商品主图、标题、售价，必填 |
| originalPrice | 可选划线原价 |
| unit | 列表价格单位，如 /盒 |
| channelLabel | 秒杀图上的频道角标，不传不占位 |
| benefit | 业务传入的优惠说明，不自动推算低价或折扣 |
| tags | 列表营销标签，单行裁切；满折标签使用红底「折」前缀与白底信息框，灰色标签保留完整描边 |
| orderCompleted | 业务确认已完单后置灰价格区；购物车数量角标不代表完单 |
| onPress | 可选查看商品回调，返回 `{ title, price }` |
| onBuyPress | 可选抢购回调，返回 `{ title, price }` |

无回调时入口为不可聚焦的展示元素。图片及标题导航与抢购目标分离，不嵌套按钮。抢购保留原生键盘操作与焦点样式，通过公共 hit-area-min-y 扩展纵向触区；紧凑卡横向不扩展以免覆盖相邻商品。

## 示例

```tsx
import { FrenzyProductCard } from '@ddmc-ds/biz'

<FrenzyProductCard
  image={product.image}
  title={product.title}
  price="15.8"
  originalPrice="18.8"
  channelLabel="频道专享价"
  benefit="近14天低价"
  onBuyPress={handleBuy}
/>
```

文档站提供秒杀、列表、默认、长内容和回调示例。回调示例只计数点击，明确不代表下单成功。

## 实现取值

- 秒杀卡宽 107px，商品信息向上覆盖 28px；列表参考宽 357px、专享主图 118px、常规和售罄主图 120px，作为专属组件变量登记。
- 秒杀价格区设计 33px，按仓库 ≤1px 归并规则复用 `size.32`，差值 -1px。列表价格区直接复用 `size.36`。
- 标题小卡复用 `text.standard.12`（12/14）；列表复用 `text.header.14`（14/16 Medium）；优惠说明复用 `text.standard.11`。
- 频道角标使用专属 10/10 Regular 文字样式；现有语义 10/12 差 2px 超过容差，未硬套。
- 红价、浅红背景、反白文字、卡片底色使用现有语义变量。价格原价透明度等专属取值在 `frenzy-product-card.json` 登记为 provisional。
- 夜间信息渐变无法完整推导，登记为 unresolved；暂保留浅色起点，末色标随卡片语义色变化，未宣称已从夜间设计验收；保持 draft。

## 素材

商品图片只在示例中引用。运行时商品数据由 props 提供；抢字和列表价格区使用设计上下文原始矢量素材，详见 assets/README.md。没有用整页截图替代组件。

## 2026-11-12 补充稿

Figma qnVwwUMzep6qH9JTRcfC4m 4110:30594、4110:133005、4110:133063、4110:133163、4110:133225、4110:133862、4110:133944、4110:134122、4119:134216。列表取消旧版外边距 6px，主图与信息间距 9px，价格区高 45px（含顶部优惠信息）、价格底 36px、购买入口 55px。

priceType=regular/mind/channel，outOfStock 表示全部售罄，campaignStock 只表示活动库存；badge 复用统一徽标数据形状。progress 为受控已抢比例及文案，不推算库存。售罄时没有抢购回调入口；到货提醒和找相似分别对应 onRemindPress、onSimilarPress，不伪造已订阅。活动库存售罄的购买行为等待业务确认，当前作为不可抢购展示。

compactPriceStyle=standard/member 用于省心价楼层，购物车复用 CartButton；frenzy 为秒杀抢购区。多个小卡标签由 tags 提供，按空格组合。静态营销装饰暂无夜间稿，保持 draft。

## 2026-11-12 视觉与交互修正

频道商卡图片使用卡片白底，频道购物车按钮为价格红；秒杀商卡标题固定两行、标签保留一行、价格区固定 32px，无标签不再挤压价格位置。列表购买区补齐红色外边框；库存进度底复用错误描边色，灰色标签复用 11px/14px 标准字体、三级文字及灰色描边。秒杀模块底层使用原始渐变切图，省心价保留已核对的双层暖色渐变。

文档站加购在独立的本地示例购物车中记录数量后显示「加购成功」。商卡频道限购示例按 Figma qnVwwUMzep6qH9JTRcfC4m 4024:117838、4024:119542 展示首次限购及超优惠件数提示；超出优惠件数仍入车并记录非专享价计价方式，不伪造实际非专享金额。组件本身仍由可选 onBuyPress / buyPress 交给业务执行；真实接入时须在接口成功后调用公共 showToast，限购数量与营销提示以服务端返回为准。未接业务时不会自行冒充下单。

## 标签、标题与完单状态修正

列表标题最多两行，超过两行截断，购买区仍固定在卡片底部。标签不伸缩，灰色标签调整纵向内边距，避免 16px 容器裁掉上下描边；满折标签按 Figma qnVwwUMzep6qH9JTRcfC4m 4110:133163、4110:133063 复用现有营销描边与语义颜色。秒杀默认与长标题示例均补上营销标签。

badge 只表示购物车数量，已有库存且已加购保持正常颜色；orderCompleted 单独表示业务确认完单，价格区再置灰，售罄独立判断。列表红色价格底改为代码绘制渐变，移除外框和叠加描边，抢字与闪电仍使用原始 list-buy.svg 切图，避免双重圆角边缘。上节所述补齐外框的实现已由此替代。

## 2026-11-13 两种 1×1 列表商卡与低价图标

Figma qnVwwUMzep6qH9JTRcfC4m 4172:273619、4172:273678 经设计上下文与截图核对：listStyle=card 为四周留白的卡片商卡，外侧上/下/左 3px、右 9px，商品图 120px，信息上下 6px；listStyle=flush 为通栏商卡，无外侧留白，保留专享图 118px 与图文间距 9px。默认 flush 兼容已有使用，只在 layout=list 时生效。

Figma qnVwwUMzep6qH9JTRcfC4m 4110:30734 的近14天低价为 8×12px 低价图标、1px 图文间距、11/14 文字；复用 ProductCard 的同款原始素材。compact 优惠行与 list 标签均识别业务传入的「近 X 天低价」文案并展示图标，不自动计算天数。
