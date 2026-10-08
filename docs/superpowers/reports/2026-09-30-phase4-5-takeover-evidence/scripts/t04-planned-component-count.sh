#!/usr/bin/env bash
# 接手 T4（计划 Task 4 Step 1.8，评审 M7）：数几个提交里 packages/tokens/dist/tokens.json 带结构化 plannedComponent 字段的变量个数，
# 另列 home-hero-info.*、product-main-image.* 这两组变量（M7 原说它们「仍带 plannedComponent」）。
# $description 文字里出现「移除 plannedComponent」不算——这里只数 JSON 里真有这个字段（且不为 null）的变量。
# 用法：bash t04-planned-component-count.sh <提交…>
set -u
for c in "$@"; do
  printf '%s ' "$c"
  git show "$c:packages/tokens/dist/tokens.json" | node -e '
    let s = ""; process.stdin.on("data", (d) => (s += d)).on("end", () => {
      const j = JSON.parse(s)
      const n = j.tokens.filter((t) => t.plannedComponent !== undefined && t.plannedComponent !== null).length
      const groups = j.tokens.filter((t) => t.path.startsWith("home-hero-info.") || t.path.startsWith("product-main-image.")).map((t) => `${t.path}(plannedComponent=${t.plannedComponent === undefined ? "无" : JSON.stringify(t.plannedComponent)})`)
      console.log(`变量 ${j.tokens.length} 个，带 plannedComponent 的 ${n} 个；${groups.join("，")}`)
    })'
done
