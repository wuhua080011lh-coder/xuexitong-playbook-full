# cxOrz/chaoxing-signin

> 命令行 + Web 的学习通签到工具

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/cxOrz/chaoxing-signin |
| Star | 1843 |
| 主要语言 | TypeScript |
| 许可协议 | MIT（Copyright (c) 2023 cxOrz） |
| 分类 | 签到专项 |
| 本地镜像 | site/repos/cxOrz__chaoxing-signin/ |

## 项目定位

以 Node.js 命令行签到为核心，再用 React + Koa 扩成可以部署到服务器的 Web 版。功能覆盖普通、拍照、手势、位置、签到码、二维码六类签到，并额外提供「监听模式」：登录环信 IM，一有签到消息立即自动完成。README 说明自 2023.6.10 起不再维护，交由社区接手。

## 实现原理

### 登录方式

`POST https://passport2.chaoxing.com/fanyalogin`（`apps/server/src/configs/api.ts` 的 `LOGIN`），登录前先 `GET` 移动版登录页。多用户凭据持久化在 `configs/storage.json`。文件头 `api.ts` 把所有接口集中成常量表，便于对照：`PRESIGN`、`ANALYSIS`、`PPTSIGN`、`PPTACTIVEINFO`、`COURSELIST`、`BACKCLAZZDATA`、`ACTIVELIST`、`PANTOKEN`、`PANUPLOAD` 等。

### 任务点处理

不含课程任务点，只做活动签到：

- **活动发现**：`GET mobilelearn.chaoxing.com/v2/apis/active/student/activelist`，只处理 `status=1` 且发布在 2 小时内的活动；同时有多个时只签最新一条。
- **普通 / 手势 / 签到码**：`apps/server/src/functions/general.ts` 走 `GET pptSign/stuSignajax`，带 `activeId`、`uid`、`latitude=-1&longitude=-1`、`appType=15`、`fid`、`name`；手势值与签到码作为参数带上，不做破解。
- **位置签到**：`functions/location.ts`，提交地址与经纬度。
- **拍照签到**：`functions/photo.ts`，先把照片上传 `pan-yz.chaoxing.com`（`api/token/uservalid` 取 `_token`，再 `/upload` 拿 `objectId`），README 建议把图命名为 `0.jpg` 放在云盘根目录。
- **二维码签到**：`functions/qrcode.ts`，用户输入二维码里的 `enc`（UI 版可直接选图解析）；`tencent.qrcode.ts` 可选调用腾讯云 OCR 识别图片。
- **监听模式**（`monitor.ts`）：用环信 WebIM（`utils/websdk3.1.4.js`，`wss://im-api-*.easecdn.com/ws`）以 `im.chaoxing.com` 身份登录，从 IM 消息里识别签到并即时调用对应签到实现；可再推 QQ 机器人（go-cqhttp 正向 WebSocket）、邮件或 pushplus。

## 使用方式

Node.js > 18.14。`pnpm install` 后：根目录 `pnpm dev`（前后端开发）、`pnpm build`、`pnpm start`（手动签到）、`pnpm serve`（起接口）、`pnpm monitor`（监听自动签）；也可在 `apps/server` 内单独执行。Docker 镜像 `ghcr.io/cxorz/chaoxing-signin:latest`，映射 80 与 5000 端口。二维码/位置/拍照签到的准备步骤 README 有详细说明，腾讯云 OCR 需在 `env.json` 配 `SecretId`/`SecretKey`。

## 目录结构

- `apps/server/src/`：`configs/api.ts`（接口表）、`configs/prompts.ts`（交互问答）、`functions/`（general、location、photo、qrcode、tencent.qrcode、activity、user、cq）、`monitor.ts`、`serve.ts`、`index.ts`、`utils/`（含环信 websdk）。
- `apps/web/`：React + Material UI 前端。
- `packages/crypto-js`、`packages/tsconfig`、`packages/eslint-config-custom`：内部包。
- `Dockerfile`、`nginx.conf`、`DockerGuide.md`、`turbo.json`、`pnpm-workspace.yaml`。

## 许可协议

MIT，允许商用、修改、再分发，保留版权声明即可。README 仅附「仅供交流学习、请勿商用」的免责声明。

## 风险提示

已停止维护（README 自述 2023.6.10 起），学习通接口改动后大概率需要自行修。凭据落在本地 `storage.json`，多用户场景下等于集中存放多份账号。监听模式 README 建议只挂 2～4 小时，隐含被风控的风险。拍照签需先把照片传到超星云盘，二维码与位置签到本质是伪造到课证据，属明确违规。腾讯云 OCR、go-cqhttp 等外部依赖均需自备密钥或自建服务。
