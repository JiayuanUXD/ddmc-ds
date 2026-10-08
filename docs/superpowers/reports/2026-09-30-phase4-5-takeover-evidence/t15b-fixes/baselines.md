# 整修 A 截图基准变化（P5）

做法：改实现后先不带 `-u` 跑全套，确认失败只来自下面这些预期的示例；再用 `-t "<示例名>" -u` 只更新这些；每张新图都用 Read 打开、与旧图对照看过。失败截图（`*-1.png`）跑完即删。

## ui（第 2 项：描边按钮热区）

| 基准 | 变化原因 | 看图结论 |
|---|---|---|
| `packages/ui/test/browser/__screenshots__/components.test.tsx/button-secondary-large-chromium-darwin.png` | secondary 的 0.5px 绿描边由 CSS border 改为内侧阴影：1 倍屏上描边由取整后的 1px 变回 0.5px，按钮少 2px 宽 | 真实视觉变化：「取消」描边变细、按钮略窄，文字与圆角不变（diff 265 像素） |
| `…/button-secondary-medium-chromium-darwin.png` | 同上 | 真实视觉变化：「换一批」描边变细、按钮略窄（diff 240 像素） |
| `…/stepper-small-default-chromium-darwin.png` | small 三格描边由 border 改为内侧阴影，中间数字格少两条 border 宽 | 真实视觉变化：分段描边变细、整体略窄，「− 5 +」位置不变（diff 50 像素） |
| `…/stepper-small-min-reached-chromium-darwin.png` | 同上 | 同上（diff 44 像素），减号置灰不变 |
| `…/stepper-small-max-reached-chromium-darwin.png` | 同上 | 同上（diff 72 像素），加号置灰不变 |
| `…/stepper-small-disabled-chromium-darwin.png` | 同上 | 同上（diff 50 像素），整体置灰不变 |
| `packages/blocks/test/browser/__screenshots__/blocks.test.tsx/promo-activities-default-chromium-darwin.png` | 楼层里的「查看全部」是 ui Button secondary，随上面的改动描边变细 | 真实视觉变化：只有「查看全部」描边变细，其余不变（diff 101 像素） |
