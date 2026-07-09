# CI/CD 自动打包指南

本文档说明如何在 Gitee 上启用自动构建与打包流程，以及当前仓库的 CI 状态。

## 仓库地址

- 远程仓库：`git@gitee.com:WY784755850/npm-d.git`
- 网页地址：https://gitee.com/WY784755850/npm-d

## 当前 CI 状态

| 项目 | 状态 |
| --- | --- |
| Workflow 文件 | `.gitee/workflows/release.yml` |
| 触发方式 | `v*` tag 推送 / `workflow_dispatch` 手动触发 |
| 构建矩阵 | Linux x64 + macOS x64 |
| 制品格式 | `release/npm-service-manager-<label>.exe`（SEA）+ `release/npm-service-manager-<label>.zip` |
| 自动创建 Release | 不支持（需手动上传制品到 Gitee Release） |

> ⚠️ Gitee Go 免费版**不提供 Windows runner**。如果需要构建 Windows x64 制品，需升级套餐或迁移到 GitHub Actions（仓库根目录的 `.github/workflows/release.yml` 已为 GitHub Actions 准备，并支持 Windows x64 / macOS arm64）。

## 一、开通 Gitee Go（一次性操作）

1. 访问 https://gitee.com/WY784755850/npm-d
2. 顶部菜单 → **「服务」** → **「Gitee Go」**
3. 点击「开通 Gitee Go」并完成实名认证
4. 选择套餐：
   - **免费版**：每天 200 分钟构建时长（个人项目够用）
   - 付费版：可解锁 Windows runner、更长构建时长
5. 同意服务条款，等待初始化完成

## 二、启用 Workflow

1. 在仓库页面 → 顶部菜单 → **「Pipelines（流水线）」**
2. 找到 `release` workflow（来源于 `.gitee/workflows/release.yml`）
3. 点击「启用」

## 三、触发自动构建

### 方式 A：手动触发（无需打 tag）

1. Pipelines 页面 → 选中 `release` workflow
2. 点击「运行工作流」→ 选择 `main` 分支 → 运行

### 方式 B：打 tag 自动触发（推荐用于发布）

本地执行：

```bash
git tag v0.1.0
git push origin v0.1.0
```

推送 tag 后 Gitee Go 会自动开始构建。

## 四、查看构建进度

1. 仓库 → **Pipelines** → 点击具体运行记录
2. 展开 `build` job → 展开 `Build (<label>)` step 查看实时日志
3. 失败时查看对应 step 的红色日志段

## 五、下载制品

1. 构建完成 → 运行记录 → **「制品」** 标签
2. 下载对应的 `.exe` 和 `.zip`：
   - `npm-service-manager-linux-x64.exe/.zip`
   - `npm-service-manager-macos-x64.exe/.zip`

## 六、创建 Release

Gitee Go **不支持自动创建 Release**，需手动操作：

1. 仓库 → **「发布」** → 「创建发布」
2. 标签名：与构建时使用的 tag 一致（如 `v0.1.0`）
3. 上传刚下载的 `.exe` 和 `.zip` 文件作为附件
4. 填写发布说明 → 发布

## 本地验证 workflow 语法

修改 `.gitee/workflows/release.yml` 后，可在本地使用 `actionlint` 或直接推送测试。如果只是想检查 YAML 语法：

```bash
node -e "console.log('YAML OK')"  # 仅占位，请使用 YAML linter
```

建议在 Gitee Go 跑通后，把稳定版本的 tag 列表记录到本文档「发布历史」章节。

## 常见问题

### Q1: 推送 tag 后 workflow 未触发
- 确认仓库已启用 Gitee Go
- 确认 tag 名匹配 `v*` 模式（如 `v1.0.0`）
- 在 Pipelines 页面查看是否有对应记录

### Q2: 构建失败提示 `npm ci` 报错
- `npm ci` 要求 `package-lock.json` 与 `package.json` 完全一致
- 本地执行 `npm install` 后再提交 `package-lock.json`

### Q3: SEA 构建 (`npm run package:exe`) 失败
- SEA 需要对应平台的可执行文件 binary
- 当前 matrix 仅包含 Linux x64 和 macOS x64
- 如需 Windows x64 制品，请使用本地构建或迁移到 GitHub Actions

### Q4: 制品上传失败 (`if-no-files-found: error`)
- 检查 `release/` 目录是否存在对应平台的 `.exe` / `.zip`
- 检查 `scripts/build-sea.mjs` 和 `scripts/build-artifact.mjs` 是否生成了预期文件

## 发布历史

| Tag | 构建时间 | 制品 | 备注 |
| --- | --- | --- | --- |
| _暂无_ | — | — | 等待首次手动触发或 tag 推送 |

---

如有 CI 相关问题或需要新增构建目标，请更新 `.gitee/workflows/release.yml` 并同步本文档。