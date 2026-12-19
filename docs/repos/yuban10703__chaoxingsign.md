# yuban10703/chaoxingsign

> 单文件 Python 签到脚本（可上云函数）

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/yuban10703/chaoxingsign |
| Star | 611 |
| 主要语言 | Python |
| 许可协议 | 未声明（仓库内无 LICENSE 文件） |
| 分类 | 签到专项 |
| 本地镜像 | site/repos/yuban10703__chaoxingsign/ |

## 项目定位

极简签到脚本：一个约 250 行的 `chaoxingsign.py` 加一个 JSON 配置就能跑，适合丢到腾讯云函数或 `screen` 里长期挂机。README 自述「支持学习通的所有签到」，并内置 Server酱 推送。它的价值在于把签到链路压到最短——没有抽象层、没有题库、没有 UI，读一遍就能看完全部行为；同时也意味着没有任何风控与异常处理。

## 实现原理

### 登录方式

`POST https://passport2-api.chaoxing.com/v11/loginregister`，表单只有 `uname`（手机号）与 `code`（密码），从响应的 cookie jar 里取 `UID` 等字段直接复用。无验证码、无二次验证、无失败重试逻辑。

### 任务点处理

只做签到，不处理任何课程任务点：

- **课程列表**：`GET http://mooc1-api.chaoxing.com/mycourse/backclazzdata`，遍历 `channelList`，取 `content.course.data[0].id`（课程 ID）与 `content.id`（班级 ID）。
- **活动发现**：`GET https://mobilelearn.chaoxing.com/ppt/activeAPI/taskactivelist?courseId=&classId=&uid=`，只挑 `activeType == 2 && status == 1` 的活动；已签过的活动 ID 记在内存列表 `activates` 里避免重复。
- **签到**：`POST https://mobilelearn.chaoxing.com/pptSign/stuSignajax`，统一带 `name`、`address`、`activeId`、`uid`、`longitude`、`latitude`、`objectId`。注释写明「偷了个懒，所有的签到类型都用这个」，普通/位置/拍照/手势/签到码都走同一入口。
- **拍照签到**：启用了 `picname` 时，先 `GET pan-yz.chaoxing.com/api/token/uservalid` 取 `_token`，再 `POST /upload` 上传本地图片拿 `objectId`。
- **推送**：返回 `success` 后调 `https://sc.ftqq.com/<SCKEY>.send`，标题固定「签到辣!」，正文带用户序号、课程名与状态。
- **双模式**：作为主程序时 `while 1` 轮询，每门课间隔 1.5 秒；作为腾讯云函数时导出 `main_handler`，登录 → 拉课 → 扫一遍即退出，配合 README 里的 Cron 示例（如 `0 */10 8-12,14-18 * * 1-5`）定时触发。

## 使用方式

Python 3 + `pip install requests`。把配置写进 `config.json`：`username`、`passwd`、`SCKEY`、`name`、`address`、`latitude`、`longitude`、`picname`，全部是数组，长度可 1（共用）或与账号数一致（逐账号）。直接运行 `python chaoxingsign.py`；云函数需内存 ≥64MB、运行时选 Python 3.6。

> **README 与代码不一致**：README「本地使用教程」第 3 步让人把配置写进 `conf.json`，而 `chaoxingsign.py` 实际 `open('config.json')`。照 README 做会启动失败。

## 目录结构

- `chaoxingsign.py`：主脚本，含 `CxSign` 类与云函数入口。
- `config.json`：配置模板（字段均为数组）。
- `old/`：旧版脚本、Serverless 版、`多用户-test/` 及其云函数变体。
- `PRO-test/`：另一版实现，配 `conf.json`。
- `异步版/emmm.py`：异步试验版。
- `tools/`：`刷关注.py`、`刷收藏量.py`、`刷笔记.py`——与签到无关的刷量工具。

## 许可协议

未声明（无 LICENSE），默认保留所有权利，严格来说不允许再分发或商用。

## 风险提示

`config.json` 明文保存手机号、密码与 Server酱 SCKEY；README 与代码对配置文件名的不一致会直接导致新手跑不起来。完全没有验证码、限流、重试与风控处理，平台一旦加校验就静默失败；`while 1` 长挂会在内存里去重，进程重启后可能重复请求同一活动。`tools/` 里的刷关注、刷收藏量、刷笔记属于刷量脚本，性质和风险都高于签到，不在本知识库推荐范围内。脚本仅支持普通类签到，位置与拍照依赖配置里的固定值，等同于伪造到课证据。
