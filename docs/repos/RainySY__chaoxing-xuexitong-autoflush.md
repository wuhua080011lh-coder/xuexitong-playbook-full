# RainySY/chaoxing-xuexitong-autoflush

> 2020 年的 Node 版学习通刷课器，本系列的原始版本

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/RainySY/chaoxing-xuexitong-autoflush |
| Star | 73 |
| 主要语言 | JavaScript（Node.js） |
| 许可协议 | `package.json` 写 MIT，但仓库无 LICENSE 文件 |
| 分类 | 协议自动化 |
| 本地镜像 | site/repos/RainySY__chaoxing-xuexitong-autoflush/ |

## 项目定位

这一版是整个「chaoxing-xuexitong-autoflush」系列的源头（2020 年 3 月发布），后续 `lyj0309` 的重建版、`ZhyMc` 的镜像都从它派生。功能比后来的分支窄得多：只刷视频、不做测验、没有配置文件、没有题库，登录也还停留在「每次都要手输验证码」的阶段。它的价值主要在**把视频心跳的 enc 算法完整写清楚了**，后来的分支基本沿用同一套代码。

## 实现原理

### 登录方式

`loginer.js` 把 base URL 定为 `http://www.xuexi365.com/`（旧的超星学习门户）。流程是死循环：`prompts` 交互问手机号/密码 → `getNumcode()` 拿 `num/code` 的验证码图片（存成 `verifycode.png` 并用 `open()` 打开）→ 人工输入 → `doLogin()` 以 `POST cxlogin?refer=http%3A%2F%2Fi.mooc.chaoxing.com` 提交 `refer_0x001`、`pid=-1`、`fid=9136`、`fidName=超星个人网`、`allowJoin=1`、`isCheckNumCode=1`、`uname`、`password`、`numcode`。判定成功靠 Cookie 里是否出现 `userinfo`，失败则从 `#show_error` 取错误文本抛出。最后从 Cookie 字符串里正则截出 `vc3`、`_uid`、`_d` 三个值拼成后续请求的 Cookie 头。**没有快速登录接口，也不保存 Cookie**。

### 任务点处理

- **章节结构**：`course.js` 用 `mycourse/studentstudycourselist?courseId=&clazzid=` 配合 cheerio 解析 `.cells`/`.ncells`/`h3`/`h4`/`h5` 三级树；`chapterTask.js` 逐章 `POST mycourse/studentstudyAjax`（`courseId`、`clazzid`、`chapterId`、`cpi=0`、`verificationcode=""`）进入章节，再拉 `knowledge/cards?clazzid=&courseid=&knowledgeid=&num=N` 取 `mArg`。
- **视频**：`jobTask.js` 只看 `job.isPassed`，未通过就交给 `player.js`。`Player` 先 `ananas/status/{objectId}?k=9790&flag=normal` 拿 `duration` 与 `dtoken`，然后**不播放**，用 `this.progress += speed * simspeed` 自行推进（`simspeed=100`，循环每 100ms 一次），每累计 60 秒上报一次，播完时以 `isdrag=4` 再报一次；返回体里 `isPassed == true` 即提前结束。
- **enc 计算**：`logger.js` 的 `encode()` 是这一系列的核心。明文拼成 `[clazzId][userid][jobid][objectId][当前毫秒][d_yHJ!$pdA~5][总时长毫秒][0_总时长]`，MD5 取 hex。注释里逐字段解释了 `magicCode` 与单位换算。上报 URL 为 `{reportUrl}/{dtoken}?clazzId=&playingTime=&duration=&clipTime=0_&objectId=&otherInfo=&jobid=&userid=&isdrag=&view=pc&enc=&rt=0.9&dtype=Video`。
- **章节测验、作业、考试、文档、签到**：源码中均无实现。`jobTask.js` 只判断 `isPassed`，没有任何 `workid` 分支，也没有题库目录。

## 使用方式

`git clone` 后 `npm install`、`npm start`。启动后先交互式登录（必须人工看验证码），再输入「刷课速率」（默认 2）。依赖仅 `cheerio@1.0.0-rc.3`、`node-fetch@2`、`tough-cookie@4`、`prompts`、`open`、`clui-live`。README 另提供了作者用 nexe 打包的 exe（微云链接）与「Linux 下也能跑」的说明。

## 目录结构

- `main.js`：入口，登录 → 问倍速 → 交给 `courseTask`。
- `loginer.js`：验证码 + `cxlogin` 登录，裁剪 `vc3/_uid/_d`。
- `net.js`：`node-fetch` + `tough-cookie` 的 HTTP 封装，固定 Chrome 80 UA。
- `course.js` / `courselist.js` / `courseTask.js`：课程、章节树与顶层调度。
- `chapterTask.js` / `jobTask.js`：章节级、任务点级循环。
- `player.js` / `logger.js`：进度模拟与 enc 心跳。
- `imgs/`：README 截图。

## 许可协议

`package.json` 声明 MIT，readme 只写「本程序仅供学习研究程序工程原理」，仓库没有 LICENSE 文件，授权状态不完整。

## 风险提示

仓库最后更新停在 2020-03，README 里的仓库地址还写着旧的 `ZhyMc/chaoxing-xuexitong-autoflush`（作者改过名），说明文档长期未维护。登录依赖 `www.xuexi365.com` 与 `cxlogin` 这套老接口，配合 `fid=9136` 的「超星个人网」参数，现在大概率已经失效。倍速是直接乘进模拟进度的，`debug()` 里写死 16 倍，秒刷视频非常容易被风控。整条链路不含任何测验/签到功能，也没有保存登录态，每次运行都要人工过验证码。`package.json` 的 author 字段留的是一个 QQ 邮箱，属于作者个人信息。
