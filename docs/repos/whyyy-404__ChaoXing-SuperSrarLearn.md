# whyyy-404/ChaoXing-SuperSrarLearn

> 大而全的学习通全能油猴脚本

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/whyyy-404/ChaoXing-SuperSrarLearn |
| Star | 32 |
| 主要语言 | JavaScript |
| 许可协议 | GPL-3.0-or-later（LICENSE 为 GPLv3 全文） |
| 分类 | 浏览器脚本 |
| 本地镜像 | site/repos/whyyy-404__ChaoXing-SuperSrarLearn/ |

## 项目定位

单文件巨型油猴脚本（`学习通脚本.js` 约 986KB，版本 5.2.8），主打「一键挂机」：视频、文档、测验、考试、AI 搜题、可调正确率、掉线自动登录都塞进一个脚本，并注入基于 Vue + Element UI 的面板。脚本头保留了 `@original-script`（脚本猫 3321）与原作者署名，README 链接也指向另一个 fork，说明本仓库是二次分发而非原创起点。

## 实现原理

### 登录方式

脚本在已登录页面内运行，额外提供「掉线自动登录」：手机号与密码存在 `GM_getValue('phoneNumber')` / `GM_getValue('password')`，掉线时调 `passport2-api.chaoxing.com` 的 `loginregister` 接口补登录态。面板设置也走 `GM_setValue`（如 `accuracy`、`unrivalrate`、`tiku_adapter`）。

### 任务点处理

- 视频：拼接 `[classId][UID][jobid][objectId][playTime*1000][d_yHJ!$pdA~5][duration*1000][0_duration]` 取 MD5 作为 `enc`，请求 `reportUrl + '/' + dtoken`；支持自定义倍速、静音，以及关闭视频资源加载省流量。
- 文档：`ananas/job/document` 上报完成。
- 章节测验：先搜题再按「正确率阈值」决定是否提交。`accuracy = GM_getValue('accuracy', 80)`，注释写明「正确率在规定之上并且允许自动提交时才会提交答案」，否则只填空让人复核。题库两层：可配置的 `answerApi.tikuAdapter`（地址取 `GM_getValue("tiku_adapter")`）与内置 `ctUrl = https://cx.icodef.com/wyn-nb?v=4`；连不上时面板内嵌 FastGPT 分享页 iframe 供手动查题。
- 考试：README 与脚本描述都宣称支持，源码有独立考试分支与 `自动提交` 开关。能确认的是「自动填答」，是否交卷由设置决定，属高风险功能。
- 签到：未找到任何签到接口（`stuSignajax`、`activelist` 命中数为 0），即不支持签到。

## 使用方式

1. 安装 Tampermonkey 或 ScriptCat，从 GreasyFork / 脚本猫安装，或把 `学习通脚本.js` 拖进脚本管理器；
2. 打开学习通网页版进入课程，右下出现功能面板；
3. 在面板里设置倍速、答题正确率、题库地址、AI 接口。

脚本通过 `@require` 加载 jQuery、axios、cryptico、Vue、Element UI（多为国内 CDN），这些域名需可达。

## 目录结构

- `学习通脚本.js`：全部逻辑（元数据、注入面板、视频/文档/测验/考试、题库适配）。
- `README.md`、`弹窗功能面板.png`、`LICENSE`（GPLv3 全文）。

## 许可协议

GPL-3.0-or-later，元数据里同时标注 `@license` 与 `@original-license`：允许商用与再分发，但衍生代码必须开源并保留原作者署名。本仓库大量内联第三方 CDN 代码，实际权属较混杂。

## 风险提示

脚本会保存学习通账号密码以实现自动重登，`@connect *` 通配任意域名，等于把凭据暴露面交给脚本自身；源码还留着 `http://14.29.190.187:54223/` 这类硬编码 IP 中转。近 1MB 的单文件难以逐行审计，并混有推广入口（`@contributionURL` 指向个人站点、README 留微信与赞赏）。考试自动填答涉及学术诚信，风险最高；第三方 CDN 被替换也会影响运行安全。
