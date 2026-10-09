# D3 用到的 Figma 节点（文件「暗黑模式」J8ggVhfJYKHceGctw21hOo）

2026-10-09 用 Figma REST API 逐个重新读过（令牌只经环境变量从工作树 .env.local 读，只发往 api.figma.com，没有打印、记录、提交）。
下表的取值是这次读出的原始值；17 个新节点登记进 tools/structure/test/fixtures/figma-verified-nodes.json（basis=figma-api），
其余（7256:28010、7768:8135、7768:8360、2102:33453、2315:25779、1119:29244、514:43092、3767:43131、3767:43134）D1、D2 已登记。

| 节点 | 类型 | 名称 | 读出的填充 | 用途 |
|---|---|---|---|---|
| 7768:8352 | RECTANGLE | Rectangle | #000000 60% | 色板对比「页面背景图蒙层」夜间色块：color.overlay.image-dim、neutral.1000-a60 |
| 7768:8368 | RECTANGLE | Rectangle | #000000 16% | 色板对比「全局遮罩」夜间色块：color.overlay.night-dim、neutral.1000-a16 |
| 7768:8360 | RECTANGLE | Rectangle | #000000 0% | 色板对比「商品图片蒙层」夜间色块（0%）：内容图片不压暗 |
| 2102:33468 | RECTANGLE | 全局遮罩 | #000000 16% | 分类页夜间帧 2102:33254 的全局遮罩（最后一个图层）：night-dim、z.night-dim |
| 1119:36097 | RECTANGLE | 蒙版 | #000000 60% | 首页-旧版夜间帧「背景图」上的蒙版：image-dim |
| 1145:32451 | RECTANGLE | 全局遮罩 | #000000 16% | 首页-新版夜间帧的全局遮罩：night-dim |
| 8166:44827 | RECTANGLE | 全局遮罩 | #000000 0% | 首页-旧版白天帧的全局遮罩（同一个变量，白天 0%） |
| 8166:44225 | RECTANGLE | 蒙版 | #000000 0% | 首页-旧版白天帧「背景图」上的蒙版（同一个变量，白天 0%） |
| 1119:32134 | RECTANGLE | Rectangle 34624153 | #000000 0% | 首页 banner 上的蒙层，绑定商品图片蒙层变量（夜间 0%）：banner 不压暗 |
| 6105:5784 | RECTANGLE | 提单页背景 | #000000 54% | 提单页夜间帧渐变页头上的黑色 54%：image-dim 夜间说明（压暗不统一） |
| 1017:13768 | RECTANGLE | 底 | 渐变 LINEAR + #000000 70% | 商详绿卡栏的底（渐变 + 70% 黑）：image-dim 夜间说明（压暗不统一） |
| 2102:33452 | RECTANGLE | mask | #000000 100%（图层不透明度 0.60） | 分类页夜间帧底部弹框的遮罩（图层不透明度 0.6）：z.night-dim 说明 |
| 2102:33438 | RECTANGLE | Rectangle 247 | #F9F9F9 100% | 分类页夜间帧底部导航里的横条 #F9F9F9：home-indicator.bar-color 反向证据 |
| 1119:30010 | RECTANGLE | Rectangle 247 | #F9F9F9 100% | 首页-新版夜间帧底部导航里的横条 #F9F9F9：同上 |
| 3210:6822 | FRAME | product_detail_comment_like@2x 1 | （无） | 商详切图「点赞后」图标（橙色渐变 + 镂空）：like-filled 处理理由 |
| 3210:6761 | INSTANCE | Like | （无） | 商详评价区点赞图标，夜间描边 #F9F9F9：Icon currentColor 测试 |
| 2315:25787 | INSTANCE | Status Bar | #0A0A0A 100% | 通用设置（深色模式）的状态栏，时间与图标 #F9F9F9：StatusBar 测试 |
| 2102:33453 | FRAME | 底部弹框 | #2D2D2D 100% | 分类页夜间帧的底部弹框（面板底 #2D2D2D）：z.night-dim 说明 |

## 分类页打开底部弹框的夜间帧 2102:33254（图层自下而上，深度 2）

