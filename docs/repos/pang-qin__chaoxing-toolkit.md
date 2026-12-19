# pang-qin/chaoxing-toolkit

> 满分助手改版：自建题库服务器 + AI 兜底答题

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/pang-qin/chaoxing-toolkit |
| Star | 82 |
| 主要语言 | JavaScript（油猴脚本）/ Python（题库服务） |
| 许可协议 | 未声明（仓库无 LICENSE，README 只写「严禁商业用途」） |
| 分类 | 题库与答题 |
| 本地镜像 | site/repos/pang-qin__chaoxing-toolkit/ |

## 项目定位

这个仓库不是从零写的脚本，而是在 GreasyFork 上 `shushoujiu` 的「超星学习通满分助手 2.1.6」基础上做了两件事：把答题顺序改成「自定义题库优先 → 四个公开题库 → AI 兜底」，并附带一套可自建的题库服务器（FastAPI + SQLite + Vue3 后台）。面向的是想要答案可控（机构/批量）或想完全走 AI 的个人学生。相比原版，它多了一个能自己导入标准答案的管理后台，也多了「待处理题目」沉淀机制。

## 实现原理

### 登录方式

脚本不碰登录。`@match` 覆盖 `*.chaoxing.com`、`*.edu.cn`、`*.nbdlib.cn`、`*.hnsyu.net`、`*.gdhkmooc.com`，`@run-at document-end`，完全依赖浏览器里已有的登录态（Cookie），并通过 `unsafeWindow.uid` 或 `getCookie("_uid")` 取用户 ID 带进题库请求头。

### 任务点处理

- **视频/音频**：`video()` 等 `#video_html5_api` 加载后取 `videojs("video_html5_api")`，`muted(true)` + `playbackRate(16)` 直接 16 倍速播；同时注册随机暂停（30–93 秒后暂停 2–5 秒再继续）与随机鼠标移动事件，用来伪装「有人在看」。每分钟打一条进度日志，用 `iframeWindow.isUnFinishJob()` 判断任务点是否完成。
- **文档/PPT**：走「自动滚动至最后一页」，不调接口。
- **章节测验**：`getQuestion()` 按三种页面分别取题干——`workType` 为 `zy`（章节测验，读 `.mark_name`）、`ks`（考试，读 `.mark_name colorDeep`）、以及作业页；题型 id 从 `input[name^=answertype]` / `input[name^=type]` 取。答案写入后由提交链调用页面原生的 `submitCheckTimes()` / 提交按钮，并巡检确认弹层。
- **作业/考试**：支持，配置里有 `autoExam`、`hideExam`（是否在考试页隐藏面板）与 `minAccuracy`（默认 0.8）。答案覆盖率低于阈值时的处理在脚本里以「不提交空白卷」为原则。
- **字体混淆**：`decode()` 找 `textContent` 含 `font-cxsecret` 的 `<style>`，正则取 `base64,...` 的字体数据，用 Typr 解析；对 U+4E00–U+9FA5 每个码点取 `glyphToPath`，把 `JSON.stringify(path)` 做 MD5 后截取第 24 位起的片段，作为 key 去查 `@resource` 下载的远程映射表 `https://www.forestpolice.org/ttf/2.0/table.json`，替换 `.font-cxsecret` 元素文本。
- **答案来源**（`ServerApi` 类）：`http://api.tikuhai.com/search`（题库海）、`http://cx.icodef.com/wyn-nb?v=4`（一之题库，请求里会随机伪造 `X-Forwarded-For` 并过滤含「叛逆」「公众号」等水印词的返回）、`https://tk.enncy.cn/query`（言溪）、`https://api.muketool.com/cx/v2/query`。自定义题库走 `GM_xmlhttpRequest` POST JSON `{question, type, options, key}`，带 `Authorization: Bearer`。AI 兜底调 OpenAI 兼容的 `/v1/chat/completions`（默认 `deepseek-reasoner`）。
- **签到**：源码中未见签到实现。

## 使用方式

脚本：Tampermonkey「添加新脚本」粘贴 `学习通脚本.js` 全文保存，进入课程页后右下角出现红色齿轮按钮打开配置面板。配置项含答题间隔（默认 8–30 秒随机）、提交前延迟（20–40 秒）、`thtoken`/`yztoken`/`enncytoken` 三个题库 token、DeepSeek Key 与自定义题库地址。题库服务：`cd tiku && python -m venv venv && pip install -r requirements.txt && python main.py`（默认 `8001`，或 `./start.sh 8001 true` 开多进程），后台 `http://localhost:8001`，API `POST /api/search`，环境变量 `PORT`/`API_KEY`/`WORKERS`。前端在 `tiku/frontend`，`npm run build` 输出到 `tiku/static/`。

## 目录结构

- `学习通脚本.js`：编译打包后的油猴脚本（约 156 KB），含 Vue3 + Pinia + Element Plus 内嵌界面。
- `tiku/main.py`：FastAPI 入口，`uvicorn` 启动，读 `PORT`/`WORKERS`。
- `tiku/app/`：`config.py`、`database.py`（aiosqlite）、`matching.py`（题干/选项匹配）、`middleware.py`（限流）、`routes/{search,questions,pending,admin}.py`。
- `tiku/frontend/`：Vue3 + Element Plus + Vite 管理界面（登录、题库、待处理）。
- `tiku/tiku.json`、`questions.db`：题库数据与 SQLite 库。
- `images/`：README 截图。

## 许可协议

未提供 LICENSE，法律上默认保留全部权利；README 声明「仅供学习交流与技术研究，严禁商业用途」，并列出「平台可能更新反作弊机制导致脚本失效」等免责条款。脚本头还带着 `@antifeature ads` 与 `@antifeature payment` 标记——原版内置的第三方题库接口本身是付费/带广告的。

## 风险提示

内置的四个公开题库都是**第三方 HTTP 接口**：`api.tikuhai.com` 与 `cx.icodef.com` 走的是明文 `http://`，题干会原样发出去，返回内容也可能被中间人篡改；`thtoken`/`yztoken` 等 token 存在 `GM_setValue` 里，脚本一跑就把凭据带给对方。`getAnswer2` 里伪造 `X-Forwarded-For` 与过滤水印词的逻辑，说明这些题库会在答案里插入公众号广告，正确率不可控。16 倍速 + 随机暂停的伪装手法是平台明确检测的行为。题库服务器默认 `API_KEY=your_api_key`，不改等于无鉴权，暴露到公网就是一个公开答案库。
