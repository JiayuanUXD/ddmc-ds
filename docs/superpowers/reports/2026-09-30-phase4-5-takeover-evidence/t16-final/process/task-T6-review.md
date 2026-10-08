# T6 评审：AI 生成接入 DeepSeek（D-1），上下文补使用规则与组件清单（C1）

评审范围：`39f216d..e647abf`（`cf9d1cd` T5 遗留小项、`862d86e` 主体、`e647abf` 证据）。对照计划第 1–166 行、`### Task 6`、`task-T6-notes.md`、实现报告与 `review-T6.diff`。
本评审只读；实验在 scratchpad 里做，用完已删除。复跑的聚焦测试：`pnpm --filter @ddmc-ds/page exec vitest run test/ai-llm.test.ts test/ai-env.test.ts test/ai-generate.test.ts test/manifest.test.ts`，4 个文件、71 条全部通过（arm64）。

## 一、规格符合性：✅（附 ⚠️ 若干，均已说明理由）

| 要求 | 结论 | 依据 |
|---|---|---|
| Interfaces：`DeepSeekConfig`、`LLMConfigResult`（none/invalid/ready）、`resolveDeepSeekConfig`、`createDeepSeekCaller(config, fetchImpl?)`、`LLMConfigError` | ✅ 与计划一字不差 | `packages/page/src/ai/llm.ts:17-38,51,108` |
| `loadLlmEnv(root, env?)` 返回三键对象 | ✅（返回类型写成别名 `LlmEnv = Partial<Record<…>>`，结构相同） | `env.ts:12-16` |
| `OFFLINE_KEYWORDS: readonly string[]`，只有一份来源 | ✅ 由 `OFFLINE_KEYWORD_GROUPS` 展平，`generatePageByIntent` 只通过 `hits(group)` 判断，源码里已经没有 `req.includes('` | `generator.ts:325-336,351` |
| `SYSTEM_PROMPT_MAX_CHARS = 80_000` | ✅ | `prompt.ts:9` |
| `AIComponentInfo`、`AIContext.components`、`AIBlockInfo.rulesExcerpt` | ✅（另加可选 `missingManifests`，属于新增，不影响计划接口） | `context.ts:13-58` |
| 只认 DeepSeek，其它厂商密钥一律忽略 | ✅ 代码只读 `DEEPSEEK_*`；用例覆盖 OPENAI/ANTHROPIC/DDMC_LLM | `llm.ts:51-71`，`ai-llm.test.ts:19-21` |
| 不写死模型名；缺 `DEEPSEEK_MODEL` 为 invalid、文案与计划一致 | ✅；源码正则守卫 | `llm.ts:55-60`，`ai-llm.test.ts:48-51` |
| 默认端点 `https://api.deepseek.com/v1`、去末尾斜杠 | ✅ | `llm.ts:40-45,67` |
| `.env.local` 用 `node:util` `parseEnv`，只挑三键，进程环境优先，不打印，解析失败文案不带内容 | ✅ 实验确认：带引号的值、`export` 前缀都能解析；`FIGMA_TOKEN` 不返回；进程环境里空字符串时回落到文件（符合「有值的优先」）；目录不存在返回 `{}` | `env.ts:16-31`，`ai-env.test.ts` 5 条 |
| 报错不含密钥（测试证明） | ✅ HTTP 失败、网络异常、`[配置错误]` 三条用例；另在 scratch 里用**不带 `sk-` 前缀**的假密钥验证 HTTP 体回显、`cause`、非 JSON 响应三条路径，消息里都不含密钥 | `llm.ts:77-84,126-140`，`ai-llm.test.ts:76-101`，`ai-generate.test.ts:384-392` |
| 没有真实网络调用 | ✅ 测试一律 `env: {}`/假密钥或注入 `llmCaller`/fetch 替身；原有 `generatePage` 用例都显式传 `env: {}` 或 `llmCaller`（`ai-generate.test.ts:182,190,205,236…`），不会因为机器上恰好有 `DEEPSEEK_API_KEY` 而联网 | grep 结果 |
| 离线输出措辞 | ✅ 首行「[页面生成] 需求：「…」」，没有「AI 生成」「[生成成功]」，四处离线标注；`offline.log` exit=0 | `generate-page.ts:103`，`generator.ts:484-488`，`t06-ai/offline.log` |
| `[配置错误]` 退出 1；其它异常只输出脱敏消息、不输出堆栈 | ✅ | `generate-page.ts:169-176` |
| 清单条目加 `rules`（全文或 null），测试比对 rules.md | ✅ | `manifest.ts:323-324,366-370,388`，`manifest.test.ts:220-240` |
| `rulesExcerpt` 两节各截 600→（压缩①）300、组件 200，截断后缀 | ✅ | `context.ts:60-116` |
| 提示词加「使用规则摘要」与「### 可用组件（只用来理解楼层；页面配置里只能写楼层）」 | ✅ | `prompt.ts:51-66,108` |
| 先量后压，按 ①② 顺序，不删参数定义与事件名 | ✅ 62793→83938→83091→79036，记在 `862d86e` 提交信息；本评审在 scratch 用真实清单复算得到同一个 79036 | `t06-ai/prompt-size.log` |
| README「AI 生成（DeepSeek）」一节 | ✅ 三个变量、放在哪、优先级、不提交不打印、缺模型名报错、上下文与上限都写了 | `packages/page/README.md:203-224` |
| 删除旧路径（Anthropic、`DDMC_LLM_*`、OpenAI 探测、默认模型常量） | ✅ 全仓库（报告/计划除外）只剩测试里「应被忽略」的用例 | grep |
| T5 遗留：`placeholder` 改为 `z.string().min(1).optional()`、加用例、同步 rules.md | ✅ 单独提交 `cf9d1cd`，有 RED/GREEN | `sheet.contract.ts:11`，`blocks.test.tsx:266-273` |
| P1 干净检出、P6、G13 | ✅ `gates/summary.md` g0–g9 exit 0，6369/6369，g12 为空；提交信息中文、无署名行；diff 与证据里扫不到 `figd_…`/`sk-…` 形式的值 | `t06-ai/gates/` |