```
2102:33254 FRAME「分类页」 4091,2768 375x812 fill #FFFFFF
  2102:33255 RECTANGLE「bg」 4091,2768 375x208 fill LINEAR(#E1FCEC 0,#FFE9ED 1) + #000000@0.8
  2102:33256 INSTANCE「Status Bar / iPhone X (or newer)」 4091,2768 375x44 vars fills
  2102:33257 GROUP「内容模块」 4091,2923 375x657
  2102:33370 GROUP「选中icon」 4241,2917 19x6
  2102:33376 FRAME「Frame 71」 4098,2849 732x65
  2102:33413 GROUP「Object」 4423,2849 21x65
  2102:33417 FRAME「编组 17」 4433,2849 37x65
  2102:33422 FRAME「SearchBar」 4091,2807 375x42
  2102:33427 RECTANGLE「Rectangle 34624149」 4190,3194 79x78 fill #000000@0 vars fills
  2102:33428 RECTANGLE「Rectangle 34624150」 4282,3194 79x78 fill #000000@0 vars fills
  2102:33429 RECTANGLE「Rectangle 34624151」 4372,3194 79x78 fill #000000@0 vars fills
  2102:33430 FRAME「numbers」 4175,2778 20x20 fill #FE3838
  2102:33432 FRAME「numbers」 4098,2836 20x20 fill #009BFF
  2102:33434 FRAME「numbers」 4185,3184 20x20 fill #009BFF
  2102:33436 GROUP「底部导航」 4091,3498 375x82
  2102:33452 RECTANGLE「mask」 4091,2768 375x812 fill #000000 opacity 0.6
  2102:33453 FRAME「底部弹框」 4091,3035 375x545 fill #2D2D2D vars fills
  2102:33468 RECTANGLE「全局遮罩」 4092,2768 375x812 fill #000000@0.16 vars fills
```

全局遮罩 2102:33468 在底部弹框 2102:33453 与遮罩 2102:33452 之上——半屏面板与它的遮罩也被 16% 压暗。弹框遮罩是黑色、图层不透明度 0.6（D1 的 color.overlay.mask 夜间暂取 50%，这是一条新证据，见报告疑虑）；面板底是 #2D2D2D（Sheet 用的卡片底夜间是 #1F1F1F，交 D4）。

## 夜间底部导航 2102:33436（横条与图标）

```
2102:33436 GROUP「底部导航」 4091,3498 375x82
  2102:33437 INSTANCE「bg」 4091,3498 375x82
    I2102:33437;13:1313 RECTANGLE「bg」 4091,3498 375x82 fill #1F1F1F stroke #2D2D2D vars fills,strokes
  2102:33438 RECTANGLE「Rectangle 247」 4212,3567 134x5 fill #F9F9F9 vars fills
  2102:33439 FRAME「导航icon」 4103,3505 50x41
    2102:33440 INSTANCE「Hide/首页」 4113,3505 30x30
      I2102:33440;2373:6573 VECTOR「矩形备份」 HIDDEN 4122,3512 16x18 fill LINEAR(#7AEE92 0,#33BA5D 1)
      I2102:33440;2373:6574 BOOLEAN_OPERATION「首页」 4118,3509 21x21 fill #F9F9F9 vars fills
        I2102:33440;2373:6575 VECTOR「路径-37」 4128,3522 0x8 stroke #1A1A1A
        I2102:33440;2373:6576 VECTOR「Rectangle 2201」 4119,3509 19x20 stroke #FF0000@0.27
    2102:33441 TEXT「首页」 4103,3535 50x11 fill #999999 「首页」 vars fills
  2102:33442 FRAME「导航icon」 4178,3505 50x41
    2102:33443 FRAME「icon自适应」 4178,3505 50x30
      2102:33444 INSTANCE「Hide/分类」 4188,3505 30x30
        I2102:33444;7432:23783 VECTOR「矩形」 4197,3514 17x17 fill LINEAR(#7AEE92 0,#33BA5D 1)
        I2102:33444;7432:23784 GROUP「编组」 4192,3509 22x21
          I2102:33444;7432:23785 RECTANGLE「矩形」 4192,3509 10x10 stroke #F9F9F9 vars strokes
          I2102:33444;7432:23786 RECTANGLE「矩形备份 5」 4192,3520 10x10 stroke #F9F9F9 vars strokes
          I2102:33444;7432:23787 RECTANGLE「矩形备份 3」 4203,3509 10x10 stroke #F9F9F9 vars strokes
          I2102:33444;7432:23788 ELLIPSE「椭圆形」 4203,3520 10x10 stroke #F9F9F9 vars strokes
          I2102:33444;7432:23789 VECTOR「矩形」 4211,3528 3x3 fill #F9F9F9 vars fills
    2102:33445 TEXT「分类」 4178,3535 50x11 fill #00B740 「分类」 vars fills
  2102:33446 FRAME「导航icon」 4253,3505 50x41
    2102:33447 FRAME「icon自适应」 4253,3505 50x30
      2102:33448 INSTANCE「Component 1」 4263,3505 30x30
        I2102:33448;952:38400 FRAME「资源 4」 4263,3503 30x30
          I2102:33448;952:38401 GROUP「Group 1312321343」 4267,3507 25x24
            I2102:33448;952:38402 GROUP「Group 1312321342」 4267,3509 22x22
              I2102:33448;952:38403 VECTOR「Ellipse 142」 4267,3509 22x22 stroke #F9F9F9 vars strokes
              I2102:33448;952:38404 GROUP「Group 1312321344」 4276,3516 8x5
                I2102:33448;952:38405 VECTOR「Rectangle 34624150」 4276,3516 3x5 fill #F9F9F9 vars fills
                I2102:33448;952:38406 VECTOR「Rectangle 34624151」 4282,3516 3x5 fill #F9F9F9 vars fills
            I2102:33448;952:38491 VECTOR「Star 3」 4284,3507 8x8 fill #F9F9F9 vars fills
    2102:33449 TEXT「AI」 4253,3535 50x11 fill #999999 「AI」 vars fills
  2102:33450 INSTANCE「导航icon」 4328,3505 50x41
    I2102:33450;2:4925 FRAME「icon自适应」 4328,3505 50x30
      I2102:33450;2:4926 GROUP「Group 50」 4338,3505 30x30
        I2102:33450;2:4927 RECTANGLE「Rectangle 248」 4338,3505 30x30 fill #FFFFFF@0
        I2102:33450;2:4928 BOOLEAN_OPERATION「Union」 4341,3509 24x21 fill #F9F9F9 vars fills
          I2102:33450;2:4929 VECTOR「形状结合」 4343,3512 22x15 fill #333333
          I2102:33450;2:4930 VECTOR「路径」 4342,3510 3x9 stroke #333333
          I2102:33450;2:4931 VECTOR「形状结合」 4347,3524 6x6 fill #333333
          I2102:33450;2:4932 VECTOR「形状结合备份-4」 4354,3524 6x6 fill #333333
    I2102:33450;2:4933 TEXT「购物车」 4328,3535 50x11 fill #999999 「购物车」 vars fills
  2102:33451 INSTANCE「导航icon」 4404,3505 50x41
    I2102:33451;2:4935 FRAME「icon自适应」 4404,3505 50x30
      I2102:33451;2:4936 GROUP「Group 50」 4414,3505 30x30
        I2102:33451;2:4937 RECTANGLE「Rectangle 248」 4414,3505 30x30 fill #FFFFFF@0
        I2102:33451;2:4938 BOOLEAN_OPERATION「Union」 4420,3510 18x20 fill #F9F9F9 vars fills
          I2102:33451;2:4939 VECTOR「形状结合备份-2」 4420,3520 16x9 stroke #333333
          I2102:33451;2:4940 VECTOR「形状结合」 4423,3510 11x11 stroke #333333
    I2102:33451;2:4941 TEXT「我的」 4404,3535 50x11 fill #999999 「我的」 vars fills
```

