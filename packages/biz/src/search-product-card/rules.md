# 搜索活动商品

## 组件状态：draft

保持草稿，等待设计负责人视觉与专属配色确认；正式浅深色截图基准在Apple芯片Mac生成并复核后方可提交合并。

## 来源与复用

Figma SqyZjJ4dOJ6cPnzsD5iDFP 12693:5993。复用Price compact（现有14/14px Bold）、CartButton medium、OptionalPressable；按原稿保留84px商品行、54px图片和108px列表图。搜索专属实现独立登记，原有ProductCard默认代码和旧页面体积不变。

## 数据与交互

回调可选、载荷为单个对象。无回调动作不生成可用按钮。图片、关键词与价格由props提供，独立点击目标不嵌套；背景、字体、圆角与间距引用已有语义值或已登记组件值。主题由data-theme与变量驱动，不由组件判断。

## 支付结果专题复用
新增可选promotionLabel，用Tag红色描边14规格展示促销标签；未配置时沿用原orderCount与布局。允许宿主通过style传入已登记变量，调整透明度与卡片高，原有默认样式保持。
