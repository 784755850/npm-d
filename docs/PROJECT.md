# npm-service-manager 项目文档

> 本文档按「灵感 → 需求 → 设计 → 实现 → 部署」记录 npm-service-manager 的完整生命周期。
> 详细的局部设计稿与阶段性计划见 [`docs/superpowers/`](./superpowers/)；CI/CD 详细说明见 [`docs/CI.md`](./CI.md)。

---

## 1. 灵感

**背景**：本机长期使用 npm 全局包管理一些本地服务（如 `serve`、`http-server`、`pm2` 等）。
每次维护这些服务都要经历一串重复动作：

1. 打开终端，输入 `npm ls -g --depth=0` 看看装了什么
2. 想用某个服务时，再去 npm 官网搜索
3. 切换 registry（淘宝、腾讯云、华为云……）要改 `.npmrc` 或加 `--registry`
4. 启动 / 停止 / 卸载全靠记忆命令
5. 监控运行中的进程只能靠 `tasklist` / `ps`

**痛点**：所有操作都是命令行 + 切换窗口，没有统一的"控制台"。

**灵感诞生**：用本机已经安装的 Node.js，做一个本地 Web 控制台，统一管理 npm 全局包的查询、安装、启动、停止、卸载和监控。

---

## 2. 需求

### 2.1 核心需求

| ID | 需求 | 说明 |
| --- | --- | --- |
| F1 | 检测本机 npm 环境 | 自动读取 Node / npm 版本、全局包根目录、包数量 |
| F2 | 列出已安装包 | 分页、搜索、按运行/可启动/普通/隐藏分类 |
| F3 | 安装 npm 包 | 在 GUI 内选择 registry 并搜索、安装 |
| F4 | 启动 / 停止 / 卸载 | 一键操作单包 |
| F5 | 监控服务 | 自动周期扫描本地服务状态、显示事件流 |
| F6 | 隐藏不需要的包 | 标记为"已忽略"，可恢复 |
| F7 | registry 切换 | 预置国内主流镜像，支持自定义 |
| F8 | 偏好设置 | 控制是否默认隐藏已忽略包 |

### 2.2 非功能性需求

- **零第三方依赖**：服务端仅使用 Node 内置模块（`node:http`、`node:child_process`、`node:fs`），打包后体积小、可在无网环境运行
- **跨平台**：Windows / Linux / macOS 各架构都能跑
- **离线友好**：下载后可断网使用，搜索/安装除外
- **单文件分发**：通过 Node SEA（Single Executable Applications）打成单 `.exe`

### 2.3 不做

- 多版本选择安装
- 安装进度流式日志
- 私有 npm 源登录
- npm 包内的二级 UI（只控制"启动 / 停止"）

---

## 3. 设计

### 3.1 架构

```
┌──────────────────────────────────────────────────┐
│              Browser (Vue 3 SPA)                  │
│  Dashboard  Install  Packages  Settings           │
└──────────────┬────────────────────────────────────┘
               │ /api/* (Vite proxy in dev)
┌──────────────▼────────────────────────────────────┐
│   Local API (server/localApiServer.mjs)            │
│   - detector      (node/npm 版本 + 全局包扫描)       │
│   - packageManager (registry / search / install)   │
│   - monitor       (服务启停 + 周期扫描)              │
│   - settingsStore (JSON 配置 + 忽略列表)              │
└──────────────────────────────────────────────────┘
```

- 前端只通过 `/api/*` 访问，**不直连 npm registry**
- 服务端走 `child_process` 调用系统 `npm` / `node`，跨平台细节集中在 `commandRunner.mjs`

### 3.2 页面拆分（首页 + 3 子页）

| 页面 | 职责 |
| --- | --- |
| Dashboard | 服务控制台、快捷启动、实时监控、最近事件 |
| Install | 镜像源选择、搜索、安装 |
| Packages | 已安装包列表 + 启停 / 卸载 / 隐藏 |
| Settings | registry、显示偏好 |

### 3.3 数据模型

```ts
interface InstalledNpmPackage {
  name: string
  version: string
  scope: 'global'
  installPath: string
  status: 'installed' | 'error'
  bin: Array<{ name: string; path: string }>
}

interface LocalSettings {
  ignoredPackages: string[]
  hideIgnoredPackages: boolean
  updatedAt: string
}
```

### 3.4 详细设计稿

- [`docs/superpowers/specs/2026-07-09-npm-registry-search-install-design.md`](./superpowers/specs/2026-07-09-npm-registry-search-install-design.md)
- [`docs/superpowers/specs/2026-07-09-independent-service-pages-design.md`](./superpowers/specs/2026-07-09-independent-service-pages-design.md)
- [`docs/mockups/npm-service-manager-wireframe.html`](./mockups/npm-service-manager-wireframe.html)

---

## 4. 实现

### 4.1 技术栈

| 层 | 技术 |
| --- | --- |
| 前端 | Vue 3（Composition API） + Vite 7 + TypeScript |
| 服务端 | Node.js 18+（ESM，纯内置模块） |
| 打包 | Node SEA + postject + esbuild（单文件 EXE） + PowerShell `System.IO.Compression.FileSystem`（zip） |
| 测试 | `node --test`（无第三方测试框架） |
| CI | GitHub Actions（4 平台 matrix） + Gitee Go（备选） |

### 4.2 目录结构

