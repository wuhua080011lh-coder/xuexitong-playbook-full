# notnotype/xxt

> 学习通自测题库导出，不答题

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/notnotype/xxt |
| Star | 318 |
| 主要语言 | Python |
| 许可协议 | GPL-3.0 |
| 分类 | 数据导出 |
| 本地镜像 | site/repos/notnotype__xxt/ |

## 项目定位

不做刷课、不做答题，只把「已开通自测、且当前账号能访问」的课程题目导成题库文件。这个边界在 README 里写得很清楚，也是它和一堆刷课脚本的最大区别：输出格式对齐 HFUT-QuestionBank 的导入 schema，方便直接把题目灌进第三方题库做复习。CLI + 交互式选课菜单两种用法，带会话缓存和解析异常码。

## 实现原理

### 登录方式

手机号 + 密码。`XXT.login()` POST `https://passport2.chaoxing.com/fanyalogin`，`fid=-1`，密码用 DES-ECB + PKCS7 加密（密钥 `u2oh6Vu^`）后转 hex。密码通过 `getpass` 隐藏输入，登录态默认缓存到 `.xxt_session.json`，`--relogin` 强制重登，`--no-session` 不读不写。登录失效靠 `i.chaoxing.com/base/cacheUserOrg` 是否返回 JSON 判断。

### 任务点处理

本仓库不处理任务点，只做题目抓取：

- 课程列表：`https://exm-mayuan-ans.chaoxing.com/selftest/courses?fid=<fid>`，从 Cookie 取 `fid`，xpath 解析 `ul.infoList/li` 的 `id` 与标题。
- 自测参数：`https://exm-mayuan-ans.chaoxing.com/selftest/mode?courseId=` 里取隐藏域 `classId`、`cpi`；取不到即抛「课程未提供自测参数」，也支持和 `--class-id`/`--cpi` 手工补参。
- 目录列表：`https://exm-mayuan-ans.chaoxing.com/selftest/chapter-test?courseId=&classId=&cpi=` 拿 `div.topicList ul.con li` 的 `dirid`。
- 取卷：`https://exm-mayuan-ans.chaoxing.com/selftest/start-test?courseId=&classId=&cpi=&dirid=&reset=true&protocol_v=1`，正则取 `examId` 与 `examAnswerId`；当 `examId=0` 时改走 `/selftest/start-test-action?...` 跟随重定向再解析一次。
- 答案页：`https://exm-mayuan-ans.chaoxing.com/exam/phone/look-detail?courseId=&classId=&examId=&examAnswerId=&protocol_v=1`，`QuestionParser` 拆题干（`TiMu` 容器）、A–F 选项与「正确答案」，并做 `我的答案：` 清洗、填空题按空拆分、多选按选项字母归一。
- 解析可信度：答案节点少于题目节点时标记 `ambiguous_answer_mapping`，缺答案标 `missing_answer`，出现这两种情况以退出码 `2` 结束，避免把不完整导出当成功。
- 视频、文档、签到、作业/考试提交：README 未说明，源码中未见实现（自测答案页无字体混淆，代码也未实现字体解密）。

## 使用方式

`pip install -r requirements.txt`（`lxml`、`requests`、`loguru`、`pycryptodome`、`openpyxl`）后：

- `python main.py`：交互式选课，支持 `1,3`、`1-3`、`a` 批量导出；
- `python main.py --list-courses`、`--course-id <id>`、`--format qbank json txt xlsx --output-dir out`；
- 结束时打印每个输出文件绝对路径与总题数/完整解析数/待人工检查数。

## 目录结构

- `main.py`：单文件实现，含 `XXT` 客户端、`QuestionParser`、`Question`/`ParseReport`/`CrawlReport` 数据类、`to_qbank_question` 转换、CLI 与交互菜单。
- `tests/`：5 个 `unittest` 用例，用脱敏 HTML 夹具和模拟响应，不需要真实账号；`test_parser.py`、`test_crawl.py`、`test_cli.py`、`test_course_parameters.py`、`test_session.py`。
- `imgs/`：README 演示截图；`requirements.txt`、`LICENSE`。

## 许可协议

GPL-3.0，允许使用、修改、再分发，衍生作品须同协议开源；README 另有声明「请仅用于个人学习，并遵守学校与平台的使用规则」。

## 风险提示

- 只能导出已开通自测的课程，普通课程会直接报「未提供自测参数」，不是登录失败。
- 登录态会以明文 Cookie 落到 `.xxt_session.json`，共用电脑时注意清理；用 `--no-session` 可避免落盘。
- 依赖 `exm-mayuan-ans.chaoxing.com` 的自测页面结构，页面一改就要重新适配；README 也提示可用 `--class-id`/`--cpi` 走恢复路径。
- 导出的题库可能包含教师自有题目，README 已提醒不要在 issue 或截图中公开账号与题目内容，传播题库仍可能涉及版权。
