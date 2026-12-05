# 给 AI 助手的项目规则

本仓库是叮咚移动端设计系统：设计变量 → 基础组件、业务组件 → 楼层与骨架 → 页面，**代码是唯一标准**，再回写 Figma。
参与者主要是设计师，通过 AI 改仓库。分工、流程、谁拍板见 [CONTRIBUTING.md](CONTRIBUTING.md)；本文件是动手时必须遵守的规则。
Claude Code 通过 `CLAUDE.md` 读到本文件，其它工具直接读本文件。

## 和用户交流

- 一律用中文。用户多半是设计师：少用工程术语，说清楚改了什么、在文档站哪一页能看到、哪些截图变了。
- 拿不准的事问用户，不猜；需要设计负责人决定的事不代为决定（见「治理与决定」）。
- 报告结果以命令的实际输出为准：没跑过的不说「通过」，失败了照实说。

## 开工前

新任务开始时先看会话开头的「仓库同步」：WorkBuddy 的 `SessionStart` 钩子已经自动 `git fetch --prune origin`，并在安全时快进到最新，结果会写进上下文（分支、工作区状态、远端 `main` 有没有更新）。工作区有改动或本地有未推送提交时它只报告、不拉取，别擅自丢弃这些改动。用别的工具时先手动跑 `git fetch --prune origin`，落后就 `git merge --ff-only origin/main`。

1. `git status` 看清工作区；不在 `main` 上直接改。从最新的 `main` 拉分支，命名 `<类型>/<名字>-<主题>`，类型取 `feat`、`fix`、`docs`、`chore`，例如 `fix/zhangsan-dialog-dark`。
2. 查 [`.gitlab/CODEOWNERS`](.gitlab/CODEOWNERS)：要改的路径不归当前用户时，先告诉用户，合并请求里 @ 对应负责人。
3. 读要改的东西旁边的说明：组件目录的 `rules.md`、包的 `README.md`、[packages/ui/CONVENTIONS.md](packages/ui/CONVENTIONS.md)（跨组件 API 约定）、[docs/conventions/naming.md](docs/conventions/naming.md)（命名）。

## 仓库地图

| 路径 | 内容 |
|---|---|
| `packages/tokens/src/{primitive,semantic,component,app}/` | 设计变量源文件：原始值、语义值、组件值、文档站等应用层；`*.dark.json` 是夜间取值 |
| `packages/tokens/dist/` | 设计变量生成产物，提交进仓库，只能用 `pnpm tokens:build` 生成，不手改 |
| `packages/ui/src/<kebab>/` | 基础组件 |
| `packages/biz/src/<kebab>/` | 业务组件 |
| `packages/blocks/src/<kebab>/` | 楼层与骨架（页面模板） |
| `packages/page/` | 页面配置的结构定义、校验、渲染与 AI 生成 |
| `content/pages/<id>/page.json` | 21 个页面配置 |
| `.claude/skills/ddmc-prototype/` | 技能包：做高保真页面原型的流程。用户要做、改页面原型时，先读 `.claude/skills/ddmc-prototype/SKILL.md`，照它的步骤做 |
| `apps/docs/` | 文档站；`apps/export/` 单文件 HTML 导出 |
| `docs/guides/` | 指南（文档站「指南」栏目） |
| `docs/quick-start/` | 快速入门文章（文档站「快速入门」栏目，纯 Markdown）；顺序与分组登记在 `apps/docs/src/data/start-order.ts` |
| `governance/` | 治理：普查、待确认项、决定；JSON 只能由治理命令行写 |
| `tools/` | 普查、治理、结构守卫、写死数值检查、门禁脚本 |
| `docs/superpowers/` | 过程记录（方案、计划、验收记录、证据）：除 `README.md` 外都被忽略，不入库；以前的记录在哪里见那份 `README.md` |

## 硬性规则

### 设计变量

