// P3-R20：「追加商品」胶囊里两张切图的位置写成相对容器的百分比，不登记成逐层设计变量（接手 T11）。
// 出处 Figma AJikPirZmrpaP59L6Gqhnn「订单操作」10204:23480 的「追单按钮」25929:24272（帧实例 I25708:176003;25929:24272，帧里隐藏）。
// 换算：像素 ÷ 容器边长 × 100，四舍五入到 4 位小数。
import addItemsGoods from './add-items-goods.png'
import freeDeliveryBadge from './free-delivery-badge.png'

/** 商品切图「btn切图」25929:24274：30×30 的框里，可见内容（Mask group 25929:24277）27×30 在 0,0——上 0、右 3/30、下 0、左 0。
 * 切图 I25708-176003-25929-24274.png 由 T10 用 /v1/images 导出（scale 3，81×90），逐字节搬运。 */
export const ADD_ITEMS_GOODS_LAYER = { src: addItemsGoods, inset: '0% 10% 0% 0%' }

/** 「免配送费」角标 Group 9150 25929:24295：51×26，相对 99×30 的胶囊「追加商品」25929:24273 在 48,-10——
 * 上 −10/30、右 (99−48−51)/99、下 (30−(−10+26))/30、左 48/99。切图 I25708-176003-25929-24295.png（scale 3，153×78），逐字节搬运。 */
export const FREE_DELIVERY_BADGE_LAYER = { src: freeDeliveryBadge, inset: '-33.3333% 0% 46.6667% 48.4848%' }
