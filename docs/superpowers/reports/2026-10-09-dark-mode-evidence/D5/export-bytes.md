# D5 导出体积

测法：动手前在 D4 的最后一个提交 87c69d51 上跑一次 `pnpm export`（产物复制到 scratchpad），D5 全部改完（2fa48c9b 之后，isolation 只在暗黑模式下加）再跑一次，逐页比字节。
预算 2.2 MB = 2,306,867 字节（`apps/export/scripts/export.ts` 的 MAX_BYTES）。

| 页面 | D5 之前 | D5 之后 | 变化 | 删掉没用到的变量声明 | D5 新增（不删时） | 余量 |
|---|---|---|---|---|---|---|
| home.html | 2,284,360 | 2,284,424 | +64 | 28 个，1,249 字节 | +1,313 | 22,443 字节 |
| category.html | 1,592,885 | 1,592,635 | -250 | 29 个，1,564 字节 | +1,314 | 714,232 字节 |
| profile.html | 1,090,520 | 1,090,270 | -250 | 29 个，1,564 字节 | +1,314 | 1,216,597 字节 |
| cart.html | 899,469 | 899,461 | -8 | 29 个，1,322 字节 | +1,314 | 1,407,406 字节 |
| product-detail.html | 1,153,202 | 1,152,952 | -250 | 29 个，1,564 字节 | +1,314 | 1,153,915 字节 |
| order-detail.html | 938,239 | 937,989 | -250 | 29 个，1,564 字节 | +1,314 | 1,368,878 字节 |
| checkout.html | 646,104 | 645,854 | -250 | 29 个，1,564 字节 | +1,314 | 1,661,013 字节 |

D5 新增的内容（不删变量时每页约 1.3 KB）：查看器的「主题」下拉与写 data-theme 的脚本、viewer.css 的 color-scheme 与只在暗黑模式下的 isolation 规则、
vars/values 里新的 docs.color.preview-canvas（每页都带着整份 vars 映射）、tokens.css 文档站深色块的一行。只内联用到的变量（scripts/css-variables.ts）每页删掉 28–29 个声明，
比新增的略多，所以除首页外每页比 D5 之前小 250 字节（cart 小 8 字节），首页大 64 字节。

## 删掉的是什么

主要是 antd-mobile 的 --adm-* 颜色、字号、圆角里没被引用的那些，加上本页没有用到的 --ddmc-dark-blend（只有叮咚特色楼层的行内样式用它）。
以 D5 之前的 checkout 产物为例，同一个函数删掉 27 个：--adm-border-color、--adm-color-*（14 个）、--adm-font-size-*（8 个）、--adm-radius-l/m/s、--ddmc-dark-blend。
每页的 JS 都带着整份 vars 映射（795 个 var(--x) 字符串，约 25.6 KB，含文档站 docs.* 83 个），按「产物里出现的」收集，这些变量全算用到——
所以 --docs-* 的 105 条声明（5,498 字节）仍在每一页里。再省要让 vars 能按属性摇树（或把 app 层的 docs.* 从组件用的 vars 里拆出去），超出 D5 范围。

## 浅色外观：导出页手机框截图与 D5 之前逐像素比较

同一个 Playwright Chromium，1280×1000 视口，等字体与图片加载完，对 [data-ddmc-device] 截图，逐个通道值比较（D5 之前的产物 vs D5 之后）：

```
light cart: 390x844 不同的通道值 0
light category: 390x844 不同的通道值 0
light checkout: 390x844 不同的通道值 0
light home: 390x844 不同的通道值 0
light order-detail: 390x844 不同的通道值 0
light product-detail: 390x844 不同的通道值 0
light profile: 390x844 不同的通道值 0
dark cart: 390x844 不同的通道值 0
dark category: 390x844 不同的通道值 0
dark checkout: 390x844 不同的通道值 4910
dark home: 390x844 不同的通道值 0
dark order-detail: 390x844 不同的通道值 0
dark product-detail: 390x844 不同的通道值 0
dark profile: 390x844 不同的通道值 0
```

浅色 7 页逐像素相同。暗色只有 checkout 不同：手机框在暗黑模式下多了 isolation: isolate，「立即支付」按钮一带的抗锯齿变了（4,910 个通道值）。
最初 isolation 两个主题都加，浅色 checkout 同一处也差 5,942 个通道值（单独去掉这条规则后逐像素相同；单独对 D5 之前的产物只做删变量也逐像素相同），
所以改成只在蒙层显示时加。