- `packages/*/src`、`apps/*/src` 里不写颜色字面量、带单位的长度、样式对象里非 0 的数字、Tailwind 任意值或裸值工具类。`pnpm lint:tokens` 是强制门禁，不加豁免，也不用局部常量绕过。
- 组件只用语义值（`color.text.primary`、`text.body.md`……）或组件值；间距、尺寸、圆角可以用 `space.<n>`、`size.<n>`、`radius.<n>` 阶梯。颜色、字号、行高、字重的原始值不直接用。
- `space.30` 暂作历史兼容保留，覆盖图文详情 1 次普查取值；不作为新布局默认档位。先完成该历史值的归属确认，再考虑删除，覆盖率不下降（用户 2026-11-03 确认）。
- 间距选值（用户 2026-11-03 确认）：新布局的紧凑间隔优先选 3、6、9、12px，容器和区域留白优先选 16、24、32px。已有实现按实际设计取值，不为凑梯度自动改变尺寸；其他已保留档位仍可按明确用途使用。特殊的组件间距登记为组件变量，文档站专属布局登记为 docs.*。公共间距以 space.* 清单为准，不借 size.* 或同名工具类绕过间距选值规则。
- 圆角选值（用户 2026-11-03 确认）：新组件的小圆角优先用 radius.3，中圆角优先用 radius.6，卡片优先用 radius.card（当前 12px）；胶囊和圆形用 radius.full。全圆角只用于固定尺寸、四角一致且半径达到短边一半的造型，普通圆角矩形与非对称圆角按实际设计处理。已有组件的其他有效档位继续保留，不自动改值。radius.30、radius.32 仅作历史兼容保留以维持普查覆盖，不作为新组件默认选项。
- 缺取值时先找已有变量：颜色 ΔE2000 < 2、间距/尺寸/圆角/行高相差 ≤ 1px 就复用（规则在 `tools/figma/snap-rules.json`），并在描述里写明差值；全圆角用 `radius.full`。
- 找不到才登记**组件值**：写进 `packages/tokens/src/component/<kebab>.json`，带中文 `label`、`$description`（写出处与原始取值）、`provisional: true`；夜间取值写进同名的 `.dark.json`。
- **原始值、语义值只有设计负责人批准后才能新增或改值**（影响全部组件）；不经批准只能在合并请求里提议。
- **删变量前先找替代**（设计负责人 2026-10-16 定）：先找一个已有的变量替代它，把所有用到它的地方——设计变量源文件里的别名引用、组件和页面代码（含 `var(--…)` 写法）、文档、测试——都改成替代变量，确认没有残留引用后再删掉它；原变量不用保留，也不留弃用别名。改名同理：新名字就是替代变量。用户要删变量或改名时，先提醒这条规矩。找不到替代变量时先提请设计负责人决定。批量改工具类和 `vars.…` 写法可以借 `pnpm tokens:migrate`（先临时给旧变量标 `deprecated`，见 `packages/tokens/README.md`「弃用」），改完连同旧变量一起删掉。
- **覆盖率不能降**：改了取值或删了变量，跑 `pnpm tokens:coverage` 和改前比，以实际结果核对。某个普查取值因此不再被覆盖时，不靠改回去，而是登记一条例外：在 `tools/governance/src/seeds-phase<n>.ts` 加一条 `kind: 'exception'` 的待确认项，`values` 写这个取值，说明写它已由哪个现有变量替代，再 `pnpm governance seed --phase <n>`；由设计负责人本人接受，贡献者和 AI 不代跑 `resolve`，设计负责人确认接受后覆盖率才回到原数。
- 每次改 `packages/tokens/src` 都要：`pnpm tokens:build` → 提交 `packages/tokens/dist/` → `pnpm governance seed --phase 1` → 提交 `governance/pending/phase-1.json`。漏了会被测试拦下。

### 组件与楼层

