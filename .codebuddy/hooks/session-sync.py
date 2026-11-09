#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""会话启动时的仓库同步检查。

由 .codebuddy/settings.json 的 SessionStart 钩子调用，也可以手动跑：

    echo '{"cwd":"/path/to/repo"}' | python3 .codebuddy/hooks/session-sync.py

只做两件事：
1. `git fetch --prune origin` —— 只更新远端引用，不碰工作区，任何情况下都安全。
2. 仅当「工作区干净 + 不会造成分叉 + 可以快进」时，把当前分支推进到最新。

以下情况一律只报告、不改动，避免覆盖协作者正在写的东西：
  - 工作区有未提交改动或有未跟踪文件
  - 本地 main 有远端没有的提交（拉取会分叉）
  - detached HEAD、快进失败、连不上远端

功能分支只快进自己的远端分支，**不自动把 main 合进来**：合并可能产生冲突、
会改变分支历史，按 AGENTS.md「分支落后时把 main 合并进来」由任务中决定。

stdout 输出 SessionStart 钩子约定的 JSON，additionalContext 会进入 AI 上下文。
所有异常都以退出码 0 收尾，绝不阻断会话。
"""

import json
import os
import subprocess
import sys

FETCH_TIMEOUT = 15
GIT_TIMEOUT = 10
MERGE_TIMEOUT = 25


def git(repo, args, timeout=GIT_TIMEOUT):
    env = os.environ.copy()
    env["GIT_TERMINAL_PROMPT"] = "0"   # 不弹凭证输入，离线时立刻失败
    env["GIT_OPTIONAL_LOCKS"] = "0"    # 不抢其它 git 进程的锁
    return subprocess.run(
        ["git", "-C", repo, *args],
        capture_output=True, text=True, timeout=timeout, env=env,
    )


def emit(lines):
    print(json.dumps({
        "continue": True,
        "hookSpecificOutput": {
            "hookEventName": "SessionStart",
            "additionalContext": "\n".join(lines),
        },
    }, ensure_ascii=False))
    sys.exit(0)


def find_repo():
    """依次尝试 stdin 的 cwd → 环境变量 → 脚本所在目录向上两级。"""
    candidates = []
    try:
        data = json.load(sys.stdin)
        if isinstance(data, dict) and data.get("cwd"):
            candidates.append(data["cwd"])
    except Exception:
        pass
    for key in ("CODEBUDDY_PROJECT_DIR", "CLAUDE_PROJECT_DIR"):
        if os.environ.get(key):
            candidates.append(os.environ[key])
    hooks_dir = os.path.dirname(os.path.abspath(__file__))
    candidates.append(os.path.dirname(os.path.dirname(hooks_dir)))
    for c in candidates:
        try:
            r = subprocess.run(
                ["git", "-C", c, "rev-parse", "--show-toplevel"],
                capture_output=True, text=True, timeout=5,
            )
            if r.returncode == 0 and r.stdout.strip():
                return r.stdout.strip()
        except Exception:
            continue
    return None


def count(repo, rev_range):
    try:
        r = git(repo, ["rev-list", "--count", rev_range])
        n = r.stdout.strip()
        return int(n) if r.returncode == 0 and n.isdigit() else 0
    except Exception:
        return 0


def sha(repo, ref):
    try:
        r = git(repo, ["rev-parse", ref])
        return r.stdout.strip() if r.returncode == 0 else ""
    except Exception:
        return ""


def main():
    repo = find_repo()
    if not repo:
        emit(["[会话同步] 跳过：没找到 Git 仓库，会话继续。"])

    try:
        if git(repo, ["remote", "get-url", "origin"]).returncode != 0:
            emit(["[会话同步] 跳过：仓库没有 origin 远端，会话继续。"])
    except Exception:
        emit(["[会话同步] 跳过：git 不可用，会话继续。"])

    before = sha(repo, "origin/main")
    try:
        f = git(repo, ["fetch", "--prune", "--quiet", "origin"], timeout=FETCH_TIMEOUT)
    except subprocess.TimeoutExpired:
        emit(["[会话同步] 联网检查超时（%d 秒），已跳过；本次沿用本地缓存，会话继续。" % FETCH_TIMEOUT])
    except Exception as exc:
        emit(["[会话同步] 联网检查出错（%s），已跳过；会话继续。" % type(exc).__name__])
    if f.returncode != 0:
        detail = (f.stderr or "").strip().splitlines()
        brief = detail[-1][:120] if detail else "未知原因"
        emit(["[会话同步] 连不上远端，已跳过拉取；本次沿用本地缓存，会话继续。",
              "原因：" + brief])

    after = sha(repo, "origin/main")
    main_moved = bool(before and after and before != after)

    br = git(repo, ["symbolic-ref", "--short", "HEAD"])
    branch = br.stdout.strip() if br.returncode == 0 else "(detached HEAD)"

    try:
        st = git(repo, ["status", "--porcelain", "--untracked-files=normal"])
        dirty = len([ln for ln in st.stdout.splitlines() if ln.strip()])
    except Exception:
        dirty = -1

    behind_main = count(repo, "HEAD..origin/main") if after else 0
    ahead_main = count(repo, "origin/main..HEAD") if after else 0

    action = ""
    notes = []

    if dirty != 0:
        action = "未改动工作区"
        if dirty > 0:
            notes.append("工作区有 %d 处未提交改动，按设计不自动拉取，避免覆盖正在写的内容。" % dirty)
        else:
            notes.append("工作区状态读取失败，按设计不自动拉取。")
    elif branch == "(detached HEAD)":
        action = "未改动工作区"
        notes.append("当前是 detached HEAD，不自动拉取。")
    elif branch == "main":
        if ahead_main:
            action = "未改动工作区"
            notes.append("本地 main 有 %d 个远端没有的提交，拉取会造成分叉，已跳过。" % ahead_main)
        elif behind_main:
            try:
                m = git(repo, ["merge", "--ff-only", "origin/main"], timeout=MERGE_TIMEOUT)
            except Exception:
                m = None
            if m is not None and m.returncode == 0:
                action = "已快进 %d 个提交到 %s" % (behind_main, after[:8])
                behind_main = 0
            else:
                action = "未改动工作区"
                notes.append("快进失败（历史可能分叉），已跳过；请手动看 git status。")
        else:
            action = "已是最新"
    else:
        up = git(repo, ["rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}"])
        upstream = up.stdout.strip() if up.returncode == 0 else ""
        if upstream.startswith("origin/"):
            b = count(repo, "HEAD.." + upstream)
            a = count(repo, upstream + "..HEAD")
            if b and not a:
                try:
                    m = git(repo, ["merge", "--ff-only", upstream], timeout=MERGE_TIMEOUT)
                except Exception:
                    m = None
                if m is not None and m.returncode == 0:
                    action = "已快进本分支 %d 个提交" % b
                    behind_main = count(repo, "HEAD..origin/main")
                    ahead_main = count(repo, "origin/main..HEAD")
        if not action:
            action = "已是最新（本分支）"
        if ahead_main:
            notes.append("当前分支有 %d 个 origin/main 上没有的提交（可能是尚未合并的工作）。" % ahead_main)
        if behind_main:
            notes.append("远端 main 比当前分支新 %d 个提交；按项目规则，「把 main 合进来」由任务中决定，会话启动不自动合并。" % behind_main)

    lines = [
        "[会话启动 · 仓库同步] " + action,
        "分支：%s    工作区：%s" % (
            branch,
            "干净" if dirty == 0 else ("%d 处未提交改动" % dirty if dirty > 0 else "未知"),
        ),
        "远端 main：%s%s" % (
            after[:8] if after else "未知",
            "（本次有更新）" if main_moved else "（无变化）",
        ),
    ]
    if behind_main:
        lines.append("当前分支落后 origin/main %d 个提交。" % behind_main)
    for n in notes:
        lines.append("· " + n)
    if any(k in " ".join(notes) for k in ("未提交改动", "分叉", "失败", "未知")):
        lines.append("请在本次任务开始时把上述状态告诉用户，由用户决定是否处理；不要擅自丢弃本地改动。")
    emit(lines)


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        emit(["[会话同步] 检查未完成（%s: %s），已跳过；会话继续。" % (
            type(exc).__name__, str(exc)[:120],
        )])
