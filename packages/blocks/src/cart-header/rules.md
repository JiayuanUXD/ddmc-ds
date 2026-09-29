# 购物车头部提示（CartHeader）设计与实现规范

## 1. 结构与排版
- 顶部展示当前站点名称与配送时效说明，支持点击切换/查看站点。
- 下方胶囊容器提供免运费门槛进度，提示还需凑单金额，未满足时展示「去凑单」快捷入口。

## 2. 变量约束
- 容器背景使用 `vars.color.bg.card` 与 `vars.color.bg.brandSubtle`。
- 文本使用语义化排版类：`type-header-16 text-primary`、`type-header-14 text-brand`、`type-standard-11 text-secondary`。
- 尺寸与间距均使用 `vars.space` 系列变量，严格禁止硬编码。