- 组件目录的文件：`<Name>.tsx`、`<kebab>.contract.ts`、`<kebab>.meta.ts`（只放 name/version）、`<kebab>.demos.tsx`、`rules.md`、`index.ts`；楼层目录：`<kebab>.contract.ts`、`index.tsx`、`<kebab>.demos.tsx`、`rules.md`。结构测试会检查。
- 契约：每个字段（含嵌套）`.meta({ label })`；枚举值用英文键，中文只作显示名；`states[]`、`variants[]` 与示例同名一一对应。
- 回调一律可选，载荷要么没有、要么恰好一个对象；命名 `onPress`、`on<目标>Press`、`onChange`、`onClose`、`onSelect`（详见 CONVENTIONS.md）；楼层事件名用英文驼峰。
- **新建的组件、楼层一律 `status: 'draft'`**，`rules.md` 里要有 `## 组件状态：draft` 一节，写明为什么是草稿、满足什么条件能转稳定。转为 `stable` 只能由设计负责人批准（条件见 CONTRIBUTING.md）。
- 新楼层要登记：`packages/blocks/src/contracts.ts`、`packages/blocks/src/index.ts`、`packages/blocks/test/` 里的名单与数量、README 的楼层清单；业务组件同样登记到 `packages/biz/src/contracts.ts`、`index.ts`。
- **新业务组件的归属**（设计负责人 2026-12-05 定）：只有一个楼层要用的零件，放在那个楼层的目录里，不放进 `packages/biz`；等第二个楼层要用它，再搬进业务组件层，并在 `packages/biz/README.md`「业务组件的归属」表里加一行（`tools/structure/test/biz-ownership.test.ts` 会核对表和代码一致）。已有的「楼层专用」业务组件不搬。
- 图标一律用 ui 的 `<Icon>`，不写内联 `<svg>`；新增图标后跑 `pnpm --filter @ddmc-ds/ui gen:icons`。图层位置写同目录 `layers.ts` 的百分比 inset，不为图层坐标登记设计变量。
- 示例（`*.demos.tsx`）里不写十六进制颜色，设备宽度取 `vars.layout.screen.width`（参考机型 390×844）。

### 交互

- 没有传回调时渲染成不可交互的元素；触控热区用 `hit-area-min`、`-y`、`-e`、`-s`，相邻目标不重叠；不去掉焦点环；多选用 checkbox 语义。
- 页面的事件绑定不许只弹一个 toast 冒充操作成功。

### 暗黑模式

- 组件只引用 CSS 变量，不判断主题。新组件只用语义颜色或带夜间取值的组件值。
- 分割线用 `border-divider`，外框描边用描边·默认。细节见 [docs/guides/dark-mode.md](docs/guides/dark-mode.md)。
- 灰色描边按钮的外框使用 `color.border.button`（组件值 `button.neutral-border`）：浅色 #CCCCCC，深色引用 `color.neutral.675`（#515151），`darkBasis: "rule"`；它不是分割线。弹窗、半屏面板遮罩浅深色统一为 60% 黑色，`opacity.mask` 为 0.6（设计负责人 2026-10-16 确认）。

### 图片素材

- 体积规则（`tools/structure/src/images.ts`，由 `tools/structure/test/image-assets.test.ts` 把关，页面素材和各包源码里的切图都查）：
  - 单张不超过 500 KB；
  - 照片等没有透明像素的图存 JPEG；PNG 只用于需要透明、或 100 KB 以内的小图；需要透明的大图存 WebP；
  - 宽不超过 1200px（参考机型 390 宽的 3 倍，按 3 倍图导出即可，不要更大）。
- **新增或替换图片后先跑 `pnpm images:optimize <文件或目录>`**：把不合规的图压到合规；扩展名变了的（如 `.png` → `.jpg`）会删掉旧文件，并自动改好 `content/` 下全部 JSON 里的引用（页面配置、模拟数据、来源清单）。命令最后列出的其它还提到旧文件名的地方，逐个改掉，再跑 `pnpm check:pages`。
- 页面素材放 `content/assets/<页面>/`，每张都要被某个页面用到，并在 `content/assets/PROVENANCE.json` 登记出处（Figma 节点）；组件切图放组件目录的 `assets/`。
- 不要为了过检查去改规则数值。确实不能压缩的（如必须和 Figma 导出逐字节一致的切图），在 `image-assets.test.ts` 的 `EXCEPTIONS` 里写明理由并列为待设计负责人决定。

### 截图基准

- 测试视口取 `layout.screen`（390×844），截图像素 1:1。基准图文件名以 `-chromium-darwin.png` 结尾，**只能在 Apple 芯片 Mac 上生成**。
- 只为有意的视觉变化更新基准：`pnpm --filter <包名> exec vitest run --project browser -u <测试文件>`。每张新增或变化的基准都要打开看，在合并请求里逐张说明原因。
- 失败时自动生成的 `*-1.png`、`*-2.png` 不入库（已被忽略）。

### 出处

