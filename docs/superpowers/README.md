# 过程记录

方案、计划、验收记录、证据（截图、门禁日志、Figma 原始数据、比对脚本）这些过程记录**不在仓库里**（设计负责人 2026-10-14 决定：减小仓库体积，也避免过时的计划和决定干扰其他设计师和 AI）。

`docs/superpowers/` 下除了本文件都被 `.gitignore` 忽略：在本机写的方案、计划、报告照常放在这里，不会被提交。
要给别人看的内容写进需求卡或合并请求，日常改动的证据也放合并请求，见 `CONTRIBUTING.md`「证据与记录」。

## 以前的记录在哪里

2026-10-14 之前的全部过程记录完整保留在提交 `7c8a0983` 里：方案 7 份（`specs/`）、计划 11 份（`plans/`）、验收记录 11 份（`reports/*.md`）、
路线图（`roadmap.md`）、18 个证据目录（`reports/*-evidence/`），以及早期的交接文件（`docs/handoff/`）。
使用规则、设计变量说明、指南等处写到的 `docs/superpowers/…`、`docs/handoff/…` 路径，都按这个提交查：

- 在 GitLab 上：打开仓库，切到提交 `7c8a0983`，再按路径浏览；
- 在本地看一个文件：

  ```bash
  git show 7c8a0983:docs/superpowers/reports/2026-10-13-dark-mode-acceptance.md
  ```

- 在本地取回一个目录（取回的文件被忽略，不会误提交，看完删掉即可）：

  ```bash
  git restore --source 7c8a0983 -- docs/superpowers/specs
  ```

## 设计负责人本机保留的几份

下面几份还有设计负责人没处理完的事项，或还要当参考，在设计负责人本机保留（被忽略，不入库）：

| 文件 | 为什么留着 |
|---|---|
| `specs/2026-09-24-ds-architecture-design.md` | 总体架构方案 |
| `reports/2026-10-08-phase4-5-takeover-acceptance.md` | 阶段 4–5 待验收；§8 是待认可的偏差 |
| `reports/2026-10-13-dark-mode-acceptance.md` | §7 是组件暗黑模式待认可清单（概要也可以用 `pnpm governance list --phase 6` 看） |
| `reports/2026-09-29-docs-heroui-shell-acceptance.md` | §10 是文档站外壳待认可的事项 |
