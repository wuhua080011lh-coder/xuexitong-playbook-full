# lispringing/SuperStar

> 学习通刷课 + 大模型答题的本地优先方案

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/lispringing/SuperStar |
| Star | 995 |
| 主要语言 | Python |
| 许可协议 | 未声明（无 LICENSE 文件，README 另有禁止售卖声明） |
| 分类 | 协议自动化 |
| 本地镜像 | site/repos/lispringing__SuperStar/ |

## 项目定位

从 `Samueli924/chaoxing` 派生的协议刷课程序（README 自述「灵感来源」），保留原有任务点逻辑，重心放在两件事上：把答题从「题库」扩展到「大模型 + 多题库回退链」，以及把作业、听力题、多账号这些原版没有的场景补全。README 用两万余字节的篇幅把三种部署方式（本地 / GitHub Actions / Docker）和常见问题都写全了，并默认推荐本地部署，理由是凭据不出本机。

## 实现原理

### 登录方式

- 账号密码：`POST passport2.chaoxing.com/fanyalogin`（`api/base.py`）。
- Cookie 免密：`--use-cookies` 读 `cookies.txt`，可用 `cookies_import.py` 把浏览器导出的 cookie 转格式；账号被风控或触发二次验证时的替代路径。
- 机构账号：`org_login.py` 存在但 README 标注「开发中，暂不支持」。

### 任务点处理

- **课程 / 章节**：`mooc2-ans.chaoxing.com/mooc2-ans/visit/courselistdata` 取列表，`GET mooc1.chaoxing.com/mooc-ans/knowledge/cards` 解析任务点。
- **视频 / 音频**：`ananas/status/{objectid}` 取 `dtoken` 与 `duration`，`GET mooc1.chaoxing.com/mooc-ans/multimedia/log/a/{cpi}/{dtoken}` 上报；`enc` 与上游同构——`[clazzId][userid][jobid][objectId][playingTime*1000][固定盐][duration*1000][0_duration]` 取 MD5；支持 `-s` 倍速（上限 2）、`-j` 章节并发。
- **文档 / 阅读**：`ananas/job/document`、`ananas/job/readv2`。
- **章节测验**：`api/work` 取卷 → 字体混淆还原（`cxsecret_font.py`、`decode.py`、`font_decoder.py`）→ 题库/大模型作答 → `work/addStudentWorkNew` 提交；`submit` 与 `cover_rate` 控制是否提交，覆盖率不达标时按 `notopen_action` 决定重试或跳过。
- **作业**：`do_homework.py` 是独立入口，批量模式需要课程 `enc`；首次用 `--seed <作业链接>` 提交一份，从响应里正则取 `?enc=([0-9a-f]{32})` 并缓存到 `.homework_enc.json`。支持 `--list-only`、`--title` 过滤、`--no-cache`。
- **听力/视频题**：`[asr]` 段选择本地 `faster-whisper` 转写或远程接口，未安装时退化为按选项猜。
- **签到**：仅普通签到（`pre_sign` + `pptSign/stuSignajax`），README 说明默认未接入主流程，需自行新建 `signin.py` 调用；位置签到未实现。
- **公式渲染**：`api/mathfmt.py` + `_mathjax/` 把主观题 LaTeX 转成学习通可显示的内联 SVG。

## 使用方式

Windows 本地：解压 → `install.bat`（建 `.venv`）→ 复制 `config_template.ini` 为 `config.ini` 填 `[tiku]`（`provider` 可取 `TikuYanxi`/`TikuGo`/`TikuLike`/`TikuAdapter`/`AI`/`SiliconFlow`，支持逗号串成回退链）→ `run.bat` 交互选课。常用参数：`-u/-p/-l`、`-s`、`-j`、`--skip-work`、`--redo-finished`、`--no-cache`。多账号用 `accounts.bat add/list/run`。亦可 Docker 挂载 `/config/config.ini`，或用 GitHub Actions（需先 Leave fork network 再转 Private）。

## 目录结构

- `main.py`：主流程；`do_homework.py`：作业模块；`accounts.py`、`accounts.bat`：多账号。
- `cookies_import.py`、`org_login.py`：登录辅助；`config_template.ini`：全部配置项。
- `api/`：`base.py`（协议）、`answer.py`（题库与大模型）、`cipher.py`、`decode.py`/`cxsecret_font.py`、`captcha.py`、`mathfmt.py`、`live.py`、`notification.py`、`process.py`。
- `_mathjax/`：公式渲染；`resource/`、`images/`：素材；`install.bat`/`run.bat`/`run-redo.bat`；`本地运行说明.md`。

## 许可协议

仓库无 LICENSE 文件，属未声明。README 允许自用，但明确禁止倒卖、售卖、二次传播，违反即与作者无关；这不是正式开源许可，二次分发缺乏授权基础。

## 风险提示

README 说默认只保存手机号与课程（`.run_profile.json`），但多账号模式会把账号密码写进 `accounts.json`，README 自己也写明了这一点；`run.bat -p` 还会让密码进 shell 历史。`config.ini` 明文存大模型 API Key 与题库 token。作业与章节测验是自动作答并提交，性质上属于代替完成学业任务。额外依赖 `_mathjax`（Node）与 `faster-whisper`（约 150MB 模型），听力题会把音频本地转写。README 与 `config_template.ini` 有小出入：模板里 `[common]` 段重复出现两次，且 README 提到的 `add_learning_count`、`auto_sign` 在默认模板中未列出，需以 `main.py` 的实际读取键为准。
