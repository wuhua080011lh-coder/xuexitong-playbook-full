# Khihl-lucky/ChaoXing-AutoAnswer

> DeepSeek 原生多模态驱动的答题脚本

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/Khihl-lucky/ChaoXing-AutoAnswer |
| Star | 26 |
| 主要语言 | JavaScript |
| 许可协议 | MIT |
| 分类 | 题库与答题 |
| 本地镜像 | site/repos/Khihl-lucky__ChaoXing-AutoAnswer/ |

## 项目定位

一个万行量级的油猴脚本（版本 3.0.43），卖点是「一个 DeepSeek API Key 走完全流程」：文本题走文本模型、图片题由 `deepseek-flash` 原生多模态识别，不必自建题库。与同类差异在可控性——默认不自动开工，拿不到可信状态就停下提示而非假装完成。覆盖视频、音频、测验、作业、文档/PPT、阅读、读书、速课、直播、讨论区、考试与 AI 实践任务链。

## 实现原理

### 登录方式

不处理登录。按 `@match *://*.chaoxing.com/*` 注入并复用浏览器会话；`@connect` 只放行 `api.deepseek.com`、`chaoxing.com`、`zhibo.chaoxing.com`、`groupweb.chaoxing.com` 与几个镜像域名。

### 任务点处理

- 页面分发：`ne21RunCurrentPage()` 按 URL 与 DOM 判断页面类型，再进 `missonStart`（课程）、`missonExam`（考试）、`missonHomeWork`（作业）、`tcBoot`（任务链）；课程页解析 `mArg` 并按模块路径与 objectid 配对 iframe。
- 视频 / 音频：页面内播放、倍速、静音，轮询完成标记并检测人脸弹窗；拿错 iframe 时 8 秒快速失败。不走协议心跳，故不含 `enc` 与 `playingTime`。
- 测验 / 作业：AI 搜题，答案三级降级——精确 → Levenshtein → 字母回退；阅读/完形填空自动展开子题；提交前校验未作答，默认不自动提交。字体反爬用 `@require` 的 TyprMd5 加 `Table` 资源还原 `font-cxsecret`。
- 文档 / PPT / 阅读：递归 iframe 逐屏滚动、触底提交，45 秒超时与跨域降级；读书 / 速课 / 直播调对应接口上报。
- 考试：整卷预览模式自动答题，**不自动交卷**，提交前列出未作答题目。
- 讨论区 / AI 实践任务链：讨论区 AI 自动回复；任务链按「节点合格分（默认 61）」迭代重做，可自动生成并上传实验报告。
- 签到：不支持（检索不到 `activelist`、`stuSignajax`）。

## 使用方式

1. 安装 Tampermonkey，装 `chaoxing-autoanswer.user.js`（README 给了 Raw 与两个 ghproxy 镜像）；
2. 打开学习通页面 → 浮窗「设置」→ 填 DeepSeek API Key（文本与图片共用）；
3. 进入课程页点浮窗 `▶ 开始`。参数含倍速（平台禁用时回退 1×）、复习模式、搜题间隔、好学生模式、相似度匹配、自动提交/强制提交与 AI 实践分组。

无构建步骤，改完 `.user.js` 在油猴里加载本地文件即可调试。

## 目录结构

- `chaoxing-autoanswer.user.js`：全部逻辑（元数据、浮窗 UI、页面分发、任务处理器、DeepSeek 调用、字体解码）。
- `assets/readme/`：hero 与流程图 SVG；`CHANGELOG.md`、`UI-HANDOFF.md`：更新记录与 UI 交接。

## 许可协议

MIT（LICENSE 为 MIT 全文）。允许商用与再分发，保留声明即可；README 免责声明只限定用途，未构成额外许可限制。

## 风险提示

API Key 存在脚本存储里（`GM_setValue`），浏览器配置被导出即泄露；图片题干以 base64 上传给模型服务。答案是模型生成，不保证正确率，开自动提交可能直接交低分卷。考试辅助虽不自动交卷，仍属学术诚信灰区；「每日三页弹窗」与赞助二维码属作者变现设计。依赖 `gptjs.808860.xyz` 等第三方 CDN，供应链需留意。
