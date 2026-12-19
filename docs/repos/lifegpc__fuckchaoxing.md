# lifegpc/fuckchaoxing

> 超星/智慧树浏览器扩展：倍速与下载

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/lifegpc/fuckchaoxing |
| Star | 363 |
| 主要语言 | JavaScript（Chrome 扩展 MV2） |
| 许可协议 | GPL-3.0 |
| 分类 | 浏览器脚本 |
| 本地镜像 | site/repos/lifegpc__fuckchaoxing/ |

## 项目定位

一个装进浏览器就能改播放器的扩展，不碰题库、不答题，只做「播放侧」的事：倍速、锁定倍速、强制继续播放、切画质、换原始播放器、下载视频与字幕、把整本书的图片页打包成 PDF。除了超星，还顺手支持智慧树（`studyh5.zhihuishu.com` 与 `stuonline.zhihuishu.com`）。README 极简，功能说明被引导到 Releases 页面。

## 实现原理

### 登录方式

不使用账号密码。扩展以「已登录的浏览器会话」为前提，`manifest.json` 只申请 `*.chaoxing.com`、`*.edu.cn`、`*.5read.com`、`*.zhihuishu.com` 等域名的 host 权限与 `storage`、`tabs`、`notifications`，所有请求沿用页面 Cookie。

### 任务点处理

- 视频：内容脚本注入 `studentstudy*` 页面（`js(origin)/videofuck.js`，同时加载 `md5.min.js`）。核心是 `fuckvideo()` 里接管播放器，面板提供播放速度输入框 + 锁定倍速（`v.playbackRate`）、自动播放、显示/隐藏原控制条、显示弹题答案、下载视频、下载字幕、切换画质（`tzschange` 换 `v.src` 并保留 `currentTime`）。
- 进度上报：`sendup(drag, time)` 直接向 `mArg.defaults.reportUrl` 请求 `/{dtoken}?clazzId=&playingTime=&duration=&clipTime=0_<duration>&objectId=&otherInfo=&jobid=&userid=&isdrag=&view=pc&enc=&rt=&dtype=Video&_t=`，其中 `enc = md5("[clazzId][userid][jobid][objectid][time*1000][d_yHJ!$pdA~5][duration*1000][0_duration]")`，`isdrag` 取 0 播放 / 2 暂停 / 3 播完 / 4；返回 `isPassed` 后把节点标记为已完成。
- 视频弹题：只在播放器里提供「勾选问题答案」按钮，把选项显示出来，不做自动作答。
- 电子书：`readsvr-dx.chaoxing.com/n/readsvr/book/mooc/*` 与 `resapi.chaoxing.com/innerurlNew?...` 注入 `bookfuck.js`，解析 `#bookinfo`、`#Readweb` 章节信息，配合 `js/bookimg.js` 在隐藏的 `5read.com/image/ss2jpg.dll` 页抓图，用 JSZip + FileSaver 打包下载。
- 作业：`work/doHomeWorkNew*` 注入 `homeworkfuck.js`，只对 UEditor 富文本 iframe 加一个「文本框控制面板」，不涉及答案。
- 章节测验、考试、签到：README 未说明，源码中未见实现（全仓库搜不到测验/题库相关逻辑）。

## 使用方式

推荐直接从 Chrome 网上应用店安装（README 给了商店链接）。源码方式需自行构建：`manifest.json` 引用的是 `js/*.js`，而仓库里只有 `js(origin)/*.js`，须用 Google Closure Compiler 把 `js(origin)` 压缩输出到 `js`，再「加载已解压的扩展程序」。第三方库已内置：jQuery、FileSaver、JSZip、JavaScript-MD5。

## 目录结构

- `manifest.json`：MV2 声明，7 组 content_scripts 对应章节学习页、电子书、课程页、作业页、智慧树视频、独立视频页、智慧树 PPT。
- `js(origin)/videofuck.js`：约 130 KB 的播放器接管主体；`videoalone.js` 处理独立视频页。
- `js(origin)/background.js`、`notice.js`：后台与通知；`settings.js`：带版本号迁移的设置读写。
- `js(origin)/bookfuck.js`、`bookimg.js`、`downloadbook.js`、`downloadsub.js`：书籍与字幕下载。
- `js(origin)/coursefuck.js`、`homeworkfuck.js`、`zhsvideofuck.js`、`zhfuckembedppt.js`：课程专题面板、作业编辑器面板、智慧树视频与 PPT。
- `options.html`、`license.html`、`css/`、`ico/`：选项页、弹窗与样式资源。

## 许可协议

GPL-3.0。可自由使用与修改，但分发衍生作品必须同样以 GPL-3.0 开放源码，允许商用但需保留协议与版权声明。

## 风险提示

- README 与代码不一致：README 说 JS 从 `js(origin)` 经 Closure Compiler 输出到 `js`，但仓库中不存在 `js/`，`manifest.json` 引用的 `js/*.js` 全部缺失——直接「加载已解压的扩展」会因脚本 404 完全失效，只能用商店版或 Releases 构建产物。
- 进度上报的 `enc` 使用固定盐 `d_yHJ!$pdA~5` 且 `isdrag=4` 一次性提交满时长，属于篡改学习进度，配合倍速使用被判定刷课的概率很高。
- 电子书下载依赖隐藏标签页抓图和第三方图片服务，页面结构一变即失效；仓库更新长期停滞，稳定性无保证。