横条 #F9F9F9；未选中图标的描边、填充是 #F9F9F9（绑定变量），选中的分类图标是绿色渐变块 + #F9F9F9 线条——底部导航的图标是图片切图，夜间要换（交 D4）。

## 通用设置（深色模式）2315:25779 的状态栏与横条

```
      2315:25787 INSTANCE「Status Bar」 2346,1237 375x44 fill #0A0A0A
        I2315:25787;2475:4769 GROUP「Left Side」 2371,1251 54x21
          I2315:25787;2475:4770 INSTANCE「_StatusBar-time」 2371,1251 54x21
            I2315:25787;2475:4770;839:7108 TEXT「✏️ Time」 2371,1252 54x20 fill #F9F9F9 「9:41」 vars fills
        I2315:25787;2475:4771 GROUP「Right Side」 2620,1256 77x13
          I2315:25787;2475:4772 INSTANCE「_StatusBar-battery」 2670,1256 27x13
            I2315:25787;2475:4772;1092:5686 VECTOR「Outline」 2670,1256 25x13 stroke #F9F9F9 opacity 0.35 vars strokes
            I2315:25787;2475:4772;1092:5687 VECTOR「Battery End」 2696,1261 1x4 fill #F9F9F9 opacity 0.4 vars fills
            I2315:25787;2475:4772;1092:5688 VECTOR「Fill」 2672,1258 15x9 fill #F9F9F9 vars fills
          I2315:25787;2475:4773 BOOLEAN_OPERATION「Wifi」 2646,1257 17x12 fill #F9F9F9 vars fills
            I2315:25787;2475:4774 VECTOR「Wifi-path」 2646,1257 17x5 fill #DADADA
            I2315:25787;2475:4775 VECTOR「Wifi-path」 2649,1261 11x4 fill #DADADA
            I2315:25787;2475:4776 VECTOR「Wifi-path」 2652,1265 5x4 fill #DADADA
          I2315:25787;2475:4777 VECTOR「Icon / Mobile Signal」 2620,1257 18x12 fill #F9F9F9 vars fills
    2315:25788 FRAME「Frame 42276」 2346,1334 375x161
  2315:25800 INSTANCE「Home Indicator」 2346,2015 375x34
    I2315:25800;248:73403 RECTANGLE「Home Indicator」 2467,2036 134x5 fill #F9F9F9 vars fills
  2315:25989 RECTANGLE「全局遮罩」 2346,1237 375x812 fill #000000@0.16 vars fills
```
