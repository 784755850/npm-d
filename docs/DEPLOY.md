# npm-service-manager 最终部署清单

> 本文档是 npm-service-manager 从源码到终端用户机器的端到端清单。
> 适用对象：开发者、CI 维护者、最终用户。
> 详细 CI 操作见 [`docs/CI.md`](./CI.md)，项目总体设计见 [`docs/PROJECT.md`](./PROJECT.md)。

---

## 0. 环境要求

| 工具 | 最低版本 | 用途 |
| --- | --- | --- |
| Node.js | 18.18 | 运行 API 服务 + 打包脚本（SEA 仅支持 Node 22+） |
| npm | 9.0 | 包管理器（项目自身用 npm 管理） |
| Git | 2.30+ | 克隆与版本管理 |
| PowerShell 5.1+ | Windows 打包 | zip 压缩 |
| zip 命令 | Linux / macOS 打包 | zip 压缩 |
| esbuild | npm dev 依赖 | SEA 入口打包 |

---

## 1. 开发环境部署

### 1.1 克隆与初始化

```bash
git clone git@github.com:784755850/npm-d.git
cd npm-d
npm install
```

### 1.2 启动开发服务

```bash
npm run dev:all
```

效果：
- 本地 API：`http://127.0.0.1:4174`
- 前端开发服务器：`http://127.0.0.1:5173`
- 两者由 [`scripts/processSupervisor.mjs`](../scripts/processSupervisor.mjs) 统一监管，Ctrl+C 同时退出

### 1.3 单独启动

```bash
npm run api      # 仅 API 4174
npm run dev      # 仅 Vite 5173
```

### 1.4 验证

```bash
npm test            # 91/91 单元测试
npm run typecheck   # vue-tsc --noEmit
```

---

## 2. 跨平台打包（zip 分发版）

### 2.1 本地手工打包

```bash
npm run package
```

执行链：
1. `vue-tsc --noEmit` 类型检查
2. `vite build` 产出 `dist/`
3. [`scripts/build-artifact.mjs`](../scripts/build-artifact.mjs) 调用 [`scripts/build-helpers.mjs`](../scripts/build-helpers.mjs) 生成 4 个平台 zip

### 2.2 产物清单

`release/` 目录最终包含 4 个 zip：

| 平台 | 文件名 | 启动脚本 |
| --- | --- | --- |
| Windows x64 | `npm-service-manager-win-x64.zip` | `start.cmd` |
| Linux x64 | `npm-service-manager-linux-x64.zip` | `start.sh` |
| macOS Intel | `npm-service-manager-macos-x64.zip` | `start.sh` |
| macOS Apple Silicon | `npm-service-manager-macos-arm64.zip` | `start.sh` |

每个 zip 内部：

```
dist/                # Vite 静态产物
server/              # 本地 API（纯内置模块）
scripts/             # 启动脚本
package.json         # 最小化 manifest（os/cpu 过滤）
PLATFORM.txt         # 用户说明
start.cmd 或 start.sh # 一键启动
README.md            # 简要说明
```

### 2.3 验证打包产物

```powershell
# Windows
Expand-Archive -Path release\npm-service-manager-win-x64.zip -DestinationPath verify
cd verify
.\start.cmd

# Linux / macOS
unzip release/npm-service-manager-linux-x64.zip -d verify
cd verify
./start.sh
```

预期：API 监听 4174，preview 监听 4173，浏览器自动打开前端。

---

## 3. 单文件 EXE 打包（SEA）

### 3.1 本地手工打包

```bash
npm run package:exe
```

执行链：
1. `vue-tsc --noEmit` + `vite build`
2. [`scripts/build-sea.mjs`](../scripts/build-sea.mjs)：
   - 把 `dist/` 内嵌为 base64 常量
   - esbuild 把 `start-exe.cjs` + 依赖打包成单一 CJS
   - `node --experimental-sea-config` 生成 SEA blob
   - `postject` 把 blob 注入到本地 `node` 二进制
3. 输出 `release/npm-service-manager-<platform>.exe`

### 3.2 限制

- **每个平台只能在同 OS/arch 的机器上构建**（SEA 产物就是 host `node` 拷贝）
- 需要 Node 22+（SEA 是 Node 22 GA 特性）
- 需要 `postject` 依赖（已包含在 devDependencies）

### 3.3 产物

| 平台 | 文件名 |
| --- | --- |
| Windows x64 | `release/npm-service-manager-win-x64.exe` |
| Linux x64 | `release/npm-service-manager-linux-x64.exe` |
| macOS Intel | `release/npm-service-manager-macos-x64.exe` |
| macOS Apple Silicon | `release/npm-service-manager-macos-arm64.exe` |

### 3.4 运行

直接双击或在终端运行即可，启动后自动监听 4174 + 4173。

---

## 4. GitHub Actions 自动部署（推荐）

### 4.1 触发

