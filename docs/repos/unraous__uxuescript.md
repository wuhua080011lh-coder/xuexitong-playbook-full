# unraous/uxuescript

> Rust + Tauri 的学习通刷课桌面客户端

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/unraous/uxuescript |
| Star | 535 |
| 主要语言 | Rust（后端）+ Vue 3 / TypeScript（前端） |
| 许可协议 | GPL-3.0（README 标注 GPL-3.0-only） |
| 分类 | 桌面客户端 |
| 本地镜像 | site/repos/unraous__uxuescript/ |

## 项目定位

用 Tauri 2 把学习通页面装进系统 WebView，再用注入脚本操作页面，得到「一个窗口里看课程、改配置、看进度」的桌面体验，无需另装脚本管理器、Python 或浏览器驱动。相比纯油猴脚本，增量在 Rust 侧承担的混淆字体还原与大模型调用；相比纯协议项目，它仍走页面自动化，对页面结构依赖更重。项目源自旧版 uXuexitongJS，仍在快速迭代。

## 实现原理

### 登录方式

客户端不代登录：由用户在 WebView 里手动登录学习通，脚本沿用该会话；`injected/chaoxing/click-auto-login.js` 只是辅助点击登录按钮。Rust 侧不接触账号密码。

### 任务点处理

入口 `injected/chaoxing/course.js`：加载配置 → 弹确认框（列出倍速、切换 CD、静音状态与答题提示）→ `handleCourse(totalChapterList())` 顺序处理章节。任务分派在 `course/chapter/tasks/`：

- **视频**（`video.js` + `media.js` + `interactive.js` + `annotation.js`）：`muteVideo`、`applySpeed` 锁定倍速，通过 `currentTime`/`paused` 保活；自动处理视频内互动题，批注弹层出现时点「继续学习」。
- **音频**：`audio.js`，同一套保活思路。
- **PDF**：`pdf.js` 定位阅读容器，反复 `scrollTo({top: scrollHeight})`，直到 `scrollTop + clientHeight >= scrollHeight - 10`，靠页面自身上报任务点。
- **章节测验**：`quiz.js` 提取题目 → 交 Rust 侧还原 `font-cxsecret` 字体（`src-tauri/src/core/quiz/typr.rs`、`mapper.rs`，用 typr 解析 TTF 字形轮廓并按参考哈希表匹配）→ 调模型 → 回填并自动提交；`quiz/retry.js` 处理无效 JSON、答案不完整与限流。
- **作业**（`work.js`）：读取整页题目、生成答案并填写，只调用页面「暂存」，**不自动提交**。
- **考试**（`exam/paged.js` 等）：允许整卷预览时直接读整卷；不允许时先逐题采集、回到第一题再逐题填写暂存，也不自动交卷；仅支持允许自由回看的普通考试。

### 独立脚本

`core.js` 可整段粘到课程页控制台，`uxuescript.user.js` 可装油猴，两者只覆盖视频、音频、PDF 与视频内互动题，不含依赖后端的测验 AI。

## 使用方式

推荐从 Releases 下载：Windows 用 MSI 或便携 EXE，Apple Silicon + macOS 14 以上用 DMG。启动后在左侧 Configuration 配 Provider / Model / API Key（不需 AI 答题可跳过），右侧 WebView 登录并进入目标小节或答题页，在确认遮罩里点 Yes 开始。源码构建需 Rust 与 pnpm：`pnpm install`、`pnpm dev`、`pnpm build:windows`。

## 目录结构

- `src/`：Vue 3 + Pinia 前端；`src-tauri/`：Rust 侧（`app/`、`commands/chaoxing.rs`、`config/llm.rs`、`core/quiz.rs`、`core/script.rs`、`crates/uxs_commands`）。
- `injected/chaoxing/`：注入脚本，按 `course/chapter/tasks/`、`questions/`、`exam/` 分模块；`injected/utils/`、`injected/runtime/`。
- `config/`、`docs/`（usage / architecture / troubleshooting / development）、`scripts/`（同步配置、构建脚本）、`tests/`、`LESSONS.md`、`AGENTS.md`、`Cargo.toml`、`vite.config.ts`。

## 许可协议

GPL-3.0；第三方字体、字形特征哈希表与依赖库声明见 `THIRD_PARTY_NOTICES.md`。GPL 要求衍生分发同样开源。

## 风险提示

API Key 明文存在本地配置文件，调用时会发往所配 API 地址，务必只填可信服务。章测自动提交与作业、考试的自动填写在多数学校属违规，虽然程序刻意不自动交卷，仍不能改变性质。仅 Windows x64 经过充分验证。仓库附带大量面向 AI 协作者的规范（`AGENTS.md`、`LESSONS.md`）且迭代很快，版本间行为差异大，升级前应对照 `docs/`。字体还原依赖参考哈希表，平台换字体即可能失效。
