# yatori-dev/yatori-go-console

> Go 编写的多平台刷课控制台（含 Web 管理）

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/yatori-dev/yatori-go-console |
| Star | 634 |
| 主要语言 | Go（`go.mod` 声明 1.27.3；元数据把仓库语言记为 HTML，以代码为准） |
| 许可协议 | MIT（Copyright 2023 ChangBaiQi） |
| 分类 | 协议自动化 |
| 本地镜像 | site/repos/yatori-dev__yatori-go-console/ |

## 项目定位

Yatori 系列的命令行/服务端外壳，覆盖面在同类里最广：学习通、英华学堂、仓辉实训、创能实训、社会公益课、重庆工业学院、学习公社（ENAEA）、大学生/中小学网络党校、码上研训、随行课堂、智慧职教、青书学堂等十余个平台。README 已说明协议核心迁移到 `yatori-go-core v3` 统一 SDK（`yatori.Client`），本仓库负责配置、调度、日志、通知与 Web 管理。

## 实现原理

### 登录方式

按平台在 `config.yaml` 的 `users` 里配 `accountType` 与 `account`/`password`；学习通额外支持 `loginMode`：`web`（网页登录，默认）或 `app`（模拟 Android 客户端登录，自动获取人脸签名 `cid`/`sc`，用于绕过人脸认证）。`ParsePlatform` 会把旧别名 `CANGHUI` 归一到 `YINGHUA`（仓辉是英华套壳）。验证码识别依赖 `ddddocr-go` + `onnxruntime`。

### 任务点处理

以 `logic/legacy/xuexitong/XueXiTongPart.go` 为例，学习通侧按任务类型分派：

- `ExecuteVideo` / `ExecuteAudio`：按 `videoModel` 分普通与「暴力模式」（无视前置限制、多任务点并发）；进度与上报细节在 core SDK 内。
- `ExecuteDocument`、`ExecuteHyperlink`、`ExecuteLive`、`ExecuteBBS`：分别处理文档、链接、直播回放与讨论。
- `chapterTestAction`：章节测验；`workAction`：作业；`examAction`：考试。作答可接 AI（`aiType` 支持通义、硅基流动、豆包、智谱、星火、OpenAI、DeepSeek、MetaAI、OTHER）或外部题库（`apiQueSetting.url`，需遵循官方题库接口规范）。
- `autoExam` 取 0/1/2/3（不考 / AI 考 / 外部题库 / 学习通免费 AI），`examAutoSubmit` 取 0/1/2（智能提交：有空题只保存）。
- 其他平台在 `logic/legacy/` 下各有 `*Part.go`，均为适配层，实际请求在 core。

### 课程与进度

`logic/progress/` 记录本地进度，支持「自动继续上次记录时长刷课」；`logic/runner/` 负责并发与平台分派（含多个测试文件覆盖章节顺序、并发、登录方式、节点规则）。

## 使用方式

普通使用：下载 Releases 解压，改 `command/config.yaml`（`accountType`、`url`、`account`、`password`、`coursesCustom`），双击 `start.bat`。Linux 推荐 Docker（作者说明二进制在 glibc 2.35 下编译，CentOS 7 等老系统会报错）。Web 模式：`./yatori-go-console --web`，前端在 `frontend/` 用 pnpm 构建到 `frontend/out`，然后访问 `http://localhost:8080/web/`，账号存到本地 SQLite `yatori.db`。开发需 Go 1.27.3 + gcc。官方另提供配置文件生成器与文档站。

## 目录结构

- `main.go`：入口，依次初始化、打印 Logo、显示公告、`logic.Lunch()`。
- `command/`：`config.yaml` 模板、`start.bat`、配置文件生成器 HTML。
- `logic/`：`Lunch.go` 启动流程、`runner/`、`progress/`、`legacy/`（各平台适配）。
- `config/`、`dao/`、`entity/`、`global/`、`init/`、`utils/`、`web/`（Gin + SQLite）、`frontend/`、`examples/`、`Dockerfile`、`go.mod`。

## 许可协议

MIT，允许商用与再分发。README 另声明「程序做了账号限制避免滥用，严禁贩卖，严禁滥用」，属于额外意愿表达。

## 风险提示

功能列表里直接写着「绕过人脸认证」「暴力模式（会被检测到）」「自动考试」，是同类项目中最激进的，风控与违规风险最高。`config.yaml` 明文保存账号密码、邮箱 SMTP 密码与 AI `API_KEY`；Web 模式的账号进 SQLite。README 说「作者学业繁忙，2025 年后才更新」，但代码已迁移到 core v3，说明文档滞后。`logic/legacy/` 与 core 双份逻辑并存，改行为时容易改错地方。默认多账号并发 + 秒刷模式，触发风控概率显著高于单机脚本。
