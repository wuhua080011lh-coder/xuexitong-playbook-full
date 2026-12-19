# liuyunfz/chaoxing_tool

> Python 命令行刷课与资源下载工具

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/liuyunfz/chaoxing_tool |
| Star | 420 |
| 主要语言 | Python |
| 许可协议 | GPL-3.0 |
| 分类 | 协议自动化 |
| 本地镜像 | site/repos/liuyunfz__chaoxing_tool/ |

## 项目定位

纯 `requests` 实现的超星/尔雅命令行助手：登录后读取课程与章节，把任务点按类型分发到不同模块处理，另外提供课程资源下载、刷学习次数、刷观看时长四类功能。定位是「可扩展的重构版」——功能以插件目录形式动态加载，运行时用菜单选择，配置集中在 `config.yml`。

## 实现原理

### 登录方式

手机号 + 密码，或直接贴 Cookie。密码走 `https://passport2.chaoxing.com/fanyalogin`，`fid=314`，密码经 `utils.encrypt_des(password, "u2oh6Vu^")` 加密后提交；Cookie 登录则用 `https://i.chaoxing.com/base/settings` 校验，并从 Cookie 里正则取 `_uid`。README 说明 Cookie 有效期约 3–30 天。

### 任务点处理

- 课程：`https://mooc2-ans.chaoxing.com/mooc2-ans/visit/courses/list?...&size=500`，xpath 解析 `#courseList/li` 得到 courseId、clazzId、cpi。
- 章节任务点：先 `https://mooc1.chaoxing.com/mycourse/studentstudyAjax?courseId=&clazzid=&chapterId=&cpi=` 取 `#cardcount` 得到页数，再逐页请求 `https://mooc1.chaoxing.com/knowledge/cards?clazzid=&courseid=&knowledgeid=&num=&ut=s&cpi=`，从返回脚本里正则抠出 `mArg` JSON，遍历 `attachments`，只处理 `job` 键存在（未完成）的项。
- 视频（`classis/Media/Video.py`）：先 `https://mooc1-1.chaoxing.com/ananas/status/{objectId}?k=&flag=normal` 拿 `duration`/`dtoken`，再向 `defaults.reportUrl` 拼 `/{dtoken}?clazzId=&playingTime=&duration=&clipTime=0_<duration>&objectId=&otherInfo=&jobid=&userid=&isdrag=4&view=pc&enc=&rt=&dtype=Video&_t=`；`enc = md5("[clazzId][userid][jobid][objectId][time*1000][d_yHJ!$pdA~5][duration*1000][0_duration]")`，返回 `isPassed` 即视为完成。`video-mode=0` 为一次性直接提交满时长，`video-mode=1` 走 `functions/set_time` 起线程按真实时长慢刷。
- 音频：`module=insertaudio` 的视频附件复用同一提交逻辑，`dtype=Audio`。
- 阅读/文档/图书/直播：分别由 `Read.py`、`Document.py`、`Book.py`、`Live.py` 处理，直播同样起等时长线程。
- 章节测验、作业、考试：明确不支持，`config.yml` 的说明文字写明「本项目支持一键完成的任务点不包括考试与测试」。

## 使用方式

二选一：下载 Release 里的 `chaoxing_tool.zip` 解压运行 `main.exe`（仅 Windows）；或 `pip install -r requirements.txt` 后 `python main.py`。依赖 `loguru`、`pyDes`、`requests`、`lxml`、`PyYAML`。配置改 `config.yml`：`GloConfig.timeout/delay/headers/debug`、`FunConfig.deal-mission.video-mode` 与 `single-thread`、`FunConfig.set-log.delay`、`UserData.cookie/auto-sign`（退出时会把当前 Cookie 写回）。

## 目录结构

- `main.py`：入口，登录 → 读课程 → 动态 `importlib` 加载 `functions/*` 生成菜单。
- `config.py` / `config.yml`：配置读取与配置文件本体。
- `utils.py`：`doGet`/`doPost`/`encrypt_des`/`xpath_first` 等基础能力。
- `classis/User/`、`classis/Course/`：用户登录态与课程、章节数据结构。
- `classis/Media/`：`Video`、`Document`、`Read`、`Book`、`Live` 各任务点实现。
- `functions/deal_mission/`：一键完成任务点；`functions/media_download/`：资源下载；`functions/set_time/`：刷观看时长；`functions/set_log/`：刷学习次数。

## 许可协议

GPL-3.0。允许使用、修改、再分发，但衍生作品须以 GPL-3.0 开源；README 额外声明仅供学习、勿用于商业用途或破坏他人知识产权。

## 风险提示

- 启用 `auto-sign` 后 Cookie 会明文写回 `config.yml`，文件一旦外泄等价于交出账号。
- 等时长模式默认 `single-thread: false`，会为每个待完成视频同时起线程，并发较高，容易触发风控。
- README 与实际不符两处：示例配置写 `video-mode: 0`，仓库里的 `config.yml` 默认是 1；`git clone` 地址误写成 `liuyunfz/graph-project.git`。
- 程序在登录时直接打印 `Cookie`（`User.__str__`），日志外传即泄露凭据。
- 作者自述「不能完全保证不被系统识别异常」；GPL-3.0 项目再分发需保留协议与源码。
