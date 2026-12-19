# ocsjs/ocsjs

> 多平台网课自动化油猴脚本与核心库

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/ocsjs/ocsjs |
| Star | 6219 |
| 主要语言 | TypeScript |
| 许可协议 | MIT（LICENSE 全文为 MIT，版权署名 enncy，2022） |
| 分类 | 浏览器脚本 |
| 本地镜像 | site/repos/ocsjs__ocsjs/ |

## 项目定位

OCS（Online Course Script）覆盖学习通、智慧树、智慧职教、职教云、中国大学 MOOC、雨课堂。与把逻辑写死在一个 `.user.js` 里的项目不同，它拆成「平台工程 + 通用内核」两层，内核以 npm 包发布，第三方可基于 `@ocsjs/core` 自行接平台或接题库。README 极简，只有 Logo 与官网链接，实际能力需读源码与 `docs/`。

## 实现原理

### 登录方式

脚本不代登录，完全依赖浏览器里已登录的会话。`cx.ts` 直接读宿主页 `window.attachments` 与任务点 iframe 的 `data` 属性，没有账号密码或 cookie 处理逻辑，因此不存在凭据落到脚本里的问题。

### 任务点处理

- **类型识别**：在任务点 iframe 的 `contentWindow.document` 里做 DOM 搜索，特征为 `#video,#audio`（音视频）、`.TiMu`（章节测验/题目）、`#img.imglook`（图片阅读）、`.swiper-container`（带音频的 PPT）、`#hyperlink`（链接）、`iframe[name="bookifame"][src*="timing"]`（计时阅读）。
- **完成度判定**：从 `frameElement` 的 `data` 取 `jobid`，到 `attachments` 中比对同 `jobid` 的附件，用 `attachment.job` 是否存在区分「未完成 / 已完成 / 非任务点」，据此决定播放、重复学习（`restudy`）或强制学习（`forceLearn`）。这与本站方法论「job 键存在即未完成」一致。
- **视频**：不自己发心跳，而是操纵页面播放器：取 `top.currentMedia` 设 `playbackRate`、`volume`，监听 `ended` 切下一节；另有 `rateHack`（匹配 `/ananas/modules/video/`）与「屏蔽复制粘贴限制」脚本处理平台限制。
- **章节测验 / 作业 / 考试**：先做字体混淆还原——`utils/font-decrypt/` 从 `cdn.ocsjs.com` 拉 `font_ref_cx.bin` 参考表，对 `font-cxsecret` 密文按字形位图匹配；再交给 `packages/core` 的 `Worker`/`Answerer`，用用户自配的 `answererWrappers`（题库 URL + method + 占位符）搜题。`workOrExam` 支持作业与考试，考试分整卷预览与逐题两种路径。

## 使用方式

仓库根 `pnpm install` 后用 gulp 构建（`npm run build`）；面向用户则安装 ScriptCat/油猴脚本，或从官网文档取安装入口。核心包 `ocsjs`、`@ocsjs/scripts` 发布在 npm。答题需要自行在设置里填题库接口地址与参数，仓库不自带题库。

## 目录结构

- `packages/core/`：内核，含 `answer-wrapper/`（题库调用与结果解析）、`worker/`（各类题型求解）。
- `packages/scripts/`：平台工程，`projects/` 下按平台分 `cx.ts`、`zhs.ts`、`icve.ts`、`zjy.ts`、`icourse.ts`、`yuketang.ts`、`common.ts`、`background.ts`。
- `packages/utils/`：公共工具。
- `scripts/`：gulp 构建脚本；`tests/`：题库解析与答题器测试；`docs/`：站点资源。

## 许可协议

MIT，允许商用、修改与再分发，需保留版权与许可声明。README 未附额外限制条款。

## 风险提示

不存凭据，但依赖浏览器登录态，等于把风险交给使用者的会话安全。答题能力完全取决于自配题库，题库返回内容不可控且在考试场景下属明显违规。脚本涉及多平台、体量大（CHANGELOG 约 34 万字节），版本间行为差异明显，升级前应核对变更。平台改版后 DOM 特征失效会静默跳过任务点，需自行核对 `job` 状态而不是相信日志。
