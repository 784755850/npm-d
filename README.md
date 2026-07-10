# npm-service-manager

一个本地 npm 服务管理器。前端使用 Vue 3 + Vite，本地 API 服务使用 Node.js（无第三方依赖），通过 `/api/*` 反向代理对接，统一提供 npm 状态读取、注册表管理、包搜索/安装/启动/停止/卸载、监控服务启停等能力。

## 快速开始

```bash
# 安装依赖（仅 Vue + Vite 系列）
npm install

# 同时启动本地 API（4174）和 Vite 前端（5173）
npm run dev:all

# 仅启动前端（需另开终端跑 npm run api）
npm run dev

# 仅启动 API（4174）
npm run api
```

启动后访问 `http://127.0.0.1:5173/`，Vite 会把 `/api/*` 请求代理到 `http://127.0.0.1:4174`。

## 脚本一览

| 脚本 | 作用 |
| --- | --- |
| `npm run dev` | 启动 Vite 开发服务器（5173）。 |
| `npm run api` | 启动本地 Node API（4174）。 |
| `npm run dev:all` | 同时启动 API 与 Vite，并用 `devProcesses.mjs` 编排，任意一个崩溃会同时拉停另一个。 |
| `npm run build` | 先 `vue-tsc --noEmit` 严格类型检查，再 `vite build` 产出 `dist/`。 |
| `npm run preview` | 用 Vite 内置预览服务器跑构建产物（4173）。 |
| `npm run start` | 同时启动 API + preview，对应打包后的运行方式。 |
| `npm run package` | 先 `npm run build`，再调用 `scripts/build-artifact.mjs`，把 `dist/`、`server/`、脚本、根目录配置文件打包到 `release/npm-service-manager.zip`。 |
| `npm run test` | 运行所有 `tests/*.test.mjs`（使用 `node --test`，无第三方依赖）。 |
| `npm run typecheck` | 仅做严格类型检查。 |

## 打包与发布

`npm run package` 会在 `release/` 下生成四个平台独立的 zip，每个都自带启动脚本：

| 平台 | 产物 | 启动脚本 |
| --- | --- | --- |
| Windows x64 | `release/npm-service-manager-win-x64.zip` | `start.cmd` |
| Linux x64 | `release/npm-service-manager-linux-x64.zip` | `start.sh` |
| macOS Intel | `release/npm-service-manager-macos-x64.zip` | `start.sh` |
| macOS Apple Silicon | `release/npm-service-manager-macos-arm64.zip` | `start.sh` |

每次打包还会同时生成：

- `release/manifest.json`：包含打包时间、版本号与每个平台的 archive 路径、字节数、启动脚本等元信息。
- `release/staging-<platform>/`：打包前的临时目录，可保留用于排错。

打包后的 `package.json` 只保留运行所需字段（`start`/`api`/`preview`），并附上 `os`/`cpu` 过滤，方便接收方 `npm install --omit=dev`。

发布前建议手动验证每个目标平台：

```bash
# 1. 构建并打包
npm run package

# 2. 在目标机器上解压并运行
#    Windows
Expand-Archive -Path release/npm-service-manager-win-x64.zip -DestinationPath verify
cd verify
.\start.cmd

#    Linux / macOS
unzip release/npm-service-manager-linux-x64.zip -d verify
cd verify
./start.sh
```

启动脚本会自动：

1. 检测 Node.js 18+ 是否可用。
2. 首次执行时运行 `npm install --omit=dev`。
3. 调用 `npm run start`，同时拉起 API（4174）和预览服务器（4173）。

### 单文件 EXE（SEA）

`npm run package:exe` 用 Node 22+ SEA（Single Executable Applications）把 `dist/` 资源嵌入到 `node.exe` 副本里，产出单文件可执行程序：

| 平台 | 产物 |
| --- | --- |
| Windows x64 | `release/npm-service-manager-win-x64.exe` |
| Linux x64 | `release/npm-service-manager-linux-x64.exe` |
| macOS Intel | `release/npm-service-manager-macos-x64.exe` |
| macOS Apple Silicon | `release/npm-service-manager-macos-arm64.exe` |

`npm run start:exe` 以 SEA 入口模式启动单端口服务，等同于把 SEA EXE 内的 main 跑起来；不依赖 dist/ 也不需要 Vite dev server，仅供本地验证 SEA bundle 使用。

SEA 产物只能运行在与构建时相同的 OS/arch，所以跨平台发布要么在每个平台分别构建，要么借助 CI 矩阵。

### CI 自动打包

仓库自带 GitHub Actions 与 Gitee Actions 配置：

- `.github/workflows/release.yml`：4 个 runner（windows-latest / ubuntu-latest / macos-latest × x64 + macos arm64）跑 `npm test` + `npm run package:exe` + `npm run package`，产物自动上传到 GitHub Release（含 `checksums.txt` SHA-256 文件，自动生成 release notes）。
- `.github/workflows/ci.yml`：每次 push 到 `main` / `develop` 或打开 PR 时跑 Node 20/22 双版本测试、类型检查、`npm run build`，并校验 `.github/workflows/*.yml` 自身 YAML 合法性。
- `.github/dependabot.yml`：周级别自动升级 npm 依赖、月级别升级 GitHub Actions 版本。
- `.gitee/workflows/release.yml`：ubuntu + macos 两个 runner（gitee 的官方 runner 当前没有 Windows），跑相同流程，产物作为 artifact 下载。

