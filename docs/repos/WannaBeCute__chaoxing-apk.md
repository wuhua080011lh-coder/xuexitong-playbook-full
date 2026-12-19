# WannaBeCute/chaoxing-apk

> 把刷课脚本装进安卓手机常驻运行

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/WannaBeCute/chaoxing-apk |
| Star | 30 |
| 主要语言 | Kotlin（UI/服务）+ Python（脚本） |
| 许可协议 | GPL-3.0（LICENSE 为 GPLv3 全文，README 明确沿用上游 GPL-3.0） |
| 分类 | 桌面客户端 |
| 本地镜像 | site/repos/WannaBeCute__chaoxing-apk/ |

## 项目定位

不是新写一套协议，而是给 Samueli924/chaoxing 套一层安卓壳：用 Chaquopy 把 Python 解释器与脚本一起打进 APK，用 Jetpack Compose 做界面，用前台服务保证脚本能在手机上 24 小时挂着。面向「没有电脑、也不想折腾服务器」的用户。它的技术难点不在刷课逻辑，而在「Chaquopy 里没有终端、`sys.stdin` 恒为 EOF」的交互改造。

## 实现原理

### 登录方式

沿用上游 `app/src/main/python/main.py` 与 `api/base.py`：手机号 + 密码走 `passport2.chaoxing.com/fanyalogin`（AES 加密），或 `use_cookies=true` 时读 `cookies.txt`。验证码 OCR 依赖 `ddddocr`，但该包要 onnxruntime、安卓没有 wheel，APK 未内置，走上游 `api/captcha.py` 的降级分支。

### 任务点处理

- 视频 / 音频 / 文档 / 阅读：沿用上游 `api` 包（`base.py`、`decode.py`、`cxsecret_font.py` 等），包含 `ananas/status` 取状态、`multimedia/log` 心跳与 `enc` 计算、`ananas/job/document`、`ananas/job/readv2`。脚本本身未改动，README 明确写「上游脚本（未改动）」。
- 章节测验 / 作业：`[tiku] provider` 支持多题库回退（TikuYanxi、TikuLike、TikuAdapter、AI、SiliconFlow、TikuGo、TikuManual，可写成 `provider=TikuGo,TikuYanxi` 顺序查询）；`submit` 决定达覆盖率是否提交，`cover_rate` 默认 0.9；`work_max_retries` 支持答错后带错题重问 AI 最多 3 轮。
- 交互桥：`android_bootstrap.py`（约 42KB）接管 `builtins.input`——把提示写成 `ui/request.json` 并轮询 `ui/response.json`，按提示关键字弹文本/密码框、课程多选、是/否对话框；接管 `time.sleep`，收到 `ui/stop.flag` 就抛 `KeyboardInterrupt`；同时把 stdout/stderr 落盘 `run.log` 供 APP 增量读取。入口不用 `runpy.run_path`，改成自己 `compile()` + `exec()` 以绕开 Chaquopy 的 import 钩子。
- 签到：`app/src/main/python/api/` 下没有 `sign.py`，也不含签到活动接口，即不支持签到。

## 使用方式

普通用户直接从 Release 装 APK（当前 `versionName 1.2.1`）：先逐个授予通知、后台常驻/电池优化、网络权限，再在「设置 → 配置文件参数」里填账号密码与题库，选择「按配置文件运行」。开发者构建需要 JDK 17+、Android SDK，以及构建机上的 Python 3.13（供 Chaquopy 装依赖），然后 `./gradlew assembleDebug`，产物在 `app/build/outputs/apk/debug/`。

## 目录结构

- `app/src/main/python/`：`main.py` + `api/`（上游协议层）、`android_bootstrap.py`（运行桥接）、`openai.py`（接口兼容层）、`pyaes/`（内置源码）。
- `app/src/main/java/com/cxrunner/app/`：`MainActivity.kt`、`service/RunnerService.kt`（前台服务）、`service/ScheduleScheduler.kt`（定时）、`ui/`（主页/设置/帮助与 `Markdown.kt` 渲染器）、`data/`（配置与状态持久化、`UpdateManager.kt`）。
- `app/src/main/res/raw/config_template.ini`：生成 `config.ini` 的骨架模板。
- `app/src/main/assets/`：字形映射表资源与帮助页 Markdown。

## 许可协议

GPL-3.0，作为上游 GPL-3.0 项目的打包衍生作品沿用同一许可。README 声明仅供学习交流、禁止盈利。

## 风险提示

`config.ini` 里明文存手机号与密码，文件落在 `/data/data/com.cxrunner.app/files/chaoxing`，手机 root 或备份导出即可读出。常驻前台服务 + 长时间挂机会持续制造心跳请求，风控与掉课风险都由用户承担。`ddddocr` 未内置意味着遇验证码会失败，脚本会停在输入框等待。README 自述「本项目由 AI 辅助生成」，UI 与调度代码量大（`MainScreen.kt`、`SettingsScreen.kt` 各 35KB），改版后行为需自行验证。