```
.
├── docs/                       项目文档
│   ├── PROJECT.md              本文档
│   ├── CI.md                   CI/CD 操作手册
│   ├── mockups/                UI 原型
│   └── superpowers/            阶段性设计与计划
├── scripts/                    启动、打包脚本
│   ├── build-artifact.mjs      多平台 zip 打包器
│   ├── build-sea.mjs           SEA 单文件 EXE 构建
│   ├── dev-all.mjs             开发编排器（同时启 API + Vite）
│   ├── devProcesses.mjs        开发进程定义
│   ├── processSupervisor.mjs   通用子进程监管器
│   ├── build-helpers.mjs       跨平台打包共用助手
│   ├── start-exe.cjs           SEA EXE 入口
│   ├── start-local-api.mjs     本地 API 入口
│   └── start-production.mjs    生产环境启动（API + preview）
├── server/                     本地 Node API（纯 ESM）
│   ├── index.mjs               API 启动入口
│   ├── localApiServer.mjs      路由表
│   ├── commandRunner.mjs       Windows shell 调用适配
│   ├── npmDetector.mjs         Node/npm 版本 + 全局包扫描
│   ├── packageManager.mjs      registry / search / install / start / stop / uninstall
│   ├── serviceMonitor.mjs      监控服务进程模型
│   └── settingsStore.mjs       本地 JSON 配置
├── src/                        Vue 3 前端
│   ├── App.vue                 顶层四页路由
│   ├── views/                  Dashboard / Install / Packages / Settings
│   ├── components/service/     业务组件（含 PackageCard 子组件）
│   ├── services/localApi.ts    前端 API 客户端
│   └── styles/app.css          全局样式（共享原子）
├── tests/                      单元 + 静态结构测试
├── vite.config.ts              /api 代理到 4174
└── package.json
```

### 4.3 关键命令

| 命令 | 用途 |
| --- | --- |
| `npm run dev:all` | 同时启动 API（4174）和 Vite（5173） |
| `npm run dev` / `npm run api` | 单独启动前端或 API |
| `npm run build` | 类型检查 + `vite build` 产出 `dist/` |
| `npm run typecheck` | 仅 `vue-tsc --noEmit` |
| `npm test` | 运行 `node --test` 全套测试 |
| `npm run package` | 输出 4 平台 zip 到 `release/` |
| `npm run package:exe` | 输出当前 host 平台的 SEA EXE |
| `npm run start` | 生产模式：API + preview |

### 4.4 测试策略

- **后端**：直接 `import` 模块，调用导出函数并断言返回值
- **前端结构**：从源文件读取字符串，断言关键导出、事件名、class 名（避免运行 Vue 编译）
- **跨层**：`dev-all` 进程定义、`vite.config.ts` 代理配置
- **文档一致性**：`readme-docs.test.mjs` 校验 README 中提到的脚本名与 `package.json` 一致

---

## 5. 部署

### 5.1 本地开发

```bash
git clone git@github.com:784755850/npm-d.git
cd npm-d
npm install
npm run dev:all      # 打开 http://127.0.0.1:5173/
```

### 5.2 GitHub Actions 自动构建（推荐）

详见 [`docs/CI.md`](./CI.md)。流程：

1. 推送 tag：`git tag v0.1.0 && git push origin v0.1.0`
2. GitHub Actions 在 4 个 runner 上并行：
   - `windows-latest` → win-x64
   - `ubuntu-latest`  → linux-x64
   - `macos-latest`   → macos-x64
   - `macos-latest`   → macos-arm64
3. 每个 runner 跑 `npm ci` → `typecheck` → `test` → `build` → `package:exe` → `package`
4. 用 `softprops/action-gh-release@v2` 自动创建 Release 并上传 8 个文件

**免费额度**：私有仓库 2000 分钟/月，公开仓库无限。

### 5.3 Gitee Go（备选）

`.gitee/workflows/release.yml` 适配了 Gitee Go 语法，但 **Gitee Release 需手动上传** —— 因为 Gitee Go 不支持自动创建 Release。

免费额度 500 分钟/月，**没有 Windows runner**。

### 5.4 手工打包（无需 CI）

```bash
# 4 平台 zip
npm run package

# 当前 host 平台 SEA EXE
npm run package:exe
```

输出位置：`release/`

### 5.5 分发

每个 zip 含：
- `dist/`（前端静态）
- `server/`（本地 API）
- `scripts/`（启动脚本）
- `package.json`（最小化）
- `start.cmd`（Windows）或 `start.sh`（POSIX）

用户操作：
```bash
# Windows
Expand-Archive npm-service-manager-win-x64.zip
cd npm-service-manager-win-x64
.\start.cmd

# Linux / macOS
unzip npm-service-manager-linux-x64.zip
cd npm-service-manager-linux-x64
./start.sh
```

启动脚本自动 `npm install --omit=dev`，然后 `npm run start`（API 4174 + preview 4173）。

---

## 6. 版本历史

| Tag | 日期 | 主要变更 |
| --- | --- | --- |
| v0.1.0 | 2026-07-10 | 首次封板：四页面、SEA 打包、GitHub Actions + Gitee Go CI |

---

## 7. 后续方向（暂未实现）

- 多版本选择安装
- 安装进度流式日志
- 包内 UI 模板（每个 npm 包可挂自己的 dashboard）
- 私有 npm 源登录态
- 跨设备同步（设置和忽略列表）