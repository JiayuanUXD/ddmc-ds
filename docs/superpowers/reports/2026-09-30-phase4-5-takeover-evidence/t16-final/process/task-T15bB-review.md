# T15bB 评审（整修 B）

范围：77d4879..e4bb7b0。只读评审；没有改动工作树，没有读 `.env.local`，没有调外部 API。

## Spec 符合度

- ✅ P9 提示词：`prompt.ts` 新增 `EVENT_BINDING_RULE`，示例 `on` 改成 navigate，并加「可跳转的页面」一节。系统提示词 72,310 字，上限 80,000。
- ✅ 共享校验器：`packages/page/src/bindings.ts` 的 `toastOnlyBindings`，经 `core.ts` 导出。`validate.ts:524-533` 在函数末尾对每条命中报 `E_TOAST_ONLY`（error 级），放在末尾所以不改变已有问题的先后顺序。
  - `check:pages`、生成器回传（`formatIssuesForModel`）、导出（`page-plugin.ts`）都走 `validatePage`，所以三处共用。
  - `no-toast-only.test.ts` 改为调用同一个函数。判定逻辑逐行对比，与原来一致（`every` 仍然使空数组命中；扫描范围同为骨架、插槽、浮层骨架、浮层插槽）。
- ✅ RED 先行：`red-p9.log`、`red-export-notices.log`、`red-export-notices-tailwind.log` 都在。
- ✅ 三条真实生成重跑，`check:pages` 覆盖 10 页，`review.md` 补了「P9 之后」。
- ✅ README 86 改为 95，附计数脚本与输出；数法与文档站导航索引同源。
- ✅ 导出许可声明：复用文档站脚本，只加可选参数，缺省值保持文档站原写法。`build-notices` 与 `third-party-notices` 两个文档站测试 21 条通过。
- ✅ 安全扫描：diff 与证据中 `sk-`、`figd_`、`Bearer` 实值为 0。只有两处误报，是 vite 产物文件名里的 `...-mask-...`。
- ⚠️ 离线兜底的测试约束偏弱，见 Minor-1。
- ⚠️ 「文档站输出不变」靠既有文档站测试加代码审读证明，没有针对性的前后字节对比，见 Minor-2。

## 优点

- 判定单点化，报错路径用 JSON Pointer，hint 写明两条出路：补真实动作，或没有去向就删掉这条绑定。
- 提示词的「禁止删除」规则给 E_TOAST_ONLY 开了明确例外，避免与自愈循环互相打架。
- tailwind 横幅问题是自己用测试逮到的（先 RED，再把 `cssModuleBanners` 做成默认关闭的选项），文档站不受影响。
- 导出测试的断言很实：版本号、LICENSE 原文、不含 `@ddmc-ds/*` 与构建工具、开头写的包数与实际段数一致。
- 报告对断言的增删改交代得诚实，包括「事件名真实存在」那条断言事实上已失效。

## 问题

### Critical
无。

### Important
无。

### Minor
1. 离线兜底的新测试（`ai-toast-only.test.ts` 离线用例）只断言「没有只弹 toast 的绑定」和「不报 E_TOAST_ONLY」。
   - 兜底页面现在一条 `on` 都没有，所以这个断言是空真。
   - 它既没有钉住「离线页不绑事件」，也没有断言整页零 error。将来有人给兜底加了名字错误的 navigate 绑定，这条测试照样通过。
   - 旧断言「事件名真实存在于契约」（`ai-generate.test.ts`）确认已变成空检查。
   - 建议：补一条 `validatePage(...).filter(level==='error')` 为空；再按 P1-R11 补一条「兜底页面不含 `on`」。
2. 许可声明「文档站输出逐字相同」只有测试间接证明，没有一次真实文档站构建前后的声明文件哈希对比。风险低（缺省参数路径只是把字面量换成对象字段），但这是改了 `apps/docs` 里文件的前提，补一条哈希对比最稳。
3. 导出目录页 `index.html` 与根 README 的 `pnpm export` 说明没有提 `<id>.third-party-notices.txt`。报告已披露，原因是 G15 限制 README 只能改点名的段落。需要主会话另行授权后补上。
4. `apps/export/scripts/export.ts` 跨应用 import `../../docs/scripts/third-party-notices.js`，见下面的判断。
5. `E_TOAST_ONLY` 的 `message` 里「或为空」：`on: { x: [] }` 也命中，行为同旧测试，合理，但 README 错误表里没说「空数组也算」，可补一句。

## 疑虑逐条判断

1. 「E_TOAST_ONLY 回传只有 fetch 替身证明」：可接受。替身测试断言了第 2 轮的用户提示词带 `[E_TOAST_ONLY]` 和精确路径，也覆盖了始终不改的 3 轮失败路径。`formatIssuesForModel` 按 error 逐条回传，机制本身不依赖模型。三条真实生成都在第 1 轮通过，说明提示词本身已经有效。不要求补真实触发。
2. 积分商城「increment 了一个没人读的变量，余额写死 1280」：本轮范围外，但该记入后续。
   - P9 的字面要求（不能只有 toast）已满足，`EVENT_BINDING_RULE` 也写了「不能宣称没有发生的结果」，这类页面是同一种谎换了形式。
   - 建议另开一项：加一条非阻断的警告，例如 `W_VAR_UNREAD`，判断「被 set/increment/toggle 写入、但页面里没有任何 `$var` 引用读取」的变量。必须是警告而不是 error：变量可能经状态 patch 或浮层间接读取，静态判断会有误报。
   - 不应该塞进本次的 `E_TOAST_ONLY`。
3. 「navigate 到没有真实目标的中文页名」：属于规格允许的出路（派发说明明确写了「真实页面 id 或中文页名」），但这是新的空洞。`validate.ts:389` 的 `navigate` 分支什么都不校验，指向自己或随便一个名字都算「真实动作」。
   - 建议后续加警告级的 `W_NAVIGATE_UNKNOWN`（目标既不是内容目录里的页面 id，也不是已知的中文页名），并在提示词里要求自指导航不绑定。
   - 本次不阻断。
4. 「`apps/export` 引用 `apps/docs` 的脚本」：依赖方向确实不对。应用不应依赖另一个应用的 `scripts/`，而且 `apps/export/package.json` 没有声明这个依赖。
   - 这次还碰了 G15 白名单外的文档站文件。文档站分支已合并进 main，所以实际冲突风险已经很低。
   - 建议：把脚本移到 `tools/`（工作区已含 `tools/*`，例如 `tools/third-party-notices`），docs 与 export 都从它引用，docs 原路径留一行 re-export 或直接改引用。这是纯搬迁，可单独做，不阻断本波。
5. 「离线兜底不绑事件，旧断言变空」：见 Minor-1，确认新测试只部分约束了离线页面，需要补强。
6. 「tailwind 横幅处理」：方案成立。用 `transform` 钩子在压缩前收集含 `/*!` 的 CSS 模块，是比只看最终产物更可靠的办法。
   - `moduleCss` 是每个插件实例一份，`buildPage` 每次新建，不会跨页污染。
   - 有测试钉住 tailwindcss 必须出现。
   - 小隐患：依赖「用户插件的 transform 在 Tailwind 展开之后运行」，目前证据（RED 到 GREEN）说明成立，换 Vite 大版本时要复核。

## 结论

Assessment: **Approved**（带 Minor，无需返工；Minor-1 建议在顺手时补两条断言，疑虑 2、3、4 记入后续）
