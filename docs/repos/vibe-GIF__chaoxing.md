# vibe-GIF/chaoxing

> 带签到与本地题库的刷课工具

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/vibe-GIF/chaoxing |
| Star | 21 |
| 主要语言 | Python |
| 许可协议 | GPL-3.0（LICENSE 为 GPLv3 全文） |
| 分类 | 协议自动化 |
| 本地镜像 | site/repos/vibe-GIF__chaoxing/ |

## 项目定位

基于 Samueli924/chaoxing 二次开发的命令行工具，主打三件事：**自动签到**、**本地题库自学习**、**多账号编号菜单**。README 开篇就注明派生关系，作者在增量上确实做了不少活：新增 `api/sign.py`、`api/answer.py` 里加了 `TikuLocal`/`Bailian`，`main.py` 里加了题库管理、题目导出、题库爬取（`crawl_tiku`、`crawl_selftest`、`crawl_by_ai`、`crawl_review`）等子流程。

## 实现原理

### 登录方式

`api/base.py` 的 `login()`：AES 加密后 `POST https://passport2.chaoxing.com/fanyalogin`，成功即写 cookie 文件；Cookie 登录走 `_validate_cookie_session()`，用 `mooc2-ans.chaoxing.com/mooc2-ans/visit/courselistdata` 探活，失效且配了账号密码会自动回退到密码登录。`_login_lock` 用来串行化并发 403 后的重登。

### 任务点处理

- 视频 / 音频：`ananas/status/{objectid}` 取 `duration`、`dtoken`，心跳请求 `https://mooc1.chaoxing.com/mooc-ans/multimedia/log/a/{cpi}/{dtoken}`，参数含 `playingTime`、`duration`、`clipTime=0_{duration}`、`objectId`、`otherInfo`、`courseId`、`jobid`、`userid`、`isdrag=3`、`view=pc`、`enc`、`dtype`，并按需补 `videoFaceCaptureEnc`、`attDuration`、`attDurationEnc`。`get_enc()` 为 MD5(`[clazzId][userid][jobid][objectId][playingTime*1000][d_yHJ!$pdA~5][duration*1000][0_duration]`)。上报有独立限速器（`video_log_limiter = RateLimiter(2)`），403 时在 `rt=0.9` 与 `rt=1` 之间切换重试。
- 文档 / 阅读：`ananas/job/document`、`ananas/job/readv2`。
- 章节测验：`study_work()` 交题库作答，`api/cxsecret_font.py` 处理字体混淆，覆盖率不足时按 `submit`/`cover_rate` 决定只保存。
- 直播：`api/live.py` + `api/live_process.py`。
- 签到：`api/sign.py` 的 `SignIn` 类。线索来自 `mobilelearn.chaoxing.com/v2/apis/active/student/activelist`，详情 `getPPTActiveInfo`，先 `newsign/preSign`，再 `pptSign/stuSignajax` 提交；按 `otherId` 分派——0 普通（`ifphoto=1` 转拍照）、2 二维码（只提示跳过）、3 手势、4 位置（用账号配置的经纬度与地址）、5 签到码（终端输入 4 位码）。

## 使用方式

```bash
pip install -r requirements.txt
cp accounts.example.json accounts.json    # 填手机号/密码，可选 latitude/longitude/address
cp config.example.ini config.ini          # 选题库 provider
python main.py                            # 或双击 chaoxing.bat
```

菜单依次是：查看课程、开始刷课、指定课程、导入 cookie、签到监控、导出题目；主菜单 `T` 进题库管理（统计/导出 JSON/导入 JSON）。根目录的 `ui.py`、`mouse_input.py` 提供简单交互与鼠标输入辅助。

## 目录结构

- `main.py`：CLI 菜单、账号加载、章节并发调度（`ChapterTask`、`JobProcessor`）、题库爬取与题目导出。
- `api/base.py`：协议层；`api/sign.py`：签到；`api/answer.py`：题库（TikuLocal / Bailian / SiliconFlow / Yanxi / Like / TikuAdapter / AI）。
- `api/notification.py`：ServerChan / Qmsg / Bark / Telegram；`api/cxsecret_font.py`、`decode.py`：字体反爬。
- `ui.py`、`mouse_input.py`、`accounts.example.json`、`config.example.ini`、`chaoxing.bat`。

## 许可协议

GPL-3.0。README 声明仅供学习交流、禁止商用，使用者自担风险；GPL 要求衍生分发同样开源。

## 风险提示

`accounts.json` 明文存手机号、密码，还要求填经纬度与详细地址（位置签到用），一旦泄露等于交出身份与位置。README 与代码有两处出入：一是称签到监控「每 30 秒检查一次」，实际 `SignIn.monitor()` 默认 `interval=7`；二是配置段落写 `speed=1.0`、`jobs=4`，而 `config.example.ini` 的默认值是 `speed=0.8`、`jobs=1`，并建议 `use_cookies=true` 规避风控——以示例文件与代码为准。README 还说「同 IP 最多 3 个账号」，代码里没有任何并发上限，纯靠自觉。签到与位置伪造属于明确的代签行为，风险显著高于刷课本身。
