# Particle Studio 粒子编辑器

独立的粒子预览与调试工具，支持自然语言调整、中英文参数、14 种效果、机型与性能预览、自定义图片，以及将确认配置添加到 Codex 输入框。

当前发行版本：**0.5.1**。本仓库是公开安装与更新入口，**不需要 GitHub 账号或仓库邀请**。桌面端自身仍需按其要求登录。

## 直接安装

如果电脑已经具备可用的 Node.js 和 Git，可以直接从这里开始。

1. 在支持插件的 Codex / ChatGPT 桌面端打开“插件”，进入市场管理，选择“添加插件市场”。
2. 按下表填写，点击“添加市场”。
3. 进入 **Particle Studio 粒子工具** 市场，找到 **粒子编辑器**，点击安装并启用。
4. 新建聊天，输入“打开粒子编辑器”。如果旧聊天没有加载新入口，完全退出并重新打开桌面端。

| 项目 | 填写内容 |
| --- | --- |
| 来源 | `https://github.com/xiaotanglol/particle-studio-marketplace.git` |
| Git 引用 | `main` |
| 稀疏路径 | 留空 |

**添加市场和安装插件是两个步骤。** 不需要 GitHub 登录，不需要安装 npm 依赖，也不需要构建源码。

### 新电脑缺少运行环境时

本插件需要能执行 `node` 的 Node.js（版本要求 ≥ 20.19，建议选仍受支持的 LTS）以及可用的 Git。

- [安装 Node.js LTS](https://nodejs.org/en/download)，保留添加到 PATH 的选项。
- [安装 Git for Windows](https://git-scm.com/install/windows)，按默认选项安装。
- 安装后重新打开桌面端和 PowerShell。

在 PowerShell 检查：

```powershell
node --version
git --version
```

两条命令都应显示版本号。环境具备后，按上面的“直接安装”操作。

### 可选：使用 Codex 命令行安装

仅当电脑上可以使用 `codex` 命令时执行：

```powershell
codex plugin marketplace add https://github.com/xiaotanglol/particle-studio-marketplace.git --ref main
codex plugin add particle-studio@particle-studio
codex plugin list --marketplace particle-studio --json
```

如果以前添加过同名的私有市场，请使用市场管理界面将该市场来源改为本页公开地址；这与新用户首次安装是不同情况。不要把 GitHub 密码或 token 填进市场地址。

## 下载 ZIP 安装（Git 下载超时时可用）

如果添加 Git 仓库市场时一直出现连接重置或超时，可以改用公开 ZIP。这条路径已验证匿名下载、插件安装及启动，不需要 GitHub 账号。

1. [下载公开插件 ZIP](https://codeload.github.com/xiaotanglol/particle-studio-marketplace/zip/refs/heads/main)。
2. 解压到固定目录，例如 `D:\Tools\particle-studio-marketplace-main`。选择包含 `README.md`、`package` 文件夹的那一层目录，不要选择 ZIP 文件本身。
3. 打开“添加插件市场”，在“来源”填写这个本地目录，Git 引用和稀疏路径均留空。
4. 添加后进入 **Particle Studio 粒子工具**，安装并启用 **粒子编辑器**。

Node.js 仍需可用。ZIP 安装不通过 Git 克隆；后续更新需要重新下载发行包并在桌面端刷新相应本地市场。

命令行用户可将第一条命令的路径替换为实际解压目录：

```powershell
codex plugin marketplace add "D:\Tools\particle-studio-marketplace-main"
codex plugin add particle-studio@particle-studio
```

## 打开与使用

在聊天中输入“打开粒子编辑器”，也可在右侧新标签页的“打开”菜单里查找粒子编辑器入口。

1. 在效果总览选择效果，进入编辑器。
2. 拖动发射点，或在右侧修改参数；也可以用自然语言提出调整要求。
3. 在“项目接入”中填写这台电脑上的目标 Vue 文件和组件 ref。
4. 点击“添加到 Codex 上下文”，检查后由你发送消息，让 Codex 修改项目。

默认素材包括 4 张花瓣、5 张钞票和 10 张彩带碎片，同类图片随机混用。上传的自定义图片优先。金币喷射及金币爆开保留原有金币图形。默认参数清单见 [docs/default-configs.json](docs/default-configs.json)。

“我的预设”保存在当前浏览器。跨电脑迁移时，在旧电脑导出 JSON，再到新电脑导入；导出文件会携带图片组。

## 更新插件

在插件页面刷新该市场并更新“粒子编辑器”，之后重新打开面板。命令行用户可执行：

```powershell
codex plugin marketplace upgrade particle-studio
codex plugin add particle-studio@particle-studio
```

本仓库的 `main` 提供当前发行版。刷新公开市场不需要 GitHub 账号。

## 可选：独立浏览器预览

```powershell
git clone https://github.com/xiaotanglol/particle-studio-marketplace.git
cd particle-studio-marketplace
node package/server.cjs --web
```

打开 <http://127.0.0.1:4178/>。保持 PowerShell 窗口运行，按 `Ctrl+C` 停止。本机地址指向当前电脑，新电脑需要自行启动服务。

浏览器模式中，“添加到 Codex 上下文”会复制配置，请粘贴到 Codex；插件面板中则直接追加到输入框，由你确认发送。

## 常见问题

| 现象 | 处理 |
| --- | --- |
| 安装时要求私有仓库权限 | 确认来源是本页的 `particle-studio-marketplace.git`，并删除误填的 Git 引用或稀疏路径后重新按表填写。 |
| 提示找不到 node / 插件启动失败 | 先确认 `node --version` 正常，安装 Node.js 后完全退出并重开桌面端。 |
| 添加市场后没有面板入口 | 进入该市场安装并启用“粒子编辑器”，然后新建聊天。 |
| 下载连接超时 / 连接重置 | 检查当前网络能否访问 GitHub。这是网络下载问题，不需要申请私有仓库权限。 |
| 显示旧版本 | 刷新市场、更新插件并关闭旧面板；必要时重启桌面端。 |
| 没有旧电脑的个人预设 | 个人预设不随安装迁移，请使用 JSON 导入导出。 |

## 发行内容

本仓库提供预构建的运行文件、内置图片、技能与项目接入所需的效果模块。开发工程与开发历史单独维护；这里不包含个人配置草稿、项目数据或 GitHub 凭据。

公开的运行文件可以下载和分析。第三方组件说明见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)，文件校验值见 [release-manifest.json](release-manifest.json)。
