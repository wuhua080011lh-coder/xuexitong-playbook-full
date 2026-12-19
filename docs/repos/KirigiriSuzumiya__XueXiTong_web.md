# KirigiriSuzumiya/XueXiTong_web

> Selenium 刷课 + 破字体乱码 + 网页版搜题

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/KirigiriSuzumiya/XueXiTong_web |
| Star | 78 |
| 主要语言 | Python（Selenium + chromedriver） |
| 许可协议 | GPL-3.0 |
| 分类 | 浏览器脚本 |
| 本地镜像 | site/repos/KirigiriSuzumiya__XueXiTong_web/ |

## 项目定位

两个 Python 脚本组成的轻量刷课工具：`XueXiTong_web.py` 负责「刷视频 + 做章节测验」全流程，`XueXiTong_test.py` 是只做题目、可开「安全模式」的分流版本（作者打包成了 `一键做题.exe`）。它最值得一提的不是刷课，而是**绕开字体反爬的思路**：不算字体映射，而是另开一个浏览器去请求 `api/selectWorkQuestion` 拿到纯净题干，再去网页版搜题。面向不想装油猴、愿意装 Python + chromedriver 的人。

## 实现原理

### 登录方式

在真实页面上填表：`chrome.get(url)` 后依次 `find_element(By.CLASS_NAME, "ipt-tel").send_keys(用户名)`、`"ipt-pwd"` 填密码、`#loginBtn` 提交，再等 `.orange`（未完成任务点）出现即视为登录成功。URL、账号、密码、标签名全靠 `input()` 交互输入，不落盘。启动参数带 `-ignore-certificate-errors`，并关掉 chromedriver 日志。

### 任务点处理

- **视频**（`video_play()`）：先 `switch_to.frame` 进入播放器所在 iframe，用 `ans-job-finished` 这个 class 判断任务点是否已完成（存在即跳过）。未完成时再进一层 iframe，**删除所有 `id` 含 `ext-comp-` 的弹题 div**（`element.parentNode.removeChild(element)`）来屏蔽视频弹题，然后点 `.vjs-big-play-button` 播放。之后进入死循环：等 `.vjs-paused` 出现，取第 2 个控制按钮，`title=="播放"` 就点它恢复播放，`title=="重播"` 就跳出——靠「重播」作为播放结束信号。全程不涉及 enc 或心跳接口，进度由浏览器原生上报。
- **章节测验**（`chapter_test()`）：固定 `switch_to.frame` 三层进入题目 iframe，用 `//div[@class='ZyTop']//span` 的文本是否为「已完成」判断是否已提交；否则从隐藏域 `#oldWorkId`、`#courseId` 取作业与课程 ID。
- **取题与破乱码**（`question_resource()`）：**另开一个 Chrome** 直接访问 `https://mooc1.chaoxing.com/api/selectWorkQuestion?workId=<workId>&courseId=<courseId>`，这个接口返回的是未混淆的题面，于是完全跳过字体解密。逐题读 `.TiMu` 的文本。
- **搜题**（`get_answer()`）：再开一个 Chrome 访问 `https://cx.icodef.com/query.html?q=`，`pageLoadStrategy=none` + `window.stop()` 加速，往 `input` 里输入题干回车，读所有 `.success` 元素的文本作为候选答案。这一步是**用浏览器模拟人工搜题**，不是调 API。
- **作答**：只认 `A/B/C/D` 与 `√/×`——`answer[0]=='A'` 点第 1 个 `li`，`B` 点第 2 个，以此类推；判断题 `√` 点第 1 个、`×` 点第 2 个。多选题只取第一个答案字符，实际上不支持多选。
- **提交**：`XueXiTong_web.py` 点 `.Btn_blue_1` 后等 `//a[@class='bluebtn ']` 确认框再点提交，中间随机冷却 5–15 秒。`XueXiTong_test.py` 的「安全模式」改为点 `.btnGray_1`（暂时保存）并 `switch_to.alert.accept()`，同时把题干与答案追加写入 `answer.txt`。
- **签到**：源码中未见签到实现。

## 使用方式

需要 Python 3 + `selenium` + 与本地 Chrome 版本匹配的 `chromedriver.exe`（仓库自带上传的是 119.0.6045.105），且 chromedriver 必须与脚本同目录。运行 `python XueXiTong_web.py`，依次输入课程页 URL、账号、密码、视频标签名、章节测验标签名；标签名用于多任务点 `tabtags` 场景（例如填「视频」「章节测试」），没有多标签界面时随便填。`XueXiTong_test.py` 多一步「是否开启安全模式（1/0）」，并要求人先切到题目页按回车。也可直接用 `打包exe` 目录里的 exe。

## 目录结构

- `XueXiTong_web.py`：主流程——登录、遍历 `.orange` 任务点、按 `h1` 文本或 `tabtags` 分派到视频/测验。
- `XueXiTong_test.py`：只做题目，支持安全模式（暂存）与 `answer.txt` 记录。
- `打包exe/`：PyInstaller 导出的 `一键运行.exe`、`一键做题.exe` 及说明。
- `README.assets/`：README 截图。
- `LICENSE`：GPL-3.0 全文。

## 许可协议

GPL-3.0，允许商用与再分发，衍生作品需同样开源。README 未额外限制用途，只写「求星」与「不保证都能用」。注意它调用的题库页面来自 `CodFrm/cxmooc-tools` 项目，README 里明确致谢。

## 风险提示

代码质量偏「能跑就行」：大量硬编码 iframe 层数（固定切三层）、按 class 名点第 N 个 `li`、用 `title=="重播"` 当结束信号，页面结构一变就崩，作者自己在 README 里也写「求求各路大佬能够帮忙添加更多页面的兼容性」。依赖固定版本的 chromedriver，版本不匹配会「输入完信息后闪退」。搜题靠开新浏览器模拟人工输入，每题一个 Chrome 实例，资源开销大且慢。多选题与填空题实际上不支持（只取答案首字符）。README 说安全模式「会生成 question.txt」，但代码写的是 `answer.txt`，属于文档与实现不一致。
