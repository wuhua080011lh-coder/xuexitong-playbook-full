# March-OwO/Xuexitong-LLM-Assistant

> 纯 AI 作答的学习通油猴脚本，不接题库

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/March-OwO/Xuexitong-LLM-Assistant |
| Star | 82 |
| 主要语言 | JavaScript（Tampermonkey 用户脚本） |
| 许可协议 | MIT |
| 分类 | AI 与 MCP |
| 本地镜像 | site/repos/March-OwO__Xuexitong-LLM-Assistant/ |

## 项目定位

同样脱胎于「超星学习通满分助手」那套油猴脚本，但路线相反：**删掉全部第三方题库，只保留 AI**。作者的主张就写在 README 第一行——「纯 AI 作答，不依赖任何第三方题库」。它面向不想买题库 token、愿意自备大模型 API Key 的个人学生，主打任意 OpenAI 兼容端点都能接，并在提交链上做了不少保守设计。

## 实现原理

### 登录方式

不登录，纯依赖浏览器已有的学习通会话。`@match` 只保留 `*://*.chaoxing.com/*`（作者的注释里特意把 `*.edu.cn` 注释掉，建议学校自建域名改成具体域名），`@run-at document-end`，通过 `unsafeWindow` 调页面原生的 `isUnFinishJob()`、`noSubmit()`、`submitCheckTimes()`。

### 任务点处理

脚本按 URL 路由决定行为：`/mycourse/studentstudy`（含 `mooc-ans`、`mooc2-ans` 变体）走章节流程，`/mooc2/work/dowork` 走作业，`/exam-ans/exam/test/reVersionTestStartNew` 走考试，其他页面不注入悬浮窗。

- **视频**：`#video_html5_api` 就绪后取 `videojs()` 实例，`muted(true)` + `playbackRate(16)` 播放；每秒轮询 `isUnFinishJob()`，为真且被暂停就点播放按钮，为假即判完成；同时劫持 `player.pause` 并挂 `ended` 事件以便播完立刻收尾。
- **文档/PPT**：`contentWindow.scrollTo(0, body.scrollHeight)` 滚到底即算完成。
- **章节切换**：完成后点顶层页面的 `.nextChapter`；并用 `ctx.aborted()` 检测用户手动切章，避免往已失效 DOM 里填答案。
- **测验/作业/考试**：`work()` 先 `decode()` 解字体，再遍历 `.TiMu` 逐题取题干与选项，每题独立请求一次 AI，覆盖单选、多选、判断、填空、简答、名词解释、论述、计算。作答规则按题型分开：选择题只填选项字母，判断题只答「正确/错误」，填空题按空序填。提交由三级兜底触发——函数入口 → `submitCheckTimes()` → 页面真实提交按钮，并递归巡检 `#confirmSubWin` / `.AlertCon02` 一类确认弹层。
- **字体混淆**：`decode()` 取含 `font-cxsecret` 的 `<style>` 里的 base64 字体，Typr 解析后对每个汉字算 `glyphToPath` 的 MD5 片段，查 `@resource` 的 `forestpolice.org/ttf/2.0/table.json`。找不到加密样式时静默返回，不阻塞流程。
- **保守提交**：AI 答案覆盖率低于 50%（题目数 > 2）时不提交，改调 `noSubmit()` 做临时保存；提交失败或结果未确认同样收敛为暂存。源码注释详细记录了只认 `#tempsave` / `onclick*=noSubmit` 这两个暂存入口的原因——曾出现过把「暂存」误点成「提交」的事故。
- **AI 调用**：`chatUrl()` 兼容 `.../chat/completions` 与 `.../v1` 两种写法；`gmRequest()` 超时放宽到 90 秒，遇 429/503 递增等待并最多重试三次；支持 `max_tokens`（默认 4096）、`thinking.type`、`reasoning_effort`。可选「结合网页上下文」，把章节正文截取（默认上限 6000 字，超出保留头 60% + 尾 40%）塞进提示词。
- **签到**：源码中未见签到实现。

## 使用方式

下载 `chaoxing-ai-llm.user.js` 拖进 Tampermonkey 面板安装，进入章节/作业/考试页后右下角出现毛玻璃「AI」圆钮，点开配置：填 API Key（存 `GM_setValue`）、API 地址（留空即 DeepSeek）、模型名（可点「获取模型」拉列表、「测试连接」验证）。脚本 `@require` 了 `cdn.staticfile.org` 上的 Vue 3.3.4、Pinia、Element Plus、blueimp-md5、jQuery，**CDN 不通就跑不起来**，README 的 FAQ 里明确提过这点。

## 目录结构

- `chaoxing-ai-llm.user.js`：唯一的脚本文件，编译打包后的单体 bundle。
- `docs/`、`preview.png`：说明文档与悬浮窗截图。
- `LICENSE`：MIT 全文。

## 许可协议

MIT（Copyright 2026 March），允许商用与再分发。README 另有「仅供个人学习辅助与技术研究」的免责声明。需注意脚本主体源自 GreasyFork 上的「满分助手」，那段上游代码并未声明 MIT，授权链条并不完整。

## 风险提示

强制 16 倍速属于平台重点检测的异常播放行为。`@connect` 白名单列了二十多个 AI 域名，还留着 `// @connect *` 的注释开关，一旦放开就是任意域名外连；API Key 存 Tampermonkey 存储，`gmRequest` 的实现意味着改个配置就能把它发到任意主机。考试页自动答题在多数学校的学术诚信条款里明确禁止，脚本的「覆盖率不足就暂存」保护的是答案不丢，不是合规。更新日志里连续几个版本都在修安全类问题（密钥被同页其他脚本读取、AI 输出被当 HTML 执行），说明这类风险真实存在。
