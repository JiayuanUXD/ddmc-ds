# 验收记录与证据

这里是各阶段的验收记录正文（`*.md`）。

**证据目录（`*-evidence/`：截图、门禁日志、Figma 原始数据、比对脚本）已于 2026-10-14 从当前版本移除**，以减小仓库体积，
以后也不再入库（`.gitignore` 忽略了 `docs/superpowers/reports/*-evidence/`）。日常改动的证据放在合并请求里，见 `CONTRIBUTING.md`「证据与记录」。

移除前的最后一个提交是 `014d2115`，17 个证据目录在那个提交里完整保留。记录正文、使用规则和治理文件里写到的证据路径，都按这个提交查：

- 在 GitLab 上：打开仓库，切到提交 `014d2115`，再按路径浏览；
- 在本地：

  ```bash
  git show 014d2115:docs/superpowers/reports/<证据目录>/<文件>
  ```

  要把整个目录取回来看：

  ```bash
  git restore --source 014d2115 -- docs/superpowers/reports/<证据目录>
  ```

  看完删掉即可（目录被忽略，不会误提交）。
