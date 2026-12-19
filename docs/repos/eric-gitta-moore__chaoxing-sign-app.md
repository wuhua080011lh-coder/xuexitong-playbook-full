# eric-gitta-moore/chaoxing-sign-app

> 全平台签到客户端（重写中）

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/eric-gitta-moore/chaoxing-sign-app |
| Star | 639 |
| 主要语言 | TypeScript |
| 许可协议 | GPL-3.0（LICENSE 为 GPLv3 全文；`package.json` 写 LGPL-3.0-or-later，两处不一致） |
| 分类 | 签到专项 |
| 本地镜像 | site/repos/eric-gitta-moore__chaoxing-sign-app/ |

## 项目定位

目标是做一个覆盖 Android、iOS、HarmonyOS、Windows、macOS、Linux 与 Web 的学习通签到客户端：旧版基于 uni-app，新版改为「Electron + Next.js + Node.js 做 PC/Web、Capacitor 做移动端」，并支持 Docker 部署与多账号切换。README 声称支持普通、拍照、手势、位置、二维码（无视十秒）、签到码六类签到，且强调「只能手动签到，自动签到后续看情况」。

## 实现原理

> **重要说明：README 与当前代码严重不一致。** 镜像下来的仓库是一个重写骨架，README 描述的能力在代码里基本找不到实现，判断以代码为准。

### 登录方式

README 写「手机号 + 密码登录（与 i.chaoxing.com 一致）」，但 `projects/server/src/app.service.ts` 只返回 `Hello World!`，`projects/` 下未见任何登录或 cookie 处理代码。

### 任务点处理

- 本仓库定位是签到，不处理课程任务点。
- `projects/web/client/`：Next.js 14 + React 18 + antd-mobile + valtio + SWR + Tailwind，只有页面外壳。
- `projects/server/`：NestJS 脚手架（`app.controller`、`app.module`、`main.ts`），无业务。
- `projects/native/mobile`、`projects/native/desktop`：Capacitor 6 壳工程（`capacitor.config.js`、`android/`、`ios/`）。
- `projects/mobile/`、`projects/playground/`：最小 demo 与试验工程。
- `decompiled/chaosign-decompiled/`：`.gitmodules` 指向同名子模块，本地镜像为空目录，因此逆向产物（很可能才是真正协议实现）无法审计。

### 签到类型

README 列出六类签到及各自交互方式（扫码、选图、地图选点、直接点），但这些实现不在已镜像的代码里，只能视为路线图或存在于子模块/历史分支。README 末尾鸣谢 `cxOrz/chaoxing-sign-cli` 与 `chaoxing-sign-ui`，说明旧版逻辑大概率沿用了那两个项目。

## 使用方式

普通用户：从 Releases 下载安装包。开发：仓库为 pnpm monorepo（`pnpm-workspace.yaml`），前端 `next dev`、后端 Nest 默认命令；提交走 commitlint + husky。README 的「开发」章节仍在讲旧版：需要 `crypto-js`、重新申请 uni-app AppID、配置高德地图 appkey——这些在现有代码中已无对应物。

## 目录结构

- `projects/web/client/`：Next.js 移动端页面；`projects/web/admin/`：管理端（仅 `.gitkeep`）。
- `projects/server/`：NestJS 服务端；`projects/shared/`：共享包（仅 `package.json`）。
- `projects/native/{mobile,desktop}/`：Capacitor 壳；`projects/mobile/`：webpack demo；`projects/playground/`：试验工程。
- `decompiled/`：逆向子模块（未镜像）；`.gitmodules`、`pnpm-workspace.yaml`、`commitlint.config.js`、`LICENSE`。

## 许可协议

LICENSE 文件为 GPL-3.0 全文，但根 `package.json` 声明 `LGPL-3.0-or-later`，两者冲突。README 另有「完全开源、免费、仅供技术学习交流，未授权任何组织用于商业或盈利活动」的声明。分发前需自行澄清适用哪个许可。

## 风险提示

最大风险是文档与代码脱节：按 README 使用会以为功能齐备，实际镜像内容只是脚手架，核心协议在未镜像的子模块里，无法做安全审计。项目处于重写期，接口与目录随时可能变。签到类功能本身涉及伪造位置、二维码代扫与人脸复用。GPL 与 LGPL 声明冲突会让衍生分发陷入授权不确定。若确实要用，应以 Releases 产物为准并核对对应提交。
