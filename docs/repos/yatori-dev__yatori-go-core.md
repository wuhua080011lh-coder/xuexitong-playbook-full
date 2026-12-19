# yatori-dev/yatori-go-core

> Yatori 系列的 Go 协议核心库，统一多平台 SDK

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/yatori-dev/yatori-go-core |
| Star | 61 |
| 主要语言 | Go（`go.mod` 声明 1.27.3） |
| 许可协议 | MIT（Copyright 2023 ChangBaiQi） |
| 分类 | 协议自动化 |
| 本地镜像 | site/repos/yatori-dev__yatori-go-core/ |

## 项目定位

不是可执行程序，而是**给二次开发用的库**：`go get github.com/yatori-dev/yatori-go-core` 之后，用 `yatori.New(yatori.Config{...})` 拿到一个 `yatori.Client` 接口，就能对十四个在线学习平台做登录、取课程、取节点树、提交学习进度、做作业、做考试。它是 `yatori-go-console` 的 v3 内核，把原先散在 `api/*`、`aggregation/*` 的协议实现收进 `internal/` 并对内隐藏，对外只留 `yatori.go` / `types.go` / `errors.go` 三个文件作为唯一入口。设计上刻意把 `Study` 做成「提交一次进度」的原语，把循环、间隔、风控节奏交给调用方。

## 实现原理

### 登录方式

学习通走 `internal/api/xuexitong/XueXiTongLoginApi.go`：常量 `KEY = "u2oh6Vu^HWe4_AES"`，对手机号与密码分别做 AES-128-CBC（密钥即 IV）后 base64，`POST https://passport2.chaoxing.com/fanyalogin`，`fid=-1&t=true&forbidotherlogin=0&validate=`。也支持 `LoginWithCookie` 直接灌 Cookie。`Login()` 里会先调 `driverutil.EnsureOCR()`——验证码识别依赖 ddddocr + ONNX Runtime（这是 CGO 依赖的来源），OCR 模型只在首次登录相关平台时释放到运行目录的 `./assets`。其他平台各有入口：英华/海旗要额外填 `URL`；CQIE 可以把 access_token 填进 `Account.Cookie`；智慧树实现 `yatori.QRCodeLogin` 接口，通过 `QRCode(ctx)` 出图 + `WaitQRCode(ctx, token)` 轮询。

### 任务点处理

能力位定义在 `core/capability.go`（`CapLogin`、`CapCookieLogin`、`CapCourses`、`CapTree`、`CapStudy`、`CapWorks`、`CapExams`、`CapSignIn`、`CapQRCodeLogin`）。学习通适配器 `internal/driver/xuexitong/adapter.go` 的能力位是 `CapLogin|CapCookieLogin|CapCourses|CapTree|CapStudy|CapWorks|CapExams`——**没有 `CapSignIn`**，`SignIn()` 直接返回 `core.Unsupported(core.XueXiTong, "sign_in")`，也就是 core 层不管签到（签到在 console 那一层另有实现）。

- **视频/音频**：`studyVideo()` 走 `agg.VideoSubmitStudyTimeAction(c.cache, p, position, mode, isdrag)`；签名在 `internal/api/xuexitong/XueXiTongCardApi.go`，明文为 `[ClassID][UserID][JobID][ObjectID][playingTime*1000][d_yHJ!$pdA~5][Duration*1000][clipTime]`，取 MD5 后作为 `enc`；音频在 `XueXiTongAudioApi.go` 里同一套算法。`StudyActionStart` / `StudyActionFinish` / `StudyModeWeb` / `StudyModeFast` 各有分支，`isdrag` 也由调用方指定。
- **文档**：`studyDocument()` 调 `ReadV2PointPeReport`（Fast 模式）或 `ReadV2PointWebReport`（普通模式）。
- **外链**：`studyHyperlink()` 调 `HyperlinkDtoCompleteReport(p, 3, nil)`，一次即完成。
- **直播**、**讨论（BBS）**：`internal/aggregation/xuexitong/point/` 下分别有 `Live.go`、`Bbs.go`。
- **作业/考试**：`Works()` 用 `agg.PullWorkListAction` 取列表，`DoWork()` 走 `XuXiTongWorkAction.go`；考试走 `XueXiTongExamAction.go`。答案来源由 `StudyRequest.Source` / `AnswerSourceAI` 决定，AI 侧在 `internal/api/xuexitong/XueXiTongAIApi.go` 与 `que-core/`（标准题目模型 + 题库）。
- **人脸与滑块**：学习通目录下另有 `XueXiTongFaceAction.go`、`XueXiTongSliderAction.go`、`captcha_retry.go`，说明协议层包含人脸校验与滑块识别。

## 使用方式

`go get github.com/yatori-dev/yatori-go-core`，要求 Go 1.27+ 且开启 CGO（SQLite / ONNX Runtime）。最小示例见 README：`yatori.New` → `client.Login(ctx)` → `client.Courses(ctx)` → `client.Tree(ctx, course)` → 遍历 `yatori.Flatten(nodes)` 调 `client.Study(ctx, StudyRequest{...})`。可选 `Options.ProxyURL` 与 `Options.AI`（`AIDeepSeek` 等）。`Capabilities()` 可先判断能力位再调用，避免拿到 `ErrUnsupported`。开发用 `go build ./... && go vet ./... && go test ./core ./internal/driver/... .`。注意部分平台仍沿用相对路径写 `./assets`（验证码图片、职教云辅助 exe、学习通人脸素材），运行目录必须可写。

## 目录结构

- `yatori.go` / `types.go` / `errors.go`：唯一对外入口（`New`、`Client`、`Study` 等类型与错误）。
- `core/`：接口、领域模型、能力位、错误、动态分发（`dispatch.go` 支持 `Call(ctx, Action, params)`）。
- `internal/driver/`：各平台适配器（`xuexitong/`、`yinghua/`、`icve/`…），外部不可导入。
- `internal/api/`：底层协议实现；`internal/aggregation/`：业务动作（原 `aggregation/`）。
- `que-core/`：AI 题库与标准题目模型。
- `config/`、`global/`、`common/`、`utils/`、`models/`：兼容保留层，新代码不需要。
- `cmd/hello/`、`examples/`：示例与回归测试（旧测试需 `examples/TestData.yaml` 与真实账号）。

## 许可协议

MIT，允许商用与再分发，保留版权与许可声明即可。上游各平台协议实现由 yatori 团队自行编写，README 未列第三方代码来源。

## 风险提示

虽然是库、不含调度，但它把所有该有的能力都准备好了：绕过人脸、滑块识别、AI 答题、暴力模式原语，`yatori-go-console` 那层的激进行为正是建立在这套 API 上。`examples/` 里的旧测试依赖 `TestData.yaml` 与**真实账号**，clone 后误跑会真的打线上接口。CGO + ONNX + SQLite 的组合让交叉编译和部署门槛不低，`assets` 目录必须可写这点容易被忽略而在容器里踩坑。README 的平台能力表把「考试」一栏给学习通打了 ✅，而签到没有列，读表时要看清各列含义，别以为 core 支持签到——`SignIn()` 明确返回 `Unsupported`。
