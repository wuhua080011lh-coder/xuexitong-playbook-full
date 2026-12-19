# kuizuo/chaoxing-sign

> Nuxt 全栈网页版签到站，含 IM 自动监听

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/kuizuo/chaoxing-sign |
| Star | 209 |
| 主要语言 | TypeScript（Nuxt 3 + Vue 3） |
| 许可协议 | MIT |
| 分类 | 签到专项 |
| 本地镜像 | site/repos/kuizuo__chaoxing-sign/ |

## 项目定位

把签到做成了可部署的多用户网站：登录后管理多个学习通账号、看课程与活动列表、逐个或一键签到，还能给账号打开「监听」，由服务端保持环信 IM 连接，收到签到推送后自动完成并记入签到历史。相比同类脚本，它是唯一做到「前端扫码签到 + 数据库存历史 + 多用户鉴权」的完整 Web 应用，代价是需要 PostgreSQL 与 HTTPS。

## 实现原理

### 登录方式

两层登录：站点自身用 `next-auth`（`@sidebase/nuxt-auth`）注册/登录；学习通账号在 `server/protocol/cx/index.ts` 的 `Cx.login()` 里，用手机号正则校验后 GET `https://passport2.chaoxing.com/api/login?name=&pwd=&schoolid=&verify=`，Cookie 交给 `tough-cookie` 的 CookieJar 维护，随后 GET `http://i.chaoxing.com/base` 补全头像与站点名。账号经 `server/api/cx/login.post.ts` 写入 Prisma 的 `CxAccount`（含 `username`、`password` 字段），单账号最多登录 6 个学习通账号。

### 任务点处理

- 课程：POST `http://mooc1-1.chaoxing.com/visit/courselistdata`，cheerio 解析 `.course` 拿 `courseid`/`clazzid`/`cpi`。
- 活动列表：`https://mobilelearn.chaoxing.com/v2/apis/active/student/activelist?fid=&courseId=&classId=`；活动详情：`https://mobilelearn.chaoxing.com/newsign/signDetail?activePrimaryId=&type=1`。
- 预签到（`preSign`）：先 GET `https://mobilelearn.chaoxing.com/newsign/preSign`（`activePrimaryId`、`general=1`、`sys=1`、`ls=1`、`appType=15`、`ut=s`，若活动 `ifRefreshEwm` 还要带 `rcode=SIGNIN:aid=...&code=...&enc=...`），再依次请求 `pptSign/analysis?aid=` 与 `pptSign/analysis2?code=` —— 代码注释明确写「两条必要请求！位置签到必备」。
- 签到提交：统一走 `pptSign/stuSignajax`，`signNormal`（普通/拍照前判别）、`signCode` 与 `signGesture`（都先 `widget/sign/pcStuSignController/checkSignCode` 校验再提交）、`signPhoto`（带云盘 `objectId`）、`signLocation`（`address` + 经纬度 + `ifTiJiao=1`）、`signQrCode`（带 `enc`）。
- 类型枚举：`SignTypeEnum` 0 普通、2 二维码、3 手势、4 位置、5 签到码；`ActivityTypeEnum` 还列出了抢答 4、投票 6/43、作业 19、随堂练习 42 等，但仅作枚举，未实现答题。
- 自动监听：`server/protocol/easemob/index.ts` 建 IM 连接，`server/utils/monitor.ts` 收到 `atype === Sign` 的消息后随机延迟（`setting.delay` 或 3–8 秒）调用 `handleSign`，并把结果写入 `SignLog`。
- 视频、文档、章节测验、作业提交：README 未说明，源码中未见实现。

## 使用方式

`pnpm install` → 复制 `.env.example` 为 `.env` 并填 `DATABASE_URL`（PostgreSQL）→ `npx prisma db push` → `pnpm run dev`；生产用 `npm run start:pm2`（端口 8050，配 Nginx 反代且必须设置 `AUTH_ORIGIN`，并上 HTTPS，否则摄像头扫码不可用）或 `docker buildx build . -t chaoxing-sign:latest`（注意 `node_modules` 要拷进镜像，因为 Prisma client 产物在里面）。不推荐部署到 Vercel/Netlify，README 说明服务器在境外会导致请求很慢。

## 目录结构

- `server/protocol/cx/`：超星协议核心（登录、课程、活动、各类签到、`cx.d.ts` 类型），带 vitest 用例。
- `server/protocol/easemob/`、`server/utils/monitor.ts`：IM 连接与签到消息处理。
- `server/api/cx/`：`login`、`logout`、`accounts/*`（monitor、unmonitor、sign_all、sign_by_code、sign_by_gesture、sign_by_qrcode、update_setting）、`courses/*`（activities、sign）。
- `prisma/schema.prisma`：`User`、`CxAccount`、`Course`、`SignLog` 四张表。
- `components/`、`pages/`、`stores/`：Vue 前端，含 `QrCodeSignModal`、`CodeOrGestureSignModal`、`AccountLoginModal`、`SignHistory`。
- `ecosystem.config.js`、`Dockerfile`、`.env.example`、`vitest.config.ts`。

## 许可协议

MIT（Copyright (c) 2023-PRESENT）。允许使用、修改、分发与商业使用，需保留声明；README 另写「仅作为个人技术专研，仅供学习参考，不得用于商业用途」，与 MIT 的授权范围存在张力，实际以 LICENSE 为准。

## 风险提示

- 数据库 `CxAccount.password` 是明文字段，登录接口还用 GET 把 `pwd` 放在查询串里（会被网关/日志记录），自建时必须自己再加密与脱敏。
- 位置签到、二维码代签、拍照上传均为伪造出勤；`SignLog` 会长期保留签到历史与账号信息。
- 依赖 PostgreSQL 与 8050 端口常驻，官方说明「云端 IP 可能被拒」，实际需要国内家宽或合适出口。
- 前端扫码依赖 HTTPS 与摄像头权限；部署到 Vercel 一类平台体验极差，README 已明确不推荐。
