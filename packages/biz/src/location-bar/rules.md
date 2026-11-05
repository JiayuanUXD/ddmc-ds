# 定位与配送地址（LocationBar）

业务组件，统一导入 `@ddmc-ds/biz`。首页定位设计参考 Figma AJikPirZmrpaP59L6Gqhnn 22716:7743；购物车款依据用户 2026-11-05 提供的截图及现有 CartHeader 的 12px/14px 深色文字取值，不新增未经核对的 Figma 出处。

## 样式选择

- `variant="home"`（默认）：定位图标、地址、可选站点胶囊、下拉箭头，反白，放在深色头图上。
- `variant="cart"`：配送至前缀、地址、右箭头，深色文字，放在浅色背景上。

## 边界与交互

仅负责地址展示与 onAddressPress。福利装饰与消息按钮由 HomeHeader 组合，购物车标题及其他操作由 CartHeader 组合。长地址单行省略，完整内容保留供辅助技术朗读；站点和方向图标不挤压。没有回调时不可交互，提供回调时为原生按钮并扩展纵向触控热区。

## 参数

address 必填，site 仅首页可选，addressPrefixLabel 可覆盖默认前缀。默认首页前缀仅供朗读，购物车前缀可见。