⚠️ 偏离（都接受，见第四节）：CartItemGroup 断言改写为两条；兜底段跳过「组件状态」节；过程记录守卫跳过顶层 `rules`；`main` 加可选 `env`；Figma 假令牌用拼接写法。

## 二、优点

- 接口与计划完全一致，`LLMConfigResult` 的三态让「缺模型名」变成显式失败，没有悄悄降级。
- 脱敏是双层的：先按真实密钥替换，再兜底匹配 `sk-…`/`Bearer …`；命令行顶层也不再打印堆栈。
- `OFFLINE_KEYWORD_GROUPS` 用 `as const satisfies` 保证分组名有类型约束，关键词确实只有一份；T15 的 3 条描述有回归用例。
- 提示词上限用例每次现场生成真实清单再量，后续任务改 rules.md 或加楼层会立刻被拦住，不依赖人工记数。
- 「有『什么时候用』的楼层，第一句都必须进提示词」比计划原来只查 CartItemGroup 的断言覆盖更广。
- 证据齐全：RED/GREEN、离线实跑、提示词字数脚本、清单体积前后对比、干净检出门禁原始日志。

## 三、问题

### Critical
无。

### Important
无。

### Minor
1. **兜底段会选中 Markdown 表格**：`context.ts:107-114` 的兜底取「第一段」时不排除表格，所以 HomeHeader、HomeBanner、HomeIconGrid、HomeTodayFrenzy、DingdongFeatures、ProductWaterfall 等楼层的「使用规则摘要」其实是 ddds 对照表的表头加前两行（「| 属性 / 区域 | ddds 原始位置 | …」），对模型几乎没用，还每条占约 300 字。这样做符合计划「取第一段」的字面要求；建议后续（不必在本任务）兜底再跳过以 `|` 开头的段落：摘要质量更好，提示词余量也能多出约 1.5–2K 字。
2. **内部过程记录仍会进入系统提示词**：守卫只跳过了清单里的 `rules` 字段（`manifest.test.ts:210-215`），没有检查提示词本身。实测提示词里有 2 处命中 `PROCESS_NOTE_PATTERN` 一类的沿革（例如 OrderSummaryBar/OrderItemCorridor 的「什么时候用」节里写着提交号 `f330ac0`、「接手 T4 改」）。这来自 rules.md 的内容，不是 T6 引入的，影响也很小；可以在 T14/T16 整理 rules.md 时一并清理，或者给提示词加一条守卫。
3. **测试分不清是哪一层在脱敏**：`ai-llm.test.ts:8` 的 `FAKE_KEY` 以 `sk-` 开头，删掉 `safeErrorMessage` 里按真实密钥替换的那一层（`llm.ts:79-81`），兜底正则照样会把它替换掉，测试仍然通过。本评审用不带前缀的假密钥手工验证过这一层是生效的；建议补一条不带 `sk-` 前缀的用例，把它钉住。
4. **`.env.local` 解析失败这条分支没有用例**：`env.ts:22-24`。Node 的 `parseEnv` 对大多数输入都不会抛错，这条分支基本走不到；补不补都可以。

