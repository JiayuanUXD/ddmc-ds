# 文档站镜像：先构建 apps/docs，再用 nginx 提供构建出的静态文件。
#
# 给 Dokploy 这类「按 Dockerfile 部署」的平台用：构建方式选 Dockerfile，Dockerfile 路径填 Dockerfile，
# 构建路径填 /，域名的容器端口填 80。
# 本机验证：
#   docker build -t ddmc-ds-docs .
#   docker run --rm -p 8080:80 ddmc-ds-docs      # 打开 http://localhost:8080
#
# 为什么不用 Nixpacks：它会装死版本的 corepack（0.24.1），带不起仓库锁定的 pnpm 11，装依赖一步就报错。

FROM node:24-bookworm-slim AS build
WORKDIR /app
# 仓库在 package.json 的 packageManager 字段里锁了 pnpm 版本，corepack 会按它下载
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm docs:build

FROM nginx:alpine
COPY apps/docs/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/docs/dist /usr/share/nginx/html
EXPOSE 80