```bash
git tag v0.1.2
git push origin v0.1.2
```

或手动在 Actions 页面 → Run workflow。

### 4.2 矩阵

`.github/workflows/release.yml` 在 4 个 runner 并行构建：

| Runner | 产物 |
| --- | --- |
| `windows-latest` | `npm-service-manager-win-x64.exe/.zip` |
| `ubuntu-latest` | `npm-service-manager-linux-x64.exe/.zip` |
| `macos-latest` | `npm-service-manager-macos-x64.exe/.zip` |
| `macos-latest` | `npm-service-manager-macos-arm64.exe/.zip` |

### 4.3 流水线步骤

1. Checkout 代码
2. `npm ci` 安装依赖
3. `npm run typecheck` 类型检查
4. `npm test` 测试
5. `npm run build` 构建前端
6. `node scripts/build-artifact.mjs` 生成 zip
7. `node scripts/build-sea.mjs` 生成单平台 exe
8. 上传 8 个产物为 workflow artifact
9. `softprops/action-gh-release@v2` 自动创建 Release

### 4.4 产物分发地址

`https://github.com/784755850/npm-d/releases/tag/v0.1.2`

---

## 5. Gitee Go（备选）

`.gitee/workflows/release.yml` 已适配 Gitee Go 语法。开通步骤见 [`docs/CI.md`](./CI.md)。

| 维度 | 值 |
| --- | --- |
| 免费构建时长 | 500 分钟/月 |
| Windows runner | ❌ 免费版无 |
| 自动创建 Release | ❌ 需手动上传 |

仅推荐作为 GitHub Actions 的备选。

---

## 6. 用户端部署清单

普通用户使用流程：

### 方式 A：使用 zip 分发版

1. 下载对应平台的 zip
2. 解压到任意目录
3. 确保 `node --version` ≥ 18.18
4. 双击 `start.cmd`（Windows）或运行 `./start.sh`（POSIX）
5. 浏览器自动打开 `http://127.0.0.1:4173/`

### 方式 B：使用单文件 EXE

1. 下载对应平台的 `.exe`
2. 双击运行
3. 浏览器自动打开 `http://127.0.0.1:4173/`

### 关闭

- 关闭浏览器或按 Ctrl+C

### 数据位置

- 用户设置（隐藏包、显示偏好）：`<解压目录>/server/data/settings.json`
- 启动时自动创建

---

## 7. 模块依赖关系图（部署视角）

```
┌────────────────────────────────────────────────────┐
│  scripts/build-helpers.mjs   ←── shared launcher/    │
│  scripts/processSupervisor.mjs ←── shared child mgr  │
│  server/router.mjs            ←── shared routing     │
│  server/errors.mjs            ←── shared errors      │
│  server/validators.mjs        ←── shared validation  │
│  server/packageBin.mjs        ←── shared bin parsing │
└────────────────────────────────────────────────────┘
            ▲                  ▲
            │                  │
   ┌────────┴────────┐  ┌──────┴──────┐
   │ build-artifact  │  │ build-sea   │
   │ build-sea       │  │ dev-all     │
   │ dev-all         │  │ start-prod  │
   └─────────────────┘  └─────────────┘
            ▲                  ▲
            └─────┬────────────┘
                  │
         ┌────────┴────────┐
         │   package.json  │
         │   (npm scripts) │
         └────────┬────────┘
                  │
                  ▼
         ┌────────┴────────┐
         │  CI workflows   │
         │ (GitHub/Gitee)  │
         └─────────────────┘
```

---

## 8. 版本检查清单（每次发布前）

- [ ] `npm test` 全部通过
- [ ] `npm run typecheck` 无错误
- [ ] `npm run package` 在本机成功生成 4 个 zip
- [ ] 至少一个平台人工验证 zip 解压后能启动
- [ ] `package.json` 中 `version` 已更新
- [ ] `docs/PROJECT.md` 版本历史表已添加新条目
- [ ] git tag 已打：`git tag vX.Y.Z && git push origin vX.Y.Z`
- [ ] GitHub Actions 构建完成，Release 自动创建
- [ ] Release 下载其中一个产物手动验证

---

## 9. 故障排查

| 症状 | 可能原因 | 处理 |
| --- | --- | --- |
| `npm test` 报错 | 测试文件引用了被删除的导出 | 查看测试快照，重跑测试 |
| `vue-tsc` 报错 | TypeScript 类型不匹配 | 修复 `src/**/*.vue` 和 `tsconfig.json` |
| SEA 打包报 `NODE_JS_CODE` 错 | postject 版本不兼容 | 检查 `postject@^1.0.0-alpha.6` |
| zip 解压后启动失败 | Node 版本过低 | 升级到 18.18+ |
| GitHub Actions 失败 | 缺平台依赖 | 查看 logs，按提示修复 |
| Gitee Go 失败 | 免费版无 Windows runner | 改用 GitHub Actions |