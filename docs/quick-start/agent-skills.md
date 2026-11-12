# Agent Skills

技能包是一份写给 AI 的操作手册：AI 遇到匹配的需求，会自己读它，再照着做。叮咚设计系统提供一个：**ddmc-prototype**，用来做高保真页面原型。

## 它在哪

仓库里的 `.claude/skills/ddmc-prototype/SKILL.md`。

## 怎么用

- **Claude Code**：在这个仓库里工作时自动识别。你说「做一个某某页面的原型」，它就会按这份手册做。
- **WorkBuddy 等其它工具**：对 AI 说「照 `.claude/skills/ddmc-prototype/SKILL.md` 的流程做」。仓库根的 `AGENTS.md` 里也写了这个位置，读 `AGENTS.md` 的工具会自己找到它。

手册里的命令都要在仓库根目录运行，所以它只在你进到这个仓库里工作时有用。

## 里面有什么

按顺序是这些步骤：

1. 开工前同步最新的 `main`，从它拉出自己的分支。
2. 读 `AGENTS.md` 里和页面相关的规则。
3. 运行 `pnpm manifest`，了解有哪些楼层可用。
4. 按各楼层 `rules.md` 里的「什么时候用」选楼层，只用清单里有的。
5. 写页面配置；图片只用 `content/assets/PROVENANCE.json` 里登记过的。
6. 给事件绑定真实的动作，不只弹提示。
7. 运行 `pnpm check:pages` 校验，把报错改到通过。
8. 在文档站里预览，需要时用 `pnpm export` 导出。

还有几条护栏：不编造组件和楼层；需要新楼层就停下来问人，走「新组件、新楼层」的流程；不改设计变量；你没说提交，就不提交。

## 它和 AGENTS.md 的关系

技能包只讲「做原型的流程」。规则本身仍然写在 `AGENTS.md` 和各组件的 `rules.md` 里，技能包只指向它们，不重抄，所以规则改了，技能包不用跟着改。
