# sweetcornna/chaoxing-fanya

> Web 面板 + CLI 双形态刷课程序

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/sweetcornna/chaoxing-fanya |
| Star | 35 |
| 主要语言 | Python（Flask 后端）/ React（前端） |
| 许可协议 | GPL-3.0（LICENSE 为 GPLv3 全文） |
| 分类 | 协议自动化 |
| 本地镜像 | site/repos/sweetcornna__chaoxing-fanya/ |

## 项目定位

基于 Samueli924/chaoxing 的二次开发，主线是「把命令行脚本搬到网页上」：Flask 提供登录、选课、启动/轮询任务、拉日志的接口，React + TailwindCSS 前端做可视化配置与实时日志；同时保留 `main.py` 命令行模式，便于脚本化与 Docker 部署。相对原项目的增量是 OCR（PaddleOCR 或外部视觉大模型）、外部通知渠道、便携打包与多题库回退。README 顶部徽章仍指向 `ymylive/chaoxing-fanya`，说明它是从上游仓库派生出来的。

## 实现原理

### 登录方式

`api/base.py` 的 `login()`：`POST https://passport2.chaoxing.com/fanyalogin`，用 `api/cipher.py` 的 AES 加密手机号与密码；`login_with_cookies()` 从 `cookies.txt` 读取会话，并访问 `mooc2-ans/mooc2-ans/visit/courselistdata` 校验 cookie 是否仍有效。Web 端由 `app.py` 的 `/api/login` 转调，成功后把登录态留给后续 `/api/start`。

### 任务点处理

- 视频：`study_video()` 先 `GET https://mooc1.chaoxing.com/ananas/status/{objectid}?k={fid}&flag=normal` 取 `duration`/`dtoken`，心跳走 `https://mooc1.chaoxing.com/mooc-ans/multimedia/log/a/{cpi}/{dtoken}`，参数含 `playingTime`、`duration`、`clipTime=0_{duration}`、`objectId`、`otherInfo`、`courseId`、`jobid`、`userid`、`isdrag=3`、`view=pc`、`enc`、`dtype`。`get_enc()` 为 MD5(`[clazzId][userid][jobid][objectId][playingTime*1000][d_yHJ!$pdA~5][duration*1000][0_duration]`)。
- 音频：同一接口，`dtype=Audio`。
- 文档 / 阅读：`ananas/job/document`（带 `knowledgeid`、`jtoken`）、`ananas/job/readv2`。
- 章节测验 / 作业：题目经 `api/answer.py` 的题库链作答，`api/cxsecret_font.py` + `api/decode.py` 处理字体混淆；是否提交由 `[tiku] submit` 与 `cover_rate` 决定，覆盖率不足只暂存。
- 签到：仓库内没有 `api/sign.py`，`api/process.py` 也不含签到活动处理，即不支持签到。
- OCR：`api/vision_ocr.py` 支持 OpenAI/Claude/Qwen/SiliconFlow 等视觉模型，配置走 `CHAOXING_VISION_OCR_PROVIDER` / `_KEY` / `_MODEL` / `_ENDPOINT`；本地方案是仓库根的 `PaddleOCR/` 加 `CHAOXING_ENABLE_OCR=1`。

## 使用方式

```bash
# 一键（Windows）
start.bat
# 手动
pip install -r requirements.txt && python app.py       # 后端 :5000
cd web && npm install && npm run dev                   # 前端 :3000
# 命令行
python main.py -c config.ini
python main.py -u 手机号 -p 密码 -l 课程ID1,课程ID2 -a retry
# Docker
docker build -t chaoxing . && docker run -it -v /本地/config.ini:/config/config.ini chaoxing
```

便携版用 `clean_and_build_portable.bat` 生成免 Python 的运行目录。

## 目录结构

- `app.py`：Flask 入口与 `/api/*` 接口（login、courses、config、start、task、logs、health）。
- `main.py`：命令行入口与任务调度（`process_course`、`ChapterTask`、`JobProcessor`）。
- `api/base.py`：协议层；`api/answer.py`：题库（Yanxi / Like / TikuAdapter / AI / SiliconFlow）；`api/notification.py`：ServerChan / Qmsg / Bark / Telegram。
- `web/`：React 前端源码与 `dist`；`api/vision_ocr.py`：视觉 OCR；`PaddleOCR/`：本地 OCR 资源。
- `config.ini.example`、`Dockerfile`、`start.bat`、`clean_and_build_portable.bat`。

## 许可协议

GPL-3.0。README 追加声明：仅允许在相同许可证下开源免费使用与再分发，禁止闭源商业化与任何盈利行为；衍生作品需同样开源。

## 风险提示

`config.ini` 里明文存手机号与密码，`web_config.json` 还会把前端填写的内容再落一份盘。Flask 默认监听本机端口且 `CORS(app)` 全开，若改成对外网暴露就相当于把刷课后端连同题库 Key 一起交出去。题库与通知都需要第三方 token/Key，题目文本外发。README 与仓库内 `config.ini.example` 已经脱节：示例里写的是 `[tiku] type = ai`、`[notification] type = pushplus`，而代码实际读取的是 `provider` 键（`get_tiku_from_config()` / `get_notification_from_config()`），照示例改会直接落到「未找到题库配置，已忽略题库功能」，配置时要以 README 的 `provider=` 写法为准。
