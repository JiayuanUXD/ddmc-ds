# 共享 Git 钩子

这个目录里的脚本由**每个人的仓库自动启用**，不用各自配置。作用是让「代码保持最新」
这件事不靠人记。

| 钩子 | 什么时候跑 | 做什么 |
|---|---|---|
| `pre-push` | 推送分支到远端前 | 分支落后 `origin/main` 时提示还差几个提交、怎么合 |
| `post-merge` | 合并完成后 | 自动 `fetch --prune`，更新远端引用并清掉已删除的远端分支 |

## 为什么要有这些

- **合并请求要求分支先追上 `main`**（半线性历史，`main` 保护里配的）。追不追得上是
  合并的前提条件，但「什么时候追」靠人记就容易忘，合并前才发现要解一堆冲突。
- **远端分支合并后往往又有了新提交**。不 `fetch` 就不知道，下次开分支会基于过期的
  `main`。

## 启用方式

已经自动启用了（`pnpm install` 时装好）。如果钩子没生效，或者换了机器：

```bash
git config core.hooksPath .githooks
```

`core.hooksPath` 是仓库级配置，不进版本库（每个人的 `.git/config` 各自一份）。
仓库里存的是脚本本身和 `package.json` 里的 `prepare` 脚本。

## 临时跳过提醒

`pre-push` 只提示、不拦死。确实需要先推的时候：

```bash
SKIP_SYNC_CHECK=1 git push
```

## 配套的仓库级 git 配置

`post-merge` 之外的几个设置，在仓库的 `.git/config` 里（同样是每人一份）：

| 配置 | 值 | 作用 |
|---|---|---|
| `rerere.enabled` | `true` | 同一个冲突只解一次，Git 记住解法并复用 |
| `fetch.prune` | `true` | `fetch` 时清掉远端已删除的分支引用 |
| `merge.conflictstyle` | `zdiff3` | 冲突时能同时看到共同祖先和双方改动 |
| `push.autoSetupRemote` | `true` | 第一次推送新分支自动设好上游 |
| `rebase.autoStash` | `true` | 临时改动会先 stash，不会丢 |

## 手动的日常动作

```bash
git fetch origin --prune    # 看远端有什么新东西
git merge origin/main       # 把 main 合进当前分支（合并前跑一次）
```

合并冲突时：`git rerere` 的解法会被记住，下次同样的冲突自动复用。
