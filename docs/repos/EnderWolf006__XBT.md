# EnderWolf006/XBT

> 三端协同的学习通代签系统（Web + Go + Android）

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/EnderWolf006/XBT |
| Star | 162 |
| 主要语言 | TypeScript（Web）/ Go（Server）/ Kotlin（Android） |
| 许可协议 | GPL-3.0（仓库 `LICENSE` 为 GPLv3 全文；README 徽章写的是 "Private"，以 LICENSE 为准） |
| 分类 | 签到专项 |
| 本地镜像 | site/repos/EnderWolf006__XBT/ |

## 项目定位

「学不通 2.0」把学习通签到做成了一个可多人协作的服务：Go 后端持有每个同学的学习通会话，Web 页面负责选课、看活动、勾人代签，Android 壳只是 WebView 加原生扫码。与多数单机脚本不同，它的核心价值是**账号池 + 白名单权限**——一个人可以替同班多个已托管账号签到，签到记录写入 PostgreSQL 并标注「谁替谁签」。项目完全不涉及刷课，只做签到。

## 实现原理

### 登录方式

`Server/internal/xxt/client.go` 的 `PreLogin` 直接打 `https://passport2.chaoxing.com/fanyalogin`，`uname`/`password` 用 AES-128-CBC 加密（`encryptXXTByAES`，key 取自 `config.yaml` 的 `chaoxing_aes_key`，IV 即密钥本身），`fid=-1`。登录成功后 GET `http://i.chaoxing.com/base` 用正则抓昵称与头像，并从 Cookie 的 `UID` 取用户 ID。会话以 CookieJar 形式存在内存 `sessions` map 中，24 小时后自动重登；账号密码用 `credential_secret` 派生密钥做 AES-GCM 加密后落库（`service/crypto.go`）。

### 任务点处理

仅签到，视频/文档/测验/作业在源码中均无实现。

- 课程列表：`https://mooc1-api.chaoxing.com/mycourse/backclazzdata?view=json&getTchClazzType=1`，从 `courseSquareUrl` 里解析 `courseId`/`classId`。
- 活动列表：`https://mobilelearn.chaoxing.com/ppt/activeAPI/taskactivelist?courseId=&classId=`，只保留 `activeType==2` 或名称含「签到」的项。
- 活动详情：`https://mobilelearn.chaoxing.com/newsign/signDetail?activePrimaryId=&type=1`，读 `otherId` 当签到类型、`ifRefreshEwm` 判断是否二维码。
- 签到类型常量：普通 0、二维码 2、手势 3、位置 4、签到码 5，最终都落到 `https://mobilelearn.chaoxing.com/pptSign/stuSignajax`。
- 二维码：先调 `newsign/preSign`（`rcode=SIGNIN:aid=&source=15&Code=&enc=`），再走 `pptSign/analysis` → 正则取 `code='\+'xxx'` → `pptSign/analysis2`；`stuSignajax` 带 `enc`。源码注释明确说明二维码 `enc` 可能一次性，所以首发直接带 `validate`，不重试。
- 手势：先在 `widget/sign/pcStuSignController/checkSignCode?activeId=&signCode=` 校验，`result==1` 才提交 `signCode`。
- 位置：`address`/`latitude`/`longitude` + `ifTiJiao=1`；二维码变种会把经纬度塞进 `location` JSON（含 `mockData.description`）。
- 拍照：先取 `https://pan-yz.chaoxing.com/api/token/uservalid` 的 `_token`，multipart 传到 `pan-yz.chaoxing.com/upload` 拿 `objectId`，再以普通签带上 `objectId`。
- 滑块验证码：`internal/xxt/captcha.go` 请求 `captcha.chaoxing.com/captcha/get/verification/image`（`captchaId` 硬编码、`type=slide`），下载底图与缺口图后本地做像素梯度匹配（`detectSlideXCandidates`），不依赖外部打码平台。

## 使用方式

需要 Node 20+、Go 1.25+、PostgreSQL 14+。先 `psql -f Server/init.sql` 建表，`cd Server && go run ./cmd/server`（默认 `:3030`），再 `cd Web && npm install && npm run dev`（`5173`，Vite 已把 `/api` 代理到后端）。配置在 `Server/config.yaml` 与 `Web/config.yaml`，后者含位置签到预设点。Android 端 `./gradlew assembleDebug`，壳的目标地址写在 `strings.xml` 的 `target_url`。

## 目录结构

- `Server/cmd/server/main.go`：后端入口（Gin + GORM）。
- `Server/internal/xxt/`：学习通协议层，`client.go` 会话与签到、`captcha.go` 滑块、`crypto.go` AES 登录加密。
- `Server/internal/{handler,service,middleware,model,db}/`：HTTP 层、代签业务、JWT、GORM 模型。
- `Server/init.sql`、`config_example.yaml`、`API.md`：建表、配置样例、接口文档。
- `Web/src/{pages,components,store}/`：React 19 页面、组件、Zustand 账号状态。
- `Android/`：Compose + CameraX 的 WebView 壳，通过 JS Bridge 提供原生扫码。

## 许可协议

GPL-3.0，允许商用与再分发，但衍生作品需同样以 GPL 开源并保留版权声明。README 另有免责声明，写明仅用于技术研究。

## 风险提示

本质是**代签系统**：需要把同学账号密码托管到自己的服务器上，集中存储的凭据一旦泄露影响面很大，虽然用了 AES-GCM 加密，但密钥就写在 `config.yaml` 里。默认配置 `allow_insecure_tls: true`、示例中直接给了明文 DSN 与占位密钥，不改就上线风险很高。README 自己也写明「白名单为空时首个登录用户自动成为管理员」，部署到公网等于把管理员权限先到先得。功能层面还包含虚拟定位/伪造地点、滑块自动识别与并发代签，属于平台风控重点打击行为。