（Minor 共 4 条）

## 四、对实现方疑虑与偏离的判断

| 疑虑/偏离 | 结论 |
|---|---|
| 提示词 79036/80000，已启用压缩 ①②；余量对 T7–T13 够不够、要不要现在就启用 ③ | **现在不启用 ③**。计划规定超了预算才按顺序压缩，③ 会把组件清单里的规则摘要整段删掉，直接削弱 C1 的效果。余量确实很紧：T11–T13 重做订单楼层、可能新增楼层，参数定义一多很可能超限。但上限用例每次都用真实清单量，一超就会失败，不会悄悄超出。建议主会话在 T7–T13 的补充说明里预先写明：上限用例失败时，先启用 ③（或先做第三节 Minor-1 去掉表格兜底；这一步不删任何信息，应当先于 ③），仍然超限就停下回报，不删参数定义和事件名。 |
| CartItemGroup 没有「什么时候用」，原断言改为两条 | **接受**。原断言在当前数据上不可能成立；改写后的 (a) 覆盖所有有这一节的楼层，(b) 专门钉住 CartItemGroup 走兜底、摘要来自 rules.md 且不含「组件状态」内容，比原断言更严。 |
| 兜底跳过「组件状态」节 | **接受**。T3 以后每份 rules.md 紧跟一级标题的都是治理状态记录，按字面取「第一段」会把 P3-R25 和提交号塞进提示词，违背 C1 的本意。理由已写在代码注释里（`context.ts:67-68`）。 |
| `manifest.test.ts` 过程记录守卫跳过顶层 `rules` | **接受**。rules.md 本来就是守卫注释里指定的写沿革的地方；只跳过顶层这一个键，其余字段照查，`rules` 与 rules.md 逐字相等另有用例钉住。注意它的副作用：沿革可能进入提示词，见 Minor-2。 |
| 文档站懒加载 manifest 块 0.39→0.90 MB | **接受，不阻塞**。这一块不在首屏，`build-lazy.test.ts` 的首屏预算通过，导出应用不读清单。按 G15 和补充说明裁定 2，只量不删，做法正确。建议主会话转告文档站分支：`apps/docs/src/data/manifest.ts` 只取用到的字段（name/label/layer/tokens），不要整份引入。 |
| 假 Figma 令牌用拼接写法 | **接受**。拼出来的值与计划指定的完全相同，只是为了不让 P6 扫描把测试夹具误报成真令牌，代码注释写明了原因（`ai-env.test.ts:10-11`）。 |
| `main(argv, out, env?)` 加可选参数 | **接受**。命令行行为不变；有了它，测试不会读到仓库里的 `.env.local`，否则 `[配置错误]` 那条用例做不出来。 |
| 28 份 rules.md 两节都没有 | **属实**（本评审复算：86 个条目里 28 个）。这是 rules.md 内容上的缺口，不属于 T6 的范围；兜底的质量问题见 Minor-1。建议在 T14/T16 的记录里登记为后续项。 |
| 离线兜底每个事件都绑 toast，与 P9 不一致 | T6 之前就是这样；离线结果只输出到命令行，不写进 `content/`，诊断里也说明了「动作全部是提示性 toast」。不在本任务范围内，T16 记录时提一句即可。 |

## 五、结论

**Assessment: Approved**（规格 ✅，代码质量 ✅；Minor 4 条，都不阻塞，可以顺带处理或留到后续任务）。
