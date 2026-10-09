# 导出每页字节（pnpm export；D3 之前 = 提交 6717163d 的工作树，D3 之后 = 本次改动，其它相同）

预算 2.2 MiB = 2,306,867 字节（2253 KB）。测法：动手之前先在 6717163d 上跑一次 `pnpm export` 记下每页字节，改完（含 tokens 产物重建）再跑一次，逐页比字节。

| 页面 | D3 之前 | D3 之后 | 变化 | 余量（D3 之后） |
|---|---|---|---|---|
| cart.html | 894281 | 896140 | +1859 | 1410727 字节（1377 KB） |
| category.html | 1587537 | 1589556 | +2019 | 717311 字节（700 KB） |
| checkout.html | 641293 | 643095 | +1802 | 1663772 字节（1624 KB） |
| home.html | 2279092 | 2280951 | +1859 | 25916 字节（25 KB） |
| order-detail.html | 933329 | 935131 | +1802 | 1371736 字节（1339 KB） |
| product-detail.html | 1148193 | 1149995 | +1802 | 1156872 字节（1129 KB） |
| profile.html | 1084955 | 1087032 | +2077 | 1219835 字节（1191 KB） |

每页多 1,802–2,077 字节：tokens.css 多 13 行（两个遮罩、横条颜色各进 :root、深色块、跟随系统块、显式浅色块，z.night-dim 进 :root），
用到的三个工具类（bg-overlay-night-dim、bg-overlay-image-dim、z-night-dim）与 ddmc-dark-only 的开关规则，以及 DeviceProvider、NightDim、ImageDim、HomeIndicator 的脚本。
分类页、「我的」页多一点（分类页头部、我的页头部用了 withImageDim / ImageDim）。首页余量 27,775 → 25,916 字节。

## pnpm export 的输出（D3 之后）

```
  ✅ cart.html  875 KB / 2253 KB（余量 1378 KB）
     JS 560 KB · CSS 85 KB · 图片 230 KB（3 张）· 其它 0 KB · 图标 5 个
  ✅ category.html  1552 KB / 2253 KB（余量 700 KB）
     JS 617 KB · CSS 87 KB · 图片 849 KB（31 张）· 其它 0 KB · 图标 5 个
  ✅ checkout.html  628 KB / 2253 KB（余量 1625 KB）
     JS 529 KB · CSS 87 KB · 图片 12 KB（5 张）· 其它 0 KB · 图标 9 个
  ✅ home.html  2227 KB / 2253 KB（余量 25 KB）
     JS 662 KB · CSS 85 KB · 图片 1480 KB（30 张）· 其它 0 KB · 图标 7 个
  ✅ order-detail.html  913 KB / 2253 KB（余量 1340 KB）
     JS 527 KB · CSS 87 KB · 图片 299 KB（14 张）· 其它 0 KB · 图标 9 个
  ✅ product-detail.html  1123 KB / 2253 KB（余量 1130 KB）
     JS 662 KB · CSS 87 KB · 图片 374 KB（13 张）· 其它 0 KB · 图标 17 个
  ✅ profile.html  1062 KB / 2253 KB（余量 1191 KB）
     JS 692 KB · CSS 87 KB · 图片 282 KB（9 张）· 其它 0 KB · 图标 2 个
✅ 导出完成：/Users/liujiayuan/App/ddmc-ds/.claude/worktrees/dark-mode/dist-html
```
