# CodFrm/cxmooc-tools

> 多平台网课浏览器扩展与油猴脚本

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/CodFrm/cxmooc-tools |
| Star | 2783 |
| 主要语言 | TypeScript |
| 许可协议 | MIT（LICENSE 内年份与署名仍为占位符 `[year] [fullname]`） |
| 分类 | 浏览器脚本 |
| 本地镜像 | site/repos/CodFrm__cxmooc-tools/ |

## 项目定位

「网课小工具」：同时支持超星/学习通、智慧树/知到、中国大学 MOOC 的浏览器侧自动化，提供 Chrome/Firefox 扩展与 Tampermonkey 油猴版。相比同期脚本，它的特色是有成套 UI（popup 控制面板、按任务类型生成按钮）、可选「秒过视频」、以及作者自建的远程题库服务。README 用功能勾选表列出视频挂机、倍速、静音、任务答题、自动阅读、自动填验证码、考试与作业答题。

## 实现原理

### 登录方式

不处理登录，复用浏览器已登录状态：扩展以 content script 注入页面，经 `src/background.ts` 与 popup 通信；平台层通过 `Application.GlobalContext` 拿到页面内的播放器与配置对象。没有任何账号密码存储代码。

### 任务点处理

- **视频**（`src/mooc/chaoxing/video.ts`）：hook 播放器的 `sendTimePack(time, callback)`，把上报时间改成 `duration - randNumber(1,2)`，自己拼 `enc`：`[clazzId][userid][jobid][objectId][playTime*1000][d_yHJ!$pdA~5][duration*1000][0_duration]` 再做 MD5，随后 `GET <reportUrl>/<dtoken>`，带 `clipTime`、`otherInfo`、`userid`、`rt=0.9`、`jobid`、`duration`、`dtype=Video`、`objectId`、`clazzId`、`view=pc`、`playingTime`、`isdrag=4`、`enc`，用返回的 `isPassed` 判断是否通过。
- **秒过视频**：控制栏按钮直接以总时长上报，交互前弹「秒过视频会产生不良记录」提示。
- **播放稳定性**：hook `videojs` 的 `ErrorDisplay` 渲染，出错时自动切换 CDN 线路（`localStorage["cdn"]`）；`#video_html5_api` 结束时触发 `complete` 事件推进任务；支持下载字幕。
- **文档 / 阅读 / 讨论**：`chaoxing/read.ts`、`task.ts`、`topic.ts` 分别处理，按 DOM 结构判定完成。
- **章节测验 / 作业 / 考试**（`chaoxing/question.ts`）：解析 `.Zy_TItle`、`.Cy_TItle`、`.Zy_ulTop` 等结构取题干与选项；搜题走 `POST https://cx.icodef.com/v2/answer?platform=`，校验走 `v2/check`，答案上传采集走 `answer?platform=`。题库无结果时可配置「随机选项」兜底。
- **验证码**：`internal/app/vcode.ts` + `mooc/chaoxing/vcode.ts` 监听验证码输入框 `#code` 并回填。

## 使用方式

用户侧：Chrome 商店、Firefox 附加组件、油猴论坛三种安装渠道。开发侧：Node.js + webpack，`npm install` 后 `npm run build`（生产）、`npm run dev`、`npm run tampermonkey`（生成油猴脚本）、`npm run pack`（打 crx）；`npm test` 跑 jest。题库为作者远程服务，不需要自备 token，但也没有离线模式。

## 目录结构

- `src/background.ts`、`src/start.ts`、`src/config.ts`：扩展后台、注入入口与全局配置（`SystemConfig.url` 指向 `https://cx.icodef.com/`）。
- `src/mooc/chaoxing/`：`platform.ts`、`task.ts`、`video.ts`、`question.ts`、`read.ts`、`topic.ts`、`vcode.ts`、`course.ts`。
- `src/mooc/zhihuishu/`、`src/mooc/course163/`：另两个平台的实现。
- `src/internal/`：`app/`（业务）、`utils/`（hook、日志、配置）、`pack-crx.ts`。
- `src/tampermonkey/`：油猴打包入口；`src/views/`：popup 页面；`docs/`：VuePress 使用文档；`tests/`：jest 用例。

## 许可协议

MIT，允许商用与再分发。但 README 另有一段更强的免责声明：开发者未授权任何组织或个人将本项目用于商业或盈利活动，使用即视为同意全部条款。

## 风险提示

题库是作者自建远程服务，题干会发往 `cx.icodef.com`，答案还会被回传采集，数据外发范围需自行评估。「秒过视频」由脚本作者自己标注「会被后台检测」，属高风险操作。内置考试答题功能，违规性质明确。MIT 与 README 的「不得商用」声明存在冲突，商用前须澄清授权。脚本依赖 `Application.GlobalContext`、`videojs` 等页面内部对象，平台升级即可能整体失效。
