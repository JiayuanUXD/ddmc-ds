## Global Constraints

- 仓库 `~/App/ddmc-ds`，分支 main；pnpm 11.7；Node 24；新依赖的构建脚本被拦截时加进 `pnpm-workspace.yaml` 的 `allowBuilds`
- **不要用 `timeout` 命令包装任何命令**（x86_64 程序，导致 Rosetta 与原生绑定错误）
- TypeScript strict、ESM；React 包 `tsconfig.react.json`；相对导入写 `.js` 后缀
- 命名：代码标识英文；所有面向人的输出中文；每个组件、参数、回调、事件、状态都有中文名
- 依赖方向单向：`tokens ← ui ← biz ← blocks ← page ← apps`；antd-mobile 只在 `packages/ui`（结构测试强制）
- **零写死数值**：`packages/*/src`、`apps/*/src` 不写颜色字面量、带单位长度、样式对象里的非 0 数字、Tailwind 任意值与裸值工具类；`pnpm lint:tokens` 是强制关卡；不加豁免、不用局部常量；缺的取值登记为组件值（`packages/tokens/src/component/<kebab>.json`，中文名 + 说明必填，`provisional: true`），`pnpm tokens:build` 后提交 `dist/`
- 可交互元素用 ui 的 `Pressable`/`OptionalPressable` 或语义正确的原生元素；禁止「点了没反应」的假按钮（P1-R11）
- 浮层挂到设备容器（`useDeviceContainer` / `getDeviceContainer`）；antd 封装组件的样式覆盖用复合选择器写在包装层作用域里（参照 `sheet.css`、`toast.css`）
- 视觉以旧仓库 `~/App/ddds/src/components/<中文名>/` 为准（只读；它们按 Figma 设计上下文 1:1 实现）；按新约定重写（英文命名、设计变量、契约），不要整段复制中文标识符；`rules.md` 以 ddds 的为素材改写
- 截图：Vitest 浏览器模式，`page.viewport(375, 812)`，1:1；新示例的基准图由全部示例截图的循环自动生成，打开抽查；已有基准图不应变化（有意变化逐张说明）
- 测试：node 单元测试 + 浏览器模式（**不要**运行 `playwright install`）；测试结束后 `git status` 干净、不遗留临时目录
- 提交信息中文、无署名行；只 `git add` 具体路径；不用 `git stash`
- 不创建 `.env.local`、不写任何令牌

