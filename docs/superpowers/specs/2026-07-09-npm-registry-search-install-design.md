# npm 镜像源与搜索安装设计

## 目标

在现有“已安装服务/包”页面中增加一个安装管理区，让用户可以选择 npm 安装包镜像源、搜索 npm 包，并将目标包全局安装到本机 npm 环境。安装成功后页面自动刷新已安装包列表，用户可以继续使用已有的启动、停止、隐藏和卸载能力。

## 范围

本次实现包含：

- 查看当前 npm registry。
- 在预置镜像源之间切换，并支持自定义 registry URL。
- 使用当前选择的 registry 搜索 npm 包。
- 从搜索结果中全局安装 npm 包。
- 安装成功后刷新已安装服务/包列表。

本次不包含：

- 多版本选择安装。
- 安装进度流式日志。
- 批量安装。
- 登录私有 npm 源。

## 推荐交互

安装管理区放在“已安装服务/包”页头部和已安装列表之间。区域包含三块：

- 镜像源选择：显示当前源，提供 npm 官方源、npmmirror、腾讯云、华为云和自定义 URL。
- 搜索栏：输入包名关键词，点击搜索后展示结果卡片。
- 结果操作：每条结果显示包名、版本、描述、发布时间和安装按钮。

安装按钮只安装单个包。安装中禁用该按钮并显示状态；成功后提示“已安装”，同时刷新全局包列表；失败时展示后端返回的错误信息。

## 后端设计

在 `server/packageManager.mjs` 中扩展 npm 包管理能力：

- `getRegistry()` 调用 `npm config get registry`。
- `setRegistry({ registry })` 校验 URL 后调用 `npm config set registry <url>`。
- `searchPackages({ query, registry })` 校验关键词后调用 `npm search <query> --json --registry <registry>`，解析为稳定的搜索结果结构。
- `installPackage({ name, registry })` 校验包名后调用 `npm install -g <name> --registry <registry>`。

在 `server/localApiServer.mjs` 中新增 API：

- `GET /api/npm/registry`
- `PUT /api/npm/registry`
- `GET /api/npm/packages/search?q=<query>&registry=<url>`
- `POST /api/npm/packages/install`

后端继续通过 `commandRunner.mjs` 执行 npm，避免 Windows 下 npm/npx 调用差异。

## 前端设计

在 `src/services/localApi.ts` 中增加类型和 API client：

- `NpmRegistryResponse`
- `NpmPackageSearchResult`
- `NpmPackageSearchResponse`
- `InstallNpmPackagePayload`
- `getNpmRegistry`
- `updateNpmRegistry`
- `searchNpmPackages`
- `installNpmPackage`

新增组件 `src/components/service/NpmInstallPanel.vue`，负责：

- 读取并展示当前 registry。
- 选择预置源或输入自定义源。
- 搜索 npm 包。
- 触发安装。
- 通过 `installed` 事件通知父页面刷新列表。

修改 `src/views/InstalledPackagesPage.vue`，在 `InstalledPackageList` 之前渲染 `NpmInstallPanel`，并在安装成功后调用 `loadPackages()`。

## 错误处理

- registry 必须是 `http:` 或 `https:` URL，否则后端返回 400。
- 搜索关键词不能为空，长度限制为 80 个字符。
- 包名沿用现有包名校验规则，避免命令注入。
- npm 命令失败时，API 返回命令错误消息；前端将其展示在安装管理区。

## 测试策略

后端使用 Node test：

- 测试 package manager 能读取、设置 registry。
- 测试 package manager 搜索时传入 registry 并解析 npm search JSON。
- 测试 package manager 安装时使用 `npm install -g` 和 registry。
- 测试 API 路由暴露 registry、搜索和安装能力。

前端使用现有源码断言测试风格：

- 测试 `localApi.ts` 暴露新增 API。
- 测试安装页渲染 `NpmInstallPanel` 并监听安装成功事件。
- 测试组件包含镜像源选择、搜索输入和安装按钮。

## 自检

- 没有未定占位内容。
- 范围集中在镜像源、搜索和安装，不改动已有启动/停止/卸载流程。
- 后端负责真实 npm 操作，前端不拼接命令。
- 所有本机环境修改都走明确的用户点击动作。
