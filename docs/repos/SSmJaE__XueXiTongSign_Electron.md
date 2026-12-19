# SSmJaE/XueXiTongSign_Electron

> Electron 版学习通签到小工具，带头任务队列与 IM 推送

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/SSmJaE/XueXiTongSign_Electron |
| Star | 80 |
| 主要语言 | TypeScript（Electron + Vue 2） |
| 许可协议 | GPL-3.0（`package.json` 声明，仓库无 LICENSE 文件） |
| 分类 | 签到专项 |
| 本地镜像 | site/repos/SSmJaE__XueXiTongSign_Electron/ |

## 项目定位

2021—2022 年的一个桌面版签到器：Electron + Vue 2 + Element UI，把「选课 → 建监控任务 → 到点抓活动 → 自动签到 → 推送到 QQ」串成一条流水线。和同时期的一堆网页/命令行脚本相比，它少见地做了**课程维度的时间窗调度**（按上课周期+上课时间自动合并监控区间，避免全天轮询）和 **OneBot 机器人推送**（签到结果直接发到 QQ 群/好友）。README 很短，功能描述基本只有四段。

## 实现原理

### 登录方式

`src/main/requests.ts` 的 `login()` 直接 `POST https://passport2-api.chaoxing.com/v11/loginregister`，表单为 `uname=<手机号>&code=<密码>`（**明文密码，不做任何加密**），用 `axios-cookiejar-support` + `tough-cookie` 接 Cookie，再从 CookieJar 里取 `UID` 作为用户 ID，返回 `{cookie, uid}`。也支持直接粘贴 Cookie：`isCookieValid()` 请求 `http://i.mooc.chaoxing.com/space/?rss=1&catalogId=0&start=0&size=500`，返回体里含「用户登录」即判定失效。

### 任务点处理

只做签到，视频/文档/测验/作业/考试在源码中均无实现。

- **课程列表**：`GET https://mooc2-ans.chaoxing.com/visit/courses/list`（同样带 `rss=1&catalogId=0&start=0&size=500`），前端用 `DOMParser` 解析 `.course.clearfix.catalog_0.learnCourse`，从 `.course-name[title]`、`.courseId`、`.clazzId` 三个节点取名称与 ID。
- **活动列表**：`GET https://mobilelearn.chaoxing.com/ppt/activeAPI/taskactivelist?courseId=&classId=&uid=`，用 Android 客户端 UA（`ChaoXingStudy_3_4.7.4`），只收集 `activeType == 2` 的项。
- **签到类型判定**：`figureSignType()` 请求 `https://mobilelearn.chaoxing.com/v2/apis/active/getPPTActiveInfo?activeId=`，按 `otherId` 分流：2 → `qrcode`、3 → `gesture`、4 → `location`（`ifopenAddress` 为真时附带 `locationText`/`locationLatitude`/`locationLongitude`/`locationRange`），其余按 `ifphoto` 决定 `picture` 或 `normal`。
- **实际签到**：`sign()` 只实现了最基础的一路——`GET https://mobilelearn.chaoxing.com/pptSign/stuSignajax?activeId=&uid=&latitude=-1&longitude=-1&appType=15&fid=0`（Android UA）。也就是说**只有普通签到能真正执行**：没有 `enc`、没有二维码参数、没有经纬度、没有拍照上传，也没有 `preSign`/`analysis` 那套前置流程。
- **类型实现的空壳**：`src/utils/sign.ts` 里 `signNormal`、`signLocation`、`signGesture`、`signPicture`、`signQrcode` 全是空函数体；`figureSignType()` 的 `switch` 四个 `case` 都写成 `case 1`，是明显的未完成代码。以代码为准：多类型签到**未实现**。

### 调度与推送

`utils/watcher.ts` 是一个简易事件总线（`on/emit/off`，`once` 空实现），按 `SignType` 分发。任务与队列用 `lowdb`（`utils/database.ts`）持久化，改任务即时生效。`utils/push.ts` 的 `pushService()` 按「只推签到」或日志等级过滤，命中后调 `pushToOnebot()` 向 OneBot 地址发 `send_group_msg`/`send_private_msg`；ServerChan 的 `pushToServerChan()` 是空实现。

## 使用方式

`yarn`（有 `yarn.lock`）安装后 `npm start`（即 `electron-forge start`）；打包用 `npm run package` / `npm run make`，`package:32` 可出 32 位包。技术栈为 Electron 12、Vue 2.6、Element UI 2.15、Vuex 3、lowdb 1、axios 0.21。使用流程：登录或粘贴 Cookie → 同步课程 → 加入队列或手动签到 → 为每门课建任务（选上课周期与上课时间，监控频率建议 ≥ 60 秒，否则会被平台屏蔽）。

## 目录结构

- `src/main/`：Electron 主进程，`requests.ts` 全部 HTTP 接口，`index.ts` 窗口与 IPC，`im.ts` 即时通信相关。
- `src/renderer/`：Vue 2 渲染层，`pages/{Login,Activities,Table,Log,Push}.vue` 对应登录、活动、队列、日志、推送五个页签。
- `src/renderer/store/`：Vuex 模块（`user`、`task`、`push`）。
- `src/utils/`：`requests.ts`/`sign.ts`（业务）、`watcher.ts`（事件）、`database.ts`（lowdb）、`push.ts`（推送）、`logger.ts`。
- `webpack.*.config.js`、`package.json`：electron-forge + webpack 构建配置。
- `docs/pictures/`：README 截图；`tests/`、`static/`：测试与静态资源。

## 许可协议

`package.json` 写 GPL-3.0，README 也声明「基于 GPL-3.0，完全开源、免费，仅供技术学习和交流」，并明确「未授权任何组织、机构以及个人将其用于商业或者盈利性质的活动」。仓库未附 LICENSE 文件，实际条款以 GPL-3.0 正文为准。

## 风险提示

登录用的是 `v11/loginregister` 这条快速登录接口，**密码明文上送**，且 Cookie 与账号信息存在本地 lowdb 里，没有加密。功能实现远不如 README 描述的「手动签到；自动签到；签到队列」完整——多类型签到只有普通签到这一条真能跑，`sign.ts` 里全是 TODO 与空函数，其中 `switch` 全写 `case 1` 属于能过编译但逻辑必错的问题。仓库 2022 年 4 月后再无提交，`online` 接口与 `mooc2-ans` 页面结构都可能已变。低频轮询虽是作者特意提醒的点，但自动签到本身仍违反平台规则。
