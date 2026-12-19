# purpleru/AutoStudy

> Express + MongoDB 的网课刷取服务

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/purpleru/AutoStudy |
| Star | 338 |
| 主要语言 | JavaScript（Node.js / Express） |
| 许可协议 | ISC |
| 分类 | 协议自动化 |
| 本地镜像 | site/repos/purpleru__AutoStudy/ |

## 项目定位

把刷课做成了本地 Web 服务：浏览器打开 `http://127.0.0.1:3001`，填账号密码提交，后端用协议请求把课程里的视频任务点标记完成。README 称支持超星学习通与「柠檬学堂 / 柠檬文才」两个平台，是本清单里少见的「前后端一体 + 数据库」形态，适合对照学习路由分层怎么写。

## 实现原理

### 登录方式

`modules/chaoxing/api/login.js`：POST `http://passport2.chaoxing.com/fanyalogin`，`fid=-1`，密码用 `crypto-js` 的 DES 加密（密钥 `u2oh6Vu^HWe40fj`），成功后 GET `http://i.chaoxing.com` 跟随 `Location` 再取一次，把合并后的 Cookie 用 `set-cookie-parser` 归一化，最后 `createUser()` 落地到 MongoDB（`user`、`password`、`cookie` 三个字段）。

### 任务点处理

- 课程项：`api/courseList.js` 拉章节列表，`automatic.js` 里 `getSubjects()` 过滤 `isPass` 为真（已完成）的项，只留未完成的。
- 附件：`api/attachment.js` 逐章节取 `knowledge/cards` 里的 `attachments` 与 `defaults`，`getAttachments()` 只保留 `attachments.length > 0` 的组。
- 视频：`saveStatus.js` 先用 `https://mooc1.chaoxing.com/ananas/status/{objectId}?k=<fid>&flag=normal` 取 `dtoken`、`duration`，再请求 `reportUrl/{dtoken}?clazzId=&playingTime=<duration>&duration=&clipTime=0_<duration>&objectId=&otherInfo=&jobid=&userid=&isdrag=4&view=pc&enc=&rt=0.9&dtype=Video&_t=`；`enc = md5("[clazzId][userid][jobid][objectId][duration*1000][d_yHJ!$pdA~5][duration*1000][0_duration]")`，返回 `isPassed` 才算成功，否则 `count--` 重试同一附件。
- 非视频附件：`saveStatus()` 开头用 `/video|\.mp4/` 判断，命中不了就直接跳过并递归下一个附件——即文档、阅读、直播、图书都不处理。
- 章节测验、作业、考试、签到：README 未说明，源码中未见实现。

## 使用方式

`npm install` → 本地跑起 MongoDB → `node server.js`（README 里误写成 `servr.js`）→ 访问 `http://127.0.0.1:3001`。端口写死在 `server.js` 的 `3001`。依赖：`express`、`cookie-parser`、`mongoose`、`crypto-js`、`md5-node`、`cheerio`、`cookie`、`set-cookie-parser`。

## 目录结构

- `server.js`：Express 入口，挂载静态 `public/`、`/chaoxing`、`/lemonSchool` 三块路由。
- `modules/chaoxing/`：`chaoxingRoute`、`chaoxingRequest`（带 Cookie 的请求封装）、`crypto.js`（DES）、`api/` 下 `login`、`courseList`、`course`、`attachment`、`saveStatus`、`automatic`。
- `modules/lemonSchool/`：柠檬学堂的 `lemonSchool.js`、`autoPlay.js`、`crypto.js`、`lemonRequest.js`。
- `mongo/`：`mongodb.js` 连接、`chaoxing.js` 用户模型与 `createUser` upsert。
- `tools/`：`HttpRequest.js`、`request.js`、`tools.js` 等通用请求与工具函数。
- `public/`、`upload/`：前端页面与演示截图。

## 许可协议

ISC，属于宽松许可，允许商用、修改与再分发，只需保留版权与许可声明。README 另有声明：仅供学习使用，请勿商业化或用于破坏版权。

## 风险提示

- MongoDB 里明文存 `user`（手机号）与 `password`，数据库被读即账号全失。
- 登录态与刷课队列都在进程内存（`queue[uname]`），服务重启即丢；`automatic.js` 每 5 秒错峰起一轮任务，多课程并发时对平台压力不小。
- 只支持视频，README 却笼统说「快速完成你的大学课程」，能力被夸大；README 还留了作者微信号与 API 文档站，属于引流入口，部署前建议先审代码。
- 依赖 MongoDB 与 Node 环境，`mongoose` 锁在 5.x，新版 Node 上可能装不上。
- 「98% 准确率」「毫秒级响应」一类宣传出现在同生态的题库 API 仓库里，本项目 README 无任何基准数据。
