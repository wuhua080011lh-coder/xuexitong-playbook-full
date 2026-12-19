# zhu-hailin/chaoxing-ai-assistant

> 多模型 AI 答题与自动化刷课脚本

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/zhu-hailin/chaoxing-ai-assistant |
| Star | 190 |
| 主要语言 | JavaScript（Tampermonkey 用户脚本 + Python 构建脚本） |
| 许可协议 | MIT |
| 分类 | AI 与 MCP |
| 本地镜像 | site/repos/zhu-hailin__chaoxing-ai-assistant/ |

## 项目定位

面向「章节测验 + 作业」的 AI 辅助脚本：解密字体混淆后按题拆解题面，逐题图文分析，给出答案与解析并以原生预填方式写回页面，由用户核对后保存或提交；同时提供课程队列自动刷课（视频、PPT、章节测验）。差异化在工程化程度——源码拆成 40 多个模块，用 Python 构建脚本拼成单文件 `.user.js`，并带一整套 jsdom 离线测试。

## 实现原理

### 登录方式

不涉及登录接口。脚本 `@match *://*.chaoxing.com/*`、`*://*.xuexitong.com/*`、`*://*.edu.cn/work/doHomeWorkNew*`，`@run-at document-start`、`@sandbox DOM`，完全依赖浏览器里已登录的页面与会话；只有账号页会用 `GM_xmlhttpRequest` GET `https://i.chaoxing.com/base` 读取昵称等资料。

### 任务点处理

- 字体解密（`font-decoder.js`）：遍历 `doc.styleSheets` 找 `font-face` 规则，只认 `font-family: font-cxsecret`，取 `unicode-range` 与内联 base64 ttf；用 `Typr` 解析字形，遍历 19968–40870 码位算指纹，与内置 `BUNDLED_FONT_TABLE` 对照还原文本后就地替换节点。
- 视频/PPT/章节测验（`course-runner.js`）：驱动页面原生 `videojs` 播放器，读 `playbackRate`、`readyState`、`paused()`，用 `isUnFinishJob()` 判定平台是否已标记完成；`background-playback.js` 监听 `visibilitychange`/`blur`，拦截切后台导致的暂停并做有限恢复。
- 课程队列（`course-queue.js`、`course-home-launch.js`）：在 `i.chaoxing.com/base` 个人空间勾选课程按序学习，或从 `mooc2-ans.chaoxing.com` 课程首页定位未完成任务并经原生入口进入。
- 作答（`question-parser.js`、`question-actions.js`）：解析题干、选项、填空与图片，答案通过页面原生输入框/选项预填，不在脚本内直接调交卷接口。
- 模型接入（`model-providers.js`）：支持 DeepSeek、OpenAI、通义、Kimi、智谱、火山方舟、千帆等 OpenAI 兼容服务，并判断是否支持图片题；联网搜索支持 Tavily 与博查，需自备 Key。
- 考试、签到：README 与源码一致地不支持——路径正则只允许 `/(mooc-ans/)?work/doHomeWorkNew`。

## 使用方式

安装篡改猴并开启「允许用户脚本」，一键安装根目录的 `学习通AI助手.user.js`；在「设置 → 模型设置」配好模型与 API Key，测验/作业点「一键生成答案」后人工核对再保存，刷课在「待刷列表」开始。开发侧用 `python build_script.py` 构建、`npm test` 跑 jsdom 离线用例，要求 Node ≥ 22.13。

## 目录结构

- `学习通AI助手.user.js`：构建产物，安装与更新入口。
- `sources/`：分模块源码——`assistant-core.js`（元数据与入口）、`course-runner.js`（最大，约 214 KB）、`course-page-adapter.js`、`question-parser.js`、`font-decoder.js`、`model-providers.js`、`panel-template.html` 等 40 余个文件。
- `build_script.py`、`prepare_publish.py`：拼接构建与发布同步脚本；`tests/`：jsdom 离线测试。
- `docs/`、`assets/`、`CHANGELOG.md`、`AGENTS.md`、`package.json`。

## 许可协议

MIT，README 明确写「允许使用、修改、分发和商业使用，需保留版权与许可声明」，并声明与超星、学习通、DeepSeek 官方无隶属关系。

## 风险提示

- API Key 存在篡改猴存储（`GM_setValue`）中，共享电脑或同步插件数据即可能外泄；题目与图片会发往用户自选的模型与搜索服务。
- 自动刷课与自动预填会影响学习记录与成绩，README 另附「使用风险说明」文档，承认平台可能据此判定违规。
- 脚本头部元数据也存在于 `sources/assistant-core.js`，改动必须重新构建，手改 `.user.js` 会在下次发布时被覆盖。
- `AGENTS.md` 是作者自用的协作规则，含其本机工作目录与内部发布流程，二次开发时不要照搬。
- 内置字体映射表是静态数据，学习通换字体后解密会失准。
