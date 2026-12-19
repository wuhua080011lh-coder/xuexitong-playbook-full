# Samueli924/chaoxing

> 命令行全自动完成任务点（含题库答题）

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/Samueli924/chaoxing |
| Star | 4084 |
| 主要语言 | Python |
| 许可协议 | GPL-3.0（LICENSE 为 GPLv3 全文） |
| 分类 | 协议自动化 |
| 本地镜像 | site/repos/Samueli924__chaoxing/ |

## 项目定位

纯协议实现的学习通刷课程序：不依赖浏览器，直接用 requests 复刻网页端接口，把视频、音频、文档、阅读、章节测验、作业、签到、章节学习次数都跑完。作者的目标写得很直白——「通过开源消灭付费刷课平台」。它是这一代 Python 协议脚本的源头之一，README 里也承接了后来加入的题库支持（PR #360）。

## 实现原理

### 登录方式

- 账号密码：`POST https://passport2.chaoxing.com/fanyalogin`（`api/base.py`），成功后复用 session cookie。
- Cookie 登录：`--use-cookies`，从 `cookies.txt` 读取（`api/cookies.py`）。
- 网页端行为对齐：登录后访问 `passport2.chaoxing.com/mooc/accountManage` 校验状态。
- 验证码：`api/captcha.py` 用 `ddddocr` 识别，心跳被 400/403 拦时自动尝试通关（`video_progress_log` 内最多 3 次）。

### 任务点处理

- **课程与章节**：`mooc2-ans.chaoxing.com/mooc2-ans/visit/courselistdata` 取课程，`.../mycourse/studentcourse` 进课程，再 `GET mooc1.chaoxing.com/mooc-ans/knowledge/cards` 解析 `mArg` 得到任务点列表。
- **视频**：核心是 `get_enc()`，把 `[clazzId][userid][jobid][objectId][playingTime*1000][d_yHJ!$pdA~5][duration*1000][0_duration]` 拼成字符串再 MD5；随后 `GET mooc1.chaoxing.com/mooc-ans/multimedia/log/a/{cpi}/{dtoken}`，参数含 `playingTime`、`duration`、`clipTime=0_<duration>`、`objectId`、`otherInfo`、`jobid`、`userid`、`isdrag`、`view=pc`、`enc`、`dtype`、`_t`，并按任务点里的 `videoFaceCaptureEnc`/`attDuration` 追加字段。上报有 `video_log_limiter` 限速（随机 0～2 秒），`rt` 依次尝试 0.9/1。
- **音频**：同一 log 接口，`dtype=Audio`。
- **文档 / 阅读**：`ananas/job/document`、`ananas/job/readv2`，`ananas/status/{objectid}` 取 `dtoken`、`duration`。
- **章节测验 / 作业**：`mooc-ans/api/work` 取卷，`work/addStudentWorkNew` 提交，`work/record-list`、`work/record-detail` 复查成绩；题目字体混淆由 `api/cxsecret_font.py` + `api/decode.py` 用 `pyaes` + `fonttools` 处理。
- **签到**：`api/process.py` 只挑 `activeType` 为签到且 `status=1` 的活动，走 `mobilelearn.chaoxing.com/newsign/preSign` + `/pptSign/stuSignajax`；README 明确手势签到、位置签到无法代替完成，服务端提示原样进日志。
- **章节学习次数**：`increase_learning_count_for_course()`，按 `target_count` 轮询。

## 使用方式

Python 3.13+；`pip install -r requirements.txt`（或 `pip install .`）。运行方式有三种：`python main.py`、`python main.py -c config.ini`（复制 `config_template.ini` 填账号）、`python main.py -u 手机号 -p 密码 -l 课程ID -a retry|ask|continue`。另有 Releases 打包 exe 与 Docker（挂载 `/config/config.ini`）。答题需在 `[tiku]` 填 `provider`（与 `api/answer.py` 的类名一致，如 `TikuYanxi`）与 token，`submit=true` 达覆盖率才提交。

## 目录结构

- `main.py`：命令行入口与队列调度（优先级队列、`-s` 倍速、`-j` 章节并发）。
- `app.py`：Flask 入口；`api/base.py`：协议层与全部接口。
- `api/answer.py`：题库抽象与各家实现；`api/cipher.py`：AES-CBC（登录等参数加密）。
- `api/decode.py`、`api/cxsecret_font.py`、`api/font_decoder.py`：字体混淆解码。
- `api/captcha.py`、`api/live.py`、`api/notification.py`、`api/process.py`、`config_template.ini`、`tests/`。

## 许可协议

GPL-3.0。README 附加声明：允许开源/免费使用、引用、修改，但不允许把修改或衍生的代码作为闭源商业软件发布销售，禁止用本项目盈利，衍生程序必须同样遵循 GPL-3.0。

## 风险提示

账号密码可直接写进 `config.ini` 明文，`--use-cookies` 还会把会话落成 `cookies.txt`。默认 `-j 4`（同时处理 4 个章节），叠加 session 复用，风控触发概率不低。题库是第三方服务，题目文本外发且 token 明文配置。README 自述「正确率不做保证」，`submit=false` 才是安全默认。GPL 传染性明显，二次分发需一并开源。程序会改写真实学习记录，使用前应确认学校规定。
