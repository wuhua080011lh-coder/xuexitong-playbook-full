# bclswl0827/Fuck-ChaoXing

> 三个独立油猴脚本：去人脸、Tesseract 破字体、反反调试

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/bclswl0827/Fuck-ChaoXing |
| Star | 57 |
| 主要语言 | JavaScript（Tampermonkey 用户脚本） |
| 许可协议 | MIT（Copyright 2022 Yuki Kikuchi） |
| 分类 | 浏览器脚本 |
| 本地镜像 | site/repos/bclswl0827__Fuck-ChaoXing/ |

## 项目定位

和那些「一键刷完所有任务点」的大脚本不同，这个仓库是**三个可单独使用的小工具**，每个只解决一个具体问题：`fuck_chaoxing.js` 移除人脸认证弹窗并自动切课，`chaoxing_ocr.js` 用 Tesseract.js 在前端 OCR 还原被混淆的题面，`bypass-anti-debug.js` 拆掉页面的反调试。README 只有七行，几乎不谈用法。它的技术价值在于「用图像识别绕过字体加密」这条完全不同的路线——不依赖任何字形映射表，也不需要破解字体子集。

## 实现原理

### 登录方式

三个脚本都不登录，全部依赖浏览器已有会话。`@match` 分别是：`fuck_chaoxing.js` 只匹配 `https://mooc1.chaoxing.com/mycourse/studentstudy*`；`chaoxing_ocr.js` 只匹配 `https://mooc1.chaoxing.com/work/doHomeWorkNew*`；`bypass-anti-debug.js` 用 `@include *`（所有站点）。

### 任务点处理

- **人脸认证绕过**（`fuck_chaoxing.js`）：`removePop()` 每 100ms 检查一次，找到 `div.popDiv.wid640` 就 `parentNode.removeChild()`，同时把 `div.maskDiv` 的 class 改成 `Fuck` 以解除遮罩——之后所有新元素都往这个「已被改造」的容器里塞。这属于纯 DOM 层面的移除，不触碰校验接口。
- **课程枚举与跳转**：`fetchClass()` 扫描所有 `<span>` 的 `onclick` 属性，把含 `getTeacherAjax` 的字符串替换成 `genUrl` 收集起来；`showOrder()` 给每门课加上「第 N 课」前缀。`genUrl()` 用页面上的 `#curCpi` 拼出 `knowledge/cards` 链接，按 `num=0/1/2` 分别对应「看片 / 课后作业 / 章节测试」，`v=20160407-1` 是硬编码的版本参数。
- **内嵌播放**：`createList()` 造两个 `<select>`（任务类型、第几课）和一个按钮，点击后 `creatFrame()` 动态创建 `<iframe id="iframe" height="763" src=...>` 塞进 `#player` 容器，并在 `onload` 上挂 `clickImg()`。注意：**`clickImg` 在文件里从未定义**，iframe 加载完成时会触发 ReferenceError，属于遗留 bug。
- **自动切课**（`autoView()`，每 500ms 一次）：读 iframe 内 `.wrap` 的文本长度与 `ans-attach-ct ans-job-finished` 元素，文本超过 20 字或出现 finished 标记就认为当前课完成，把 `#course` 的 `selectedIndex` 加一后点 `.cx-btn` 重新加载；`autoScroll()` 每 3 秒把外层窗口平滑滚到最后一个 `.ans-attach-ct`。**代码里没有点击播放按钮或设置倍速的逻辑**，播放仍由 `knowledge/cards` 页面自身的播放器负责。
- **字体混淆**（`chaoxing_ocr.js`）：检测到 `.font-cxsecret` 后，把每个元素改大字号（40px）、加字距、变红、加行高，再用 `dom-to-image` 渲染成白底 JPEG，生成隐藏的 `<img alt="chaoxing_nmsl">`；随后从 `unpkg.com` 引入 `tesseract.js@2.1.5`，以 `chi_sim` 语言、`langPath: "https://c.ibcl.us/ocr-lib"` 逐张识别，把结果写回原元素并把颜色改黑，同时在 `.ZyTop` 下插入「当前进度：第 N/M 个」。`prettyText()` 对识别结果做后处理：去换行与空格、半角 `[]` 转全角 `【】`（注释里还留着几条被禁用的启发式修正，如把句尾的 `o` 当句号）。这也是 README 提示「首次运行要翻墙拉模型」的原因。
- **反调试**（`bypass-anti-debug.js`）：`@run-at document-start`，先每 0ms 把 `console.clear` 覆盖成空函数，再 Hook `Function.prototype.constructor`——被构造的函数体里含 `debugger` 就取 `caller` 源码、用正则删掉所有 `debugger` 后 `eval` 重建，并返回空函数；页面 `onload` 后停掉轮询。
- **签到**：三个脚本都没有签到功能。

## 使用方式

Tampermonkey 新建脚本，把对应文件内容整段粘贴保存。`chaoxing_ocr.js` 需要能访问 `unpkg.com` 与 `c.ibcl.us`（首次拉取语言模型），README 建议「尽量在高分辨率宽屏上使用以提高成功率」。`fuck_chaoxing.js` 进入 `studentstudy` 页后会在页面上注入类型/课程下拉框与按钮。
## 目录结构

- `fuck_chaoxing.js`：去人脸弹窗 + 课程枚举 + iframe 内嵌播放 + 自动切课/滚屏。
- `chaoxing_ocr.js`：`dom-to-image` + Tesseract.js 的题面 OCR 还原。
- `bypass-anti-debug.js`：Hook `Function.prototype.constructor` 去除 `debugger`。
- `LICENSE`：MIT 全文。

## 许可协议

MIT，允许商用、修改与再分发，需保留版权与许可声明。三个脚本头部各自也写了 `@license MIT`。

## 风险提示

`chaoxing_ocr.js` 把题面截图后发到第三方语言包地址并依赖 `unpkg.com`，脚本本身不做任何上传，但 OCR 过程在浏览器内跑，模型文件来自 `c.ibcl.us` 这个非官方源，可用性与安全性都不受控。`fuck_chaoxing.js` 的「移除人脸认证弹窗」是直接删 DOM，页面仍在，等于跳过身份核验步骤，属于明确违规。`bypass-anti-debug.js` 用 `@include *` 注入所有站点并重写 `Function.prototype.constructor`，影响面远超学习通，会破坏其他站点的正常逻辑。代码整体质量不高：`clickImg` 未定义、`window.alert` 被全局置空、大量 `setInterval` 无清理。仓库最后更新 2022-05，`v=20160407-1` 这样的版本参数早已过期。
