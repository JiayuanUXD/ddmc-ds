# 购物车葱蒜提示条

## 组件状态：draft

来源Figma fucM4mOhsEJgHxHLEqcnhd 8443:46683，六态已逐节点读取。尚待全场景、夜间与设计负责人验收。

## 组合与业务边界

复用基础Button、Icon、OptionalPressable；mode=choose展示免费领取和不需要，paid展示付费购买提示。options提供实际业务报价，stacked长价时按钮价格/动作分行，组件不推算赠品资格、不默认下单。onSelect({key})、onClose可选，无回调纯展示。源8443:46680与46678的蒜/葱属性名和实际文字互换，示例以可见文字为准并标明来源ID，不按名称猜内容。按钮渐变复用gradient.brand，长按钮宽80、高度由双行14及上下4组成36。浅色边线B8E6C6登记暂定组件值，夜间用已有success-border。
