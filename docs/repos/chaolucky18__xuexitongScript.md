# chaolucky18/xuexitongScript

> 学习通视频自动播放与跳测脚本

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/chaolucky18/xuexitongScript |
| Star | 4670 |
| 主要语言 | JavaScript |
| 许可协议 | 未声明（仓库内无 LICENSE 文件，README 仅附免责声明） |
| 分类 | 浏览器脚本 |
| 本地镜像 | site/repos/chaolucky18__xuexitongScript/ |

## 项目定位

面向学习通课程播放页的单用途脚本：自动播放 iframe 里的视频、播完自动进下一小节、遇到章节测验则跳到下一步。README 说 V3 只做「稳定播放与课程导航」，刻意不加后台保活、通知等附加层。仓库另附一个调用 DeepSeek 的本地服务版，处理视频内互动题与章节测验。

## 实现原理

### 登录方式

无登录逻辑。脚本要求页面已是已登录的课程播放页：启动时先等 `#coursetree` 出现（1 秒轮询、最多 20 次），找不到就报「脚本启动超时」。

### 任务点处理

- **视频**：`_getVideoEl()` 递归遍历顶层 iframe（上限 2 层），找 `video#video_html5_api` 或 `video[id*="video_html5"]`，兼容 `iframe.ans-insertvideo-online` 嵌套播放器。取到后 `play()`、设 `playbackRate = 1.5`，失败则静音重试。
- **保活**：每 1 秒 `_checkVideoStatus()`，暂停即恢复；`guardNoProgressMs = 7000` 判「卡住无进度」，`_tryResumePlayback()` 带 1.5 秒冷却，避免与平台播放器抢状态。
- **切节**：`nextUnit()` 从 `#coursetree [id^="cur"] a[href^="javascript:getTeacherAjax("]` 取实时列表，用 `chapterId` 匹配 `id="cur<chapterId>"` 再取下一个；拿不到才退回旧的章节/小节索引方式。
- **学习目标页**：`_bindStepNavigation()` 只点顶部 `2视频` 标签，README 说明刻意不点底部「下一节」，因为底部按钮会触发额外逻辑。
- **章节测验**：识别步骤标题后点 `#prevNextFocusNext`（备选 `#right1`、`.nextChapter`），连续失败 3 次即停以防循环。**只跳过测验，不做题**；做题在 `deepseek-console/`，由本地 Node 服务调 DeepSeek 识别视频内互动题与独立测验。

## 使用方式

控制台版：打开课程播放页 → F12 → 粘贴 `v3_optimized.js` 全文执行，之后可用 `app.run()`、`app.nextUnit()`、`app.configs.autoAdvanceNoVideo = true`。

油猴版：安装 Tampermonkey 后导入 `v3_optimized.user.js`。修改源码后需 `node scripts/build-userscript.mjs` 重新生成油猴版，`node tests/verify-v3.mjs` 校验两入口语法一致。

DeepSeek 版：解压后双击启动本地服务的 cmd，在窗口内输入 API Key（不回显、不落盘），再粘贴 `deepseek-console/xuexitong-console.js`。

## 目录结构

- `v3_optimized.js`：唯一源码，控制台执行版。
- `v3_optimized.user.js`：由源码生成的油猴版。
- `v2.js`、`xuexitong.js`：早期版本，保留未删。
- `deepseek-console/`：本地服务（`deepseek-local.mjs`）、请求封装、控制台脚本与说明。
- `scripts/build-userscript.mjs`：生成油猴头与打包；`tests/`：jsdom 回归测试与入口一致性校验。
- `README_v2.md`、`ISSUES_REVIEW.md`：旧版说明与 issue 复盘。

## 许可协议

仓库未放 LICENSE，属「未声明」，默认保留所有权利，严格意义上不允许再分发或商用。README 只有「仅用于脚本调试、前端自动化研究和页面行为分析」的免责声明。

## 风险提示

无许可证却星标近五千，二次分发存在授权瑕疵。1.5 倍速 + 静音 + 7 秒无进度即恢复的组合是明显的自动化特征，可能被判异常。DeepSeek 版需要 Node 服务与 API Key，Key 只存在内存，但题目内容会发往模型服务商；互动题答案由模型生成后自动提交，存在答错并留痕的风险。脚本强依赖 `#coursetree`、`#prevNextFocusNext` 等 DOM 结构，平台改版即失效，且它会跳过测验而非完成，需人工确认任务点状态。
