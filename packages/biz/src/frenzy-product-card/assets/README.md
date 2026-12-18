# 疯抢商卡素材

来源：Figma qnVwwUMzep6qH9JTRcfC4m 3373:32366、3891:35581，2026-11-10 get_design_context 返回的原始素材。商用授权沿用项目设计素材归属；未从外部图库引入。

- berries.jpg：3373:32366 商品图片，仅示例使用，由原 PNG 经仓库 images:optimize 转 JPEG。
- sandwich.png：3891:35581 商品透明图片，仅示例使用，保留透明度。
- compact-buy.svg：3373:32380 抢按钮（原始矢量，含字形）。
- list-buy.svg：3891:35600 抢按钮（原始矢量，含字形）。
- list-price-bg.svg：3891:35598 列表价格底图，仅背景，不含动态价格。

低价装饰复用相邻 ProductCard 的 tag-low-price-icon.svg。SVG 作为营销图形由 img 使用，不向公共图标库新增不匹配的近似图标。深色资产方案尚待审核，组件为 draft。


2026-11-12 补充（均由本次 get_design_context 返回；SVG 保持原文件）：
- vegetable.png、grapes.png、plums.png、toast.png：4110:133005、4110:133063、4110:133163、4110:133225 示例主图。
- bread.jpg、milk.png：4110:31139 省心价楼层的示例主图；面包经 images:optimize 转 JPEG。
- list-buy.svg、list-price-bg.svg、exclusive-price-bg.svg：4110:133163、4110:133063 的价格背景和抢按钮，动态价格用文本渲染。
- channel-footer.svg、channel-footer-wide.svg：4110:133063、4119:134216 图片底部专享价标签。
- mind-footer.svg、mind-footer-corner.svg、mind-price-glyph.svg：4110:133005 图片底部省心价标签分层；坐标见 ../layers.ts。
- member-leaf.svg：4110:31139 的会员价叶片字形。

2026-11-12 按用户反馈：list-price-bg.svg、exclusive-price-bg.svg 不再用于渲染，红色价格底改由 frenzy-product-card.list-price-gradient 绘制；list-buy.svg 继续作为原始抢字、闪电与浅黄底装饰切图，不另叠加边框。


2026-11-17 补充（Figma qnVwwUMzep6qH9JTRcfC4m，get_design_context 原始 SVG，未改写）：
- progress-track.svg：4030:151950 有货进度底；填充按原稿用代码绘制，以保持动态比例下的圆角半径。
- compact-sold-out.svg：4164:272370 泳道商卡全部售罄图片蒙层；「抢光了」仍用代码文字展示。
