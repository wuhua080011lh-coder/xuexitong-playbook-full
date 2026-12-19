# chenhuilin2/chaoxing-work-export

> 作业考试题目一键导出 Word 试卷

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/chenhuilin2/chaoxing-work-export |
| Star | 45 |
| 主要语言 | TypeScript |
| 许可协议 | GPL-3.0-only（LICENSE 为 GPLv3 全文） |
| 分类 | 数据导出 |
| 本地镜像 | site/repos/chenhuilin2__chaoxing-work-export/ |

## 项目定位

面向「期末复习」场景的用户脚本：不刷课、不交卷，只把已经做完的作业、考试、章节练习页面里的题目（题干、选项、正确答案、我的答案、错题标记、解析）抠出来，排版成 .docx / TXT / Markdown 试卷。与常见的一键答题脚本方向相反——它解决的是「题都在页面上，但复制粘贴很痛苦」。因为答案与解析都保留，也常被用来积累题库。

## 实现原理

### 登录方式

不处理登录。脚本按 `@match *://chaoxing.com/*` 与 `*://*.chaoxing.com/*` 注入，直接复用浏览器里已登录的页面会话读取 DOM，不发送任何登录或鉴权请求（`src/userscript.meta.txt` 里 `@grant none`）。

### 任务点处理

不做任务点，只做提取与导出。

- 题型解析：`extractors/` 下按页面结构分适配器——`mark-item-extractor.ts`（`.mark_item`）、`question-li-extractor.ts`（`.questionLi`）、`timu-extractor.ts`（`.TiMu.newTiMu`），再由 `composite-extractor.ts` 组合、`generic-exercise-extractor.ts` 兜底通用练习页。
- 字体混淆：`cxsecret-decoder.ts` 只对标记了 `font-cxsecret` 的子树解码，`cxsecret-font.ts` 负责解析 base64 字体并做字形比对，映射表内联在 `cxsecret-table.ts`（约 170KB）。注释明确写了「按作用域过滤」，避免误伤正常文字。
- 富文本：`rich-content.ts` + `question-stem.ts` 保留换行、粗体、斜体、上下标与图片；`option-parser.ts` 拆选项。
- 章节批量：`chapter-extraction-service.ts` + `chapter-locator.ts` + `chapter-change-watcher.ts` 遍历多个章节，`task-tab-locator.ts` 定位任务卡。
- 跨 iframe：`infrastructure/frame-bridge.ts` 顶层用 `FrameBridge`，子帧用 `FrameAgent`（`src/main.ts` 通过 `window.self !== window.top` 分流），同源 iframe 递归、跨子域用 `postMessage` 回传。
- 导出：`exporters/word-exporter.ts` 调 `@require` 引入的 docx 8.5.0 UMD 生成 .docx；`text-formatter.ts`、`markdown-formatter.ts`、`zip-archive.ts`、`export-plan.ts` 负责其它格式与多章节拆分；`history-repository.ts` 落 localStorage 支持重新下载。
- 签到 / 作业提交：均不支持，源码里没有任何提交或签到接口。

## 使用方式

装 ScriptCat（或油猴）后从脚本猫商店安装，或本地构建：

```bash
npm install          # Node >= 20
npm run typecheck
npm run test         # node 内置测试
npm run build        # 产出 dist/chaoxing-work-export.user.js
npm run validate     # typecheck + test + build
```

构建没有引入打包器，用 TypeScript 的 AMD 输出加仓库自带的迷你模块运行时拼成单文件（`tools/build.mjs`）。

## 目录结构

- `src/application/`：提取与章节遍历的用例编排、控制器。
- `src/domain/`：Question、Settings、History 等模型。
- `src/extractors/`：页面适配器、富文本与字体反爬解码。
- `src/exporters/`：Word / TXT / Markdown / ZIP 导出。
- `src/infrastructure/`：frame 桥、下载、剪贴板、localStorage。
- `src/ui/`：Shadow DOM 面板与样式。
- `tools/`：构建、测试、浏览器冒烟脚本；`docs/`：`adding-extractor.md` 等扩展说明。

## 许可协议

GPL-3.0-only。允许商用与再分发，但分发衍生作品必须同样以 GPL-3.0 开源并提供源码；userscript 元数据里保留了原作者署名。README 明确写道脚本只在本地解析当前页面，不上传题目与答案。

## 风险提示

导出物天然包含正确答案与解析，私下传播等同于扩散题库，可能触及课程与平台规则。脚本依赖 `unpkg.com` 的 docx 库，第三方 CDN 被劫持或被墙都会影响生成。解析器强绑定学习通页面 DOM 与 `font-cxsecret` 结构，平台改版就会失效，需要自己改适配器。脚本本身不写服务端状态，风险主要在成果的使用方式，而非技术层面。
