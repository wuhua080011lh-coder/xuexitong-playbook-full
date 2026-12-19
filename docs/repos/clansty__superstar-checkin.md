# clansty/superstar-checkin

> IM 实时推送的签到机器人

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/clansty/superstar-checkin |
| Star | 225 |
| 主要语言 | TypeScript（GitHub 语言统计标注为 Nix） |
| 许可协议 | GPL-3.0 |
| 分类 | 签到专项 |
| 本地镜像 | site/repos/clansty__superstar-checkin/ |

## 项目定位

不做轮询，而是登录学习通的环信 IM，靠 WebSocket 实时收签到推送，收到后延迟 20–35 秒再签到，并用 QQ 机器人把状态发到群里。差异化两点：其一「任意一张二维码都能签」，即使二维码已过期，只要在群里发图即可；其二支持多账号共同签到与按星期配置的位置签到。整体是常驻服务形态，配套 Docker Compose 与 NixOS 模块。

## 实现原理

### 登录方式

账号密码 → `requests/login.ts` POST `https://passport2-api.chaoxing.com/v11/loginregister`（`uname` + `code`），用 `tough-cookie` 存 Cookie 并从 `UID` 取 uid；启动时 `accountsManager.checkCookies()` 先 `validateCookie` 校验，失效才重新登录。Cookie、uid、姓名、学校名通过 `providers/db.ts` 落到 `data/superstar-data.json`（`DATA_DIR` 可改），进程退出时也会回写。

### 任务点处理

- 签到推送：`providers/easemob.ts` 用第一个账号的 Cookie 登录环信；`handlers/handleEasemobMessage.ts` 只处理 `attachmentType === 15` 的消息，`atype` 为 0 或 2，且 `pcUrl`/`url`/`logo`（含 `qd3.png`）或 `title` 里带 sign/checkin/签到 才认定是签到（防止把普通活动误判）。
- 签到类型：`requests/getCheckinDetail.ts` 请求 `https://mobilelearn.chaoxing.com/v2/apis/active/getPPTActiveInfo?activeId=`，按 `otherId` 映射 2=二维码、3=手势、4=位置、默认按 `ifphoto` 分拍照/普通。**手势与签到码没有实现**，遇到手势类型只走普通签到分支。
- 提交：`requests/checkin.ts` 先 GET `https://mobilelearn.chaoxing.com/newsign/preSign`（`activePrimaryId`、`general=1`、`sys=1`、`ls=1`、`appType=15`、`ut=s`），再 GET `https://mobilelearn.chaoxing.com/pptSign/stuSignajax`；公共参数 `uid`、`name`、`clientip`、`useragent`、`latitude=-1`、`longitude=-1`、`fid=200`、`appType=15`。
- 位置签到：`handlers/handleGeoCheckin.ts` 按 `courseId` + `onlyOnWeekdays` 匹配 `config.geoLocations`（`*` 作兜底），参数补 `address` 与 `ifTiJiao=1`；没配位置就退化成不带位置的普通签到并给出警告。
- 二维码签到：群里发图 → `utils/decodeQrCode.ts` 调腾讯云 OCR `QrcodeOCR` 解出 URL → 正则取 `enc` → 带上 `enc` 提交（因此过期二维码也能用）。
- 视频、文档、测验、作业：README 未说明，源码中未见实现。

## 使用方式

三种部署方式：Docker Compose（下载 `docker-compose.yaml` + `config.example.yaml`，改名 `config.yaml` 后 `docker compose up`）、NixOS flake、或本地 `yarn install` → `cp config.example.yaml config.yaml` → `yarn build` → `yarn start`（Node 14+）。配置项：`bot.uin/password/qrlogin/platform/notifyGroups/qrcodeGroups/ignore/data_dir`、`ocr.secretId/secretKey`（腾讯云）、`ignoreCourses`、`geoLocations`、`accounts`（可多账号，第一个用于收推送）。机器人账号需先在 oicq 上登录过。

## 目录结构

- `index.ts`：启动流程，连数据库 → 登录 QQ 机器人 → 校验/刷新 Cookie → 连接环信。
- `providers/`：`config`、`db`、`bot`（oicq）、`easemob`（IM 连接）。
- `requests/`：`login`、`validateCookie`、`getUserInfo`、`getImToken`、`getCheckinDetail`、`checkin`。
- `handlers/`：`handleEasemobMessage`、`handleCheckin`、`handleGeoCheckin`、`handleQrcodeCheckin`、`handleSimpleCheckin`、`attachGroupMessageHandler`。
- `utils/`：`accountsManager`、`genCheckinParams`、`decodeQrCode`、`sleep`、`formatDate`、`getRandomIntInclusive`。
- `Dockerfile`、`docker-compose.yaml`、`flake.nix`、`config.example.yaml`、`config.example.nix`。

## 许可协议

GPL-3.0。可自由使用与修改，分发衍生作品须以同一协议开源，允许商用但需保留版权声明。

## 风险提示

- `config.yaml` 里账号密码是明文，且 Cookie 明文落在 `data/superstar-data.json`，容器/主机权限要收紧。
- 位置签到本质是虚拟定位，二维码共享等同于代签；README 也承认云端机房 IP 可能被学习通拒绝，需要部署在家宽。
- 依赖环信 IM 协议与腾讯云 OCR 两个外部服务，前者随 App 版本变化，后者需自行开通并付费；二维码 OCR 密钥写在配置文件里。
- 只签到，不处理视频/文档/测验，README 的「特色」容易让人误判能力范围；GPL-3.0 意味着二次分发必须开源。
