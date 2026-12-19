# DaRin1403/xuexitong-autostudy

> 油猴刷课：原生播放 + 题库与 AI 双通道

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/DaRin1403/xuexitong-autostudy |
| Star | 247 |
| 主要语言 | JavaScript（Tampermonkey 用户脚本） |
| 许可协议 | MIT |
| 分类 | 浏览器脚本 |
| 本地镜像 | site/repos/DaRin1403__xuexitong-autostudy/ |

## 项目定位

一个 88 KB 的单文件油猴脚本，目标是「打开课程页就自动干活」：视频/音频静音连播、文档自动滚动、章节测验与视频弹题自动作答、完成后自动切章。最值得注意的是它**不伪造播放进度**——驱动页面里真正的 videojs 播放器，而不是拼心跳包。README 面向零基础用户，配了安装截图、Key 申请教程与防检测建议。

## 实现原理

### 登录方式

不涉及登录接口。脚本 `@match *://*.chaoxing.com/*`、`@run-at document-end`，靠浏览器里已登录的会话工作，配置项用 `GM_getValue`/`GM_setValue` 存在篡改猴存储里。

### 任务点处理

- 视频：`videoTask()` 等 `#video_html5_api` 出现后取 `win.videojs('video_html5_api')`，静音、`playbackRate(CONFIG.speed)`（默认 2x）、`play()`；每 2 秒轮询，若 `player.paused()` 视为弹题，去播放器 iframe、章节 iframe 与顶层三个窗口找题目，并用 `win.isUnFinishJob()` 判断平台是否已标记完成。全程不构造 `multimedia` 心跳。
- 音频：同一套逻辑，等 `#audio_html5_api`；文档与图片任务则自动滚动停留到判定完成。
- 字体解密：用 32×32 canvas 逐字符渲染，`FontFace` 加载页面内联 base64 ttf（`FONT_NAME='cxfontdec'`），比对字形后替换 `.font-cxsecret` 节点文本。
- 章节测验与弹题作答：答案通道**先题库后 AI**——`channelTikuHai`（`api.tikuhai.com/search`）、`channelYizhi`（`cx.icodef.com/wyn-nb?v=4`，还会伪造随机 `X-Forwarded-For`）、`channelYanxi`（`tk.enncy.cn/query`）、`channelMuketool`（`api.muketool.com/cx/v2/query`），都不命中才走 `channelAI`（OpenAI 兼容，默认 `api.deepseek.com/v1/chat/completions` + `deepseek-reasoner`，连续失败冷却 10 分钟）。
- 提交：不直接调接口，而是调用页面原生 `btnBlueSubmit()` / `submitWork()`，退化时点「交卷/提交」按钮，并走 `submitCheckTimes()` 校验；正确率 ≥60% 才提交，不足则暂存。
- 签到：README 未说明，源码中未见实现。

## 使用方式

安装 Tampermonkey 并在扩展详情里开启「允许用户脚本」，用 README 的 jsDelivr 链接一键安装，或把 `.user.js` 粘进油猴编辑器保存；打开 `https://i.chaoxing.com` 登录并进入课程章节页，右下角出现粉色面板即已接管。面板 ⚙ 里填 AI 的 Key、模型与接口地址，可调倍速、故意答错率、每日上限、自动提交与自动切章。

## 目录结构

- `学习通刷课助手.user.js`：全部逻辑（配置、面板、字体解密、题库与 AI 通道、视频/音频/文档任务、提交与切章）。
- `docs/模块-自动答题.md`、`docs/模块-练题自测.md`、`docs/get-api-key.md`：模块说明与 Key 申请教程。
- `tools/自检-答题记录检查.js`、`version.json`：自检脚本与版本号（1.0.10）。

## 许可协议

MIT。允许使用、修改、分发与商业使用，需保留版权与许可声明。README 另附免责声明：仅供个人学习辅助，禁止商业用途，后果自负。

## 风险提示

- README 与代码不一致：README 只讲「DeepSeek AI 作答」，实际每次答题会先把题干发往 4 个第三方题库站（题库海、一之、言溪、木课），题目外发这件事 README 完全没有提示。
- 为绕过题库限流伪造 `X-Forwarded-For` / `X-Real-IP` 随机 IP，属于对第三方服务的规避手段。
- 默认 2x 倍速与 README 反复强调的「原速更安全、拟人化防检测」相互矛盾，注释里也自认「2x 检测风险最高」。
- 自动提交作业/测验会影响平时成绩记录；README 明确不建议用于考试，脚本也确实没有考试页逻辑。
- 内置「状态上报地址」可把视频进度、题目容器与日志定时 POST 到用户自填 URL，误填他人地址等于外泄页面数据。