- 出处只写核对过的 Figma 节点，格式 `Figma <文件 key> <节点 id>`。UI Kits 是 `AJikPirZmrpaP59L6Gqhnn`，组件库是 `An7YbG0EWIpL2ha3r1Wd0B`；已核对的节点清单在 `tools/structure/test/fixtures/figma-verified-nodes.json`，写之前先确认节点在哪个文件。
- 对不上就不写出处，在合并请求里列为待确认。绝不编造核对结论，也不把代码现状写成「设计稿」事实。
- 本仓库与旧的设计系统仓库无关：现行内容不提旧仓库的名字，也不读取它（守卫 `tools/structure/test/independent-repo.test.ts`）。

### 治理与决定

- `governance/` 下的 JSON 只能由治理命令行写（`pnpm governance seed|prune`），不手改。
- **不替设计负责人做决定。** 需要设计负责人决定的（变量取值、例外、预算、命名、转稳定……）写进合并请求的「待设计负责人决定」一节：问题、选项、推荐、决定前先怎么做。
- `pnpm governance resolve` 只有设计负责人本人在场明确要求时才跑；`--by 设计负责人` 只记录设计负责人本人的决定。

### 体积预算

- 每个导出页面不超过 2253 KB（`pnpm export` 超了会失败）；首页离预算只剩十几 KB，给首页加东西前先看体积。
- 文档站首屏的字节预算（`apps/docs/test/build-lazy.test.ts`）不改数字，超了先查是什么混进了首屏。

### 密钥

- `.env.local` 里的 `FIGMA_TOKEN`、`DEEPSEEK_API_KEY` 只从进程环境或该文件读取；绝不打印（不 `cat .env.local`、不 `env`/`printenv`），不写进任何文件、日志、提交或合并请求。
- Figma 令牌只发往 `https://api.figma.com`；DeepSeek 密钥只发往 DeepSeek 的接口。

### Git

- 提交信息用中文，格式 `<类型>(<范围>): <说明>`，范围取包名或目录名，如 `fix(ui): …`、`feat(tokens,ui): …`。**不带任何署名行**（`Co-Authored-By`、`Generated with` 之类）。
- 只 `git add` 具体路径，不用 `git add -A`、`git add .`、`git commit -a`。
- 不改写已推送的历史：不强推、不对已推送的分支 rebase；分支落后时把 `main` 合并进来。
- 不在别人的分支上提交；不删除别人的分支或工作树。
- 方案、计划、验收报告、证据不提交：用户要写方案或计划时写在 `docs/superpowers/`（本机，已被忽略），要给别人看的写进需求卡或合并请求。
- README 开头的「当前状态」一段由设计负责人维护，日常改动不动它。

## 常用命令

```bash
pnpm gates                  # 门禁全套（约 3 分钟），提合并请求前必须本地跑通，CI 跑的是同一份
pnpm docs:dev               # 本地文档站，改完去对应页面看
pnpm tokens:build           # 改了设计变量源文件后生成产物
pnpm lint:tokens            # 写死数值检查
pnpm check:pages            # 页面配置校验
pnpm governance list --phase <n>   # 看某个阶段的待确认项
```

其余命令见 [README.md](README.md)「常用命令」。

## 提合并请求前

1. `pnpm gates` 通过（输出最后一行是「✓ 门禁全部通过」）。合并请求里的 CI 不会自动跑，这一步就是日常的检查，不能省；把最后一行和当时的提交号写进合并请求「自查」。
   只跑了部分检查时，照实告诉用户跑了哪些；在 Windows、Intel Mac 上跑不了截图测试，也照实写明。
2. 按合并请求模板写清：改了什么、在文档站哪里看、变化的截图逐张说明、出处、待设计负责人决定的事项。
3. 改到不归当前用户的路径时，@ 对应负责人。

## 合并冲突

生成文件不要手动合并：先取 `main` 的版本，再重新生成后提交。

| 冲突的文件 | 做法 |
|---|---|
| `packages/tokens/dist/**` | 取 `main` 的版本 → `pnpm tokens:build` |
| `governance/pending/phase-<n>.json` | 取 `main` 的版本 → `pnpm governance seed --phase <n>` |
| `governance/census/*/coverage.*` | 取 `main` 的版本 → `pnpm tokens:coverage` |
| 截图基准 `__screenshots__/*.png` | 取 `main` 的版本 → 重跑对应测试，必要时 `-u` 更新，逐张看 |
| 其它源文件 | 正常合并；拿不准两边的意图就问用户 |