触发方式：

```bash
git tag v1.0.0
git push origin v1.0.0   # 或 git push gitee v1.0.0
```

GitHub Actions 也支持在 Actions 页面手动 `Run workflow`。Gitee Go 详细操作步骤、制品下载、手动 Release 发布流程见 [docs/CI.md](docs/CI.md)。每次发布都会产出：

```
npm-service-manager-win-x64.exe        # 单文件 EXE
npm-service-manager-win-x64.zip        # 解压版（跨平台一致）
npm-service-manager-linux-x64.exe
npm-service-manager-linux-x64.zip
npm-service-manager-macos-x64.exe
npm-service-manager-macos-x64.zip
npm-service-manager-macos-arm64.exe
npm-service-manager-macos-arm64.zip
```

## 目录结构

```
.
├── docs/                       设计稿、原型与文档
│   └── superpowers/            OpenSpec specs 与 plans
├── scripts/                    启动、打包脚本
│   ├── build-artifact.mjs      `npm run package` 的打包器
│   ├── dev-all.mjs             `npm run dev:all` 编排器
│   ├── devProcesses.mjs        dev 进程定义（被测试断言）
│   └── start-local-api.mjs     `npm run api` 入口
├── server/                     本地 Node API（纯 ESM）
│   ├── localApiServer.mjs      路由表
│   ├── packageManager.mjs      npm 注册表/搜索/安装/启动/停止/卸载
│   ├── npmDetector.mjs         Node/npm 版本与全局包扫描
│   ├── serviceMonitor.mjs      监控服务进程模型
│   ├── settingsStore.mjs       本地设置（隐藏包、显示偏好）
│   ├── commandRunner.mjs       Windows shell 调用解析
│   ├── index.mjs               API 启动入口
│   └── data/                   运行时数据（`settings.json` 在 .gitignore 中）
├── src/                        Vue 3 前端
│   ├── App.vue                 顶层四页路由（Dashboard / Install / Packages / Settings）
│   ├── views/                  页面
│   ├── components/service/     服务相关组件
│   ├── services/localApi.ts    前端 API 客户端
│   ├── styles/app.css          全局样式
│   └── main.ts
├── tests/                      `node --test` 测试，全部用断言源码 / 静态行为
├── vite.config.ts              代理 `/api` → 4174
├── index.html
└── package.json
```

## 主要 API 路由

- `GET  /api/health`
- `GET  /api/npm/status`
- `GET  /api/npm/packages`
- `GET  /api/npm/registry` / `PUT /api/npm/registry`
- `GET  /api/npm/packages/search?q=&registry=`
- `POST /api/npm/packages/install`
- `POST /api/npm/packages/start` / `POST /api/npm/packages/stop`
- `POST /api/npm/packages/uninstall`
- `GET  /api/settings` / `PUT /api/settings`
- `POST /api/settings/ignored-packages` / `DELETE /api/settings/ignored-packages/:name`
- `POST /api/service/start` / `GET /api/service/status`

## 测试

```bash
npm test
```

测试使用 `node --test` 运行 `tests/*.test.mjs`，无第三方测试框架。内容包括：

- 后端单元测试：`commandRunner`、`npmDetector`、`packageManager`、`settingsStore`、`localApiServer`。
- 前端结构断言：从 `src/services/localApi.ts`、`src/views/*`、`src/components/service/*` 中匹配关键导出、事件、模板形态。
- 跨层集成：`dev-all` 进程定义、Vite 代理设置。
- 文档一致性：`tests/readme-docs.test.mjs` 校验 README 中提到的脚本名与 `package.json` 一致。

## 设计文档

`docs/` 下保留：

- [`docs/PROJECT.md`](docs/PROJECT.md)：从灵感 → 需求 → 设计 → 实现 → 部署的完整记录
- [`docs/CI.md`](docs/CI.md)：CI/CD（GitHub Actions + Gitee Go）操作手册
- [`docs/DEPLOY.md`](docs/DEPLOY.md)：从源码到终端用户的端到端部署清单
- `docs/superpowers/`：阶段性设计与计划
  - `specs/2026-07-09-npm-registry-search-install-design.md`
  - `plans/2026-07-09-npm-registry-search-install.md`
  - `specs/2026-07-09-independent-service-pages-design.md`
  - `plans/2026-07-09-independent-service-pages.md`
- `docs/mockups/npm-service-manager-wireframe.html`：UI 原型

按时间倒序对应"安装/搜索功能"和"独立页面拆分"两次设计迭代。

## 常见问题

- **打包需要 Node ≥ 18**：仅依赖 Node 内置模块（`node:child_process`、`node:fs/promises`、PowerShell `System.IO.Compression.FileSystem`）。
- **`spawn npm ENOENT`（Windows）**：本地包启动/卸载命令已通过 `commandRunner.mjs` 重写为 `cmd.exe /d /s /c "npm ..."`，会自动解析 `npm.cmd`。
- **`EADDRINUSE 4174/5173`**：上一次 `dev:all` 没干净退出。PowerShell 下可用 `Get-NetTCPConnection -LocalPort 4174,5173 -State Listen` 查到占用进程后 `Stop-Process`。