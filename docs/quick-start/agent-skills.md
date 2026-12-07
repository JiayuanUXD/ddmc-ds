# Agent Skills

技能包是一份写给 AI 的操作手册：AI 遇到匹配的需求，会自己读它，再照着做。叮咚设计系统的 Agent Skills 是独立可携带的 **ddapp** 技能包，把一段文字需求变成**可点击、可离线双击打开**的叮咚移动端高保真单文件 HTML 原型。

它把叮咚设计系统的核心设计变量（浅色 + 深色）、`DdmcSans` 价格字体、原生矢量图标、可开关 iPhone 真机外壳、顶部状态 Tab / 主题 / 楼层轮廓工具栏，以及核心业务场景母版打包在技能目录内；接收原型的人只需要浏览器即可体验，不依赖设计系统仓库或网络。

仓库地址：[ddapp](https://git.ddxq.mobi/liujiayuan/ddapp)

## 怎么安装

先拉取 `ddapp` 仓库，再用内置的一键安装脚本安装到常用 AI 工具（支持 Claude Code、Cursor、Codex、WorkBuddy、Trae、Windsurf、Antigravity、Qoder、CodeBuddy、OpenCode、Copilot 等主流工具，会自动命名为 `ddapp`、固化脚本路径并写入版本元数据）：

```bash
git clone git@git.ddxq.mobi:liujiayuan/ddapp.git
cd ddapp

# 查看全部支持的 AI 工具及安装路径
python3 scripts/install_skill.py --list-targets

# 全局安装到指定工具（支持逗号多选）
python3 scripts/install_skill.py --target claude,cursor,codex,workbuddy,trae --global --force

# 或者安装到某个具体项目目录
python3 scripts/install_skill.py --target claude,cursor --project-dir /path/to/your-project
```

也可以手动将仓库中的 `SKILL.md`、`skill.json`、`assets/`、`references/`、`scripts/` 复制到对应 AI 工具的技能目录（目录名须为 `ddapp`），或直接对 AI 说「照这个仓库里 `SKILL.md` 的流程做」。

## 怎么使用

安装好后，直接用自然语言提页面需求，例如：

```text
做一个夏季西瓜节的会场页，要有头图、专场券、限时抢购和双列商品流，能加到购物车凑单。
```

需求清晰时，AI 会先给出页面楼层、状态和关键交互蓝图，再按 `ddapp` 的 5 步标准流程生成原型：

1. **需求解析与场景匹配**：先比对内置的黄金业务场景母版——`home`（首页）、`promo-venue`（会场/大促）、`category`（分类导购）、`search-overlay`（搜索浮层）、`search-result`（搜索结果）、`product-detail`（商品详情）、`cart`（购物车/我常买）、`checkout`（提单/支付成功）、`order-detail`（订单履约）、`profile`（个人中心/优惠券/客服）、`vip-club`（绿卡会员）、`recipe-ai`（灵魂菜谱/AI 饮食管家）。命中已有场景时优先「克隆 + 差量修改」，全新页面则从空白骨架拼装。
2. **查阅内置规范与组件配方**：按技能包内的 `references/01-design-tokens.md`、`02-ui-and-biz-specs.md`、`03-block-and-page-patterns.md` 复用 `DDMC` 组件与变量规范。
3. **生成单文件 HTML 原型**：用脚手架拼装公共底座、场景脚本与按需拉取的内联素材图片，完成数据、楼层、多状态与半屏弹层交互。
4. **交付校验与自查**：运行校验脚本检查零硬编码样式、变量与图标真伪、零远程外链、多状态配置，再人工确认真交互与文案计算一致。
5. **交付说明**：告知单文件 HTML 路径、页面模块结构、顶部工具栏预置的状态 Tab、可点交互以及浅深色 / 真机框切换方式。

## 内置文件与常用脚本

`ddapp` 的核心脚本仅依赖 Python 3 标准库，不需要额外安装第三方依赖：

| 文件 / 目录 | 作用 |
|---|---|
| `SKILL.md` / `skill.json` | 技能主手册（触发场景、5 步流程、自查清单、红线）与平台元信息 |
| `assets/prototype-shell.html` | 公共原型底座（含浅/深色设计变量、价格字体、矢量图标、真机框、顶部状态与主题工具栏及 `window.DDMC` 运行时） |
| `assets/tokens-extra.json` | 长尾细分组件变量库，业务代码引用时由脚手架按需注入 |
| `assets/scenes/` | 覆盖核心链路的黄金场景脚本与 `manifest.json` 索引 |
| `assets/media-catalog.json` / `media-fallback.json` | 腾讯云 COS 图库索引与随包兜底素材；生成时按页面引用自动下载并内联进 HTML |
| `references/01~03` | 设计变量规则、`window.DDMC` 组件写法、页面骨架与楼层配方 |
| `demo-fresh-fruit-prototype.html` | 完整成品示例（时令鲜果专场），双击浏览器打开即可体验 |
| `scripts/new_prototype.py` | 脚手架：拼装底座、黄金场景与按需素材 |
| `scripts/validate_prototype.py` | 交付校验器：检查零硬编码样式、CSS 变量与图标真伪、零外链、状态数等 |
| `scripts/inline_images.py` | 把原型中引用的自定义本地图片压缩并内联为 WebP Base64 |
| `scripts/install_skill.py` / `update_skill.py` | 跨平台安装器与版本升级脚本 |

常用命令示例（在 `ddapp` 仓库或已安装技能目录下运行）：

```bash
# 查看全部黄金场景母版
python3 scripts/new_prototype.py --list-scenes

# 基于会场母版生成原型
python3 scripts/new_prototype.py watermelon-fest --scene promo-venue --title "夏季西瓜节会场"

# 增删素材键后重新补齐并内联素材（断网环境可加 --offline-media）
python3 scripts/new_prototype.py --refresh-media watermelon-fest-prototype.html

# 交付前跑机器校验
python3 scripts/validate_prototype.py watermelon-fest-prototype.html
```

## 几条硬规矩

- **零硬编码样式**：不写死十六进制颜色或随意间距字号，一律走设计变量与排版工具类，保证切深色模式正常。
- **真交互，不是空壳**：加购要改购物车数量、领券要改合计与按钮状态、主流程按钮要能走完面板确认与结果变化，不只弹提示。
- **文案和计算一致**：「已抵扣 / 还差多少」等提示必须根据当前合计和门槛实时算出来。
- **交付文件可离线**：素材在生成阶段按引用内联进 HTML，接收人断网也能双击打开（图库地址可通过 `DDAPP_MEDIA_BASE_URL` 自定义）。

## 检查更新与一键升级

通过 `install_skill.py` 安装的 `ddapp` 会在运行 `new_prototype.py` 时低打扰检查上游是否有新版本（24 小时缓存节流、短超时、断网自动跳过）。也可以手动检查或一键原地升级：

```bash
# 检查已安装的 ddapp 是否有新版本
python3 scripts/update_skill.py --check

# 一键拉取最新代码并原地升级
python3 scripts/update_skill.py
```

如需关闭自动检查，可设置环境变量 `DDAPP_NO_UPDATE_CHECK=1`，或运行 `new_prototype.py` 时加 `--no-update-check`。

## 和设计系统仓库的关系

- **快速出独立高保真 HTML 评审稿**：安装 `ddapp`，在任意 AI 工具里给一段文字需求即可生成离线单文件 HTML，不需要克隆设计系统仓库。
- **在设计系统仓库内维护页面配置**：按仓库内的 `AGENTS.md` 与指南里的[写页面配置](/guides/page-config)修改 `content/pages/` 并运行 `pnpm check:pages`。
- **在外部 React 应用或 Agent 平台里接入正式渲染与校验**：使用公司内部源的 [npm 包](/start/npm)（`@ddmc-ds/sdk`）。
