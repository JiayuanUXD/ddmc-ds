# 导出每页字节（pnpm export；D4 之前 = 提交 24b8587b 的产物，D4 之后 = 本次改动）

预算 2.2 MiB = 2,306,867 字节（2253 KB）。D4 之前的数字是 dist-html 里 D3 最后一次导出留下的文件（2026-10-09 23:58，与 D3 报告 export-bytes.md 的「D3 之后」逐页相同；D4 的第一个提交 7797777e 只改测试、说明文字与治理文件，不进导出）；D4 之后是改完重建 tokens 产物后跑的 pnpm export。

| 页面 | D4 之前 | D4 之后 | 变化 | 余量（D4 之后） |
|---|---|---|---|---|
| cart.html | 896,140 | 899,414 | +3,274 | 1,407,453 字节（1374 KB） |
| category.html | 1,589,556 | 1,592,830 | +3,274 | 714,037 字节（697 KB） |
| checkout.html | 643,095 | 646,057 | +2,962 | 1,660,810 字节（1621 KB） |
| home.html | 2,280,951 | 2,284,305 | +3,354 | 22,562 字节（22 KB） |
| order-detail.html | 935,131 | 938,184 | +3,053 | 1,368,683 字节（1336 KB） |
| product-detail.html | 1,149,995 | 1,153,155 | +3,160 | 1,153,712 字节（1126 KB） |
| profile.html | 1,087,032 | 1,090,465 | +3,433 | 1,216,402 字节（1187 KB） |

每页多 2,962–3,433 字节：tokens.css 多 5 个颜色类组件值与 1 个尺寸（tab-bar.bg、keyboard.key-bg、coupon-card.member-use-text、product-summary.spec-avatar-icon-color、tag.bg-neutral-subtle 进 :root，夜间变了的进深色块、跟随系统块、显式浅色块），
9 个组件值改了夜间取值（深色块、跟随系统块、显式浅色块各多或改一行），ui 的 dark-only.css 多两个开关与 .ddmc-light-only、styles.css 多主题根节点的文字色一条，
以及 TintedImg、LayerImg 的 tint 与各楼层多出的单色图层脚本。切图地址只引用一次（原切图与单色图层共用同一个导入），没有新增图片资源。
首页余量 25,916 → 22,562 字节（22 KB）。

## pnpm export 的输出（D4 之后）

```
  ✅ cart.html  878 KB / 2253 KB（余量 1374 KB）
     JS 561 KB · CSS 86 KB · 图片 230 KB（3 张）· 其它 0 KB · 图标 5 个
  ✅ category.html  1555 KB / 2253 KB（余量 697 KB）
     JS 618 KB · CSS 89 KB · 图片 849 KB（31 张）· 其它 0 KB · 图标 5 个
  ✅ checkout.html  631 KB / 2253 KB（余量 1622 KB）
     JS 530 KB · CSS 89 KB · 图片 12 KB（5 张）· 其它 0 KB · 图标 9 个
  ✅ home.html  2231 KB / 2253 KB（余量 22 KB）
     JS 664 KB · CSS 86 KB · 图片 1480 KB（30 张）· 其它 0 KB · 图标 7 个
  ✅ order-detail.html  916 KB / 2253 KB（余量 1337 KB）
     JS 528 KB · CSS 89 KB · 图片 299 KB（14 张）· 其它 0 KB · 图标 9 个
  ✅ product-detail.html  1126 KB / 2253 KB（余量 1127 KB）
     JS 663 KB · CSS 89 KB · 图片 374 KB（13 张）· 其它 0 KB · 图标 17 个
  ✅ profile.html  1065 KB / 2253 KB（余量 1188 KB）
     JS 694 KB · CSS 89 KB · 图片 282 KB（9 张）· 其它 0 KB · 图标 2 个
✅ 导出完成
```
