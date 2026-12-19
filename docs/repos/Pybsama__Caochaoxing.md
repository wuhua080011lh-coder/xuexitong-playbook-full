# Pybsama/Caochaoxing

> 四平台原生的非官方学习通客户端（Swift + Kotlin）

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/Pybsama/Caochaoxing |
| Star | 92 |
| 主要语言 | Swift（macOS/iOS）+ Kotlin（Android/Windows） |
| 许可协议 | AGPL-3.0-only |
| 分类 | 桌面客户端 |
| 本地镜像 | site/repos/Pybsama__Caochaoxing/ |

## 项目定位

「草超星」是目前少见的**全原生多端**学习通客户端：macOS / iOS / iPadOS 用 Swift 6 + SwiftUI，Android / Windows 用 Kotlin 2.0.21 + Compose（Windows 端直接复用 `android/core` 这个纯 JVM 协议库）。它把事情做得比一般代签工具宽——课程列表、章节任务点、视频/音频/文档进度、5 类签到与签退、环信群聊、本地滑块与底库人脸核验，都在客户端内完成。上游协议参考并改写了 `aquamarine5/ChaoxingSignFaker`，因此必须按 AGPL 发布。作者在 README 里非常坦白：代签功能「尚未经过大范围测试」，真人课堂签到他没有实测过。

## 实现原理

### 登录方式

`Sources/ChaoxingCore/Crypto/ChaoxingCrypto.swift` 里定义了协议常量：`transferKey = "u2oh6Vu^HWe4_AES"`（登录字段 AES-128-CBC 加密，密钥即 IV，PKCS7，输出 base64）与 `imDesKey = "SL2(M/eD"`（解密环信 IM 密码的 DES-ECB）。`ChaoxingAuthService` 走 `passport2.chaoxing.com` 的网页登录并维护 Cookie；`ChaoxingHTTPClient` 统一注入 UA 与 Cookie，遇到 401/403/302 或识别到登录页会触发 `reLoginIfStale` 单次重登。会话持久化：iOS 存沙盒 `state.json`，macOS 存 `~/Library/Application Support/Caochaoxing/state.json`（0600），Android 用 Keystore AES-256-GCM 写 `state.enc`，Windows 用 DPAPI 写 `state.dpapi`。

### 任务点处理

协议核心在 `Services/ChaoxingCourseStudyService.swift`，注释密集且大量引用学习通前端 `documentJob.js`、`index.js`、`ananas/modules/*/index.html` 的实际行为：

- **章节结构**：已知 `cpi` 时走 `mycourse/studentstudycourselist` 拿 `h3/h4/h5` 三级树；也支持 `mooc1-api.chaoxing.com/gas/clazz?id=&fields=...` 与 `mooc2-ans` 页。任务点靠 `cardcount` 分页 + `knowledge/cards` 取 `mArg`，对每个视频/音频再并发解析 `ananas/status/{objectId}` 与 `ananas/live/liveinfo`。
- **视频/音频**：签名函数把 `[clazzId][userId][jobId][objectId][playingTimeMs][d_yHJ!$pdA~5][durationMs][clipTime]` 拼起来取 MD5（`encSalt` 常量就在文件头），上报到 `reportUrl`（默认 `{studyBase}/mooc-ans/multimedia/log/a/{cpi}`），带 `dtoken`。`reportTimeInterval` 从 `mArg.defaults` 读，默认 60 秒。支持 1/2/3/5/8/10 路并发同步看课，等画面缓冲完成后才起算，中途缓冲自动暂停计时；直播回放 HLS→MP4 自动回退，403 会降速。
- **文档（PDF/PPT）**：按 `documentJob.js` 的 `checkJobFinish` 逻辑，判定条件是 `jobid` 非空且 `jtoken` 存在，然后调官方 `{studyBase}/mooc-ans/job/document` 上报，返回 `status:true` 视为完成。
- **章节测验**：macOS 端不是逆向提交接口，而是内嵌 `WKWebView`（`MacInAppWebView.swift`）自动注入当前账号 Cookie，打开测验页让人工作答，关页后刷新任务点状态。这样规避了字体混淆与 `enc_work` 一类问题，但也意味着没有自动答题。
- **签到**：`Signers/ChaoxingSignExecutor.swift` 覆盖完整链路——`newsign/preSign`（POST `ext`）→ `pptSign/analysis` 正则取 `code='\+'xxx'` → `pptSign/analysis2` → `pptSign/stuSignajax`。5 类：普通/拍照（可带 `objectId`、`deviceCode`）、二维码（`enc`，带过期与归属校验 `isQRCodeExpired`）、手势与签到码（先 `widget/sign/pcStuSignController/checkSignCode` 校验 `result==1`）、位置（`latitude`/`longitude` 六位小数 + 随机偏移，`ifTiJiao=1`，附 `locationResult` JSON 与 `vpProbability`/`vpStrategy`）。另有 `appendFaceParameters` 走服务端人脸底库比对、`ChaoxingImageObfuscator` 对拍照做 EXIF 归一化+微裁切+像素扰动+JPEG COM 注记防重复。滑块验证码由 `ChaoxingCaptchaSolver` 纯本地像素边缘梯度匹配，失败回退手动弹窗。

## 使用方式

macOS：`swift test && swift build -c release --product CaochaoxingMac`，要求 macOS 14+、Swift 6。iOS：用 Xcode 打开 `Caochaoxing.xcodeproj`（打开 `Package.swift` 只有核心库），自备 Team 与 Bundle ID 签名，要求 iOS 17+。Android：`./android/gradlew -p android :core:test :app:testDebugUnitTest :app:assembleDebug`，JDK 17/21 + SDK 35。Windows：`.\windows\gradlew.bat -p windows :app:createDistributable` 或 `:app:packageMsi`（需要 WiX）。Releases 提供 macOS `.app.zip`、Windows 便携 ZIP/`.msi`、Android APK。

## 目录结构

- `Sources/ChaoxingCore/`：Swift 协议核心——`Network/`、`Crypto/`（AES/DES/滑块/二维码解析）、`Services/`（登录、课程、看课、签到、群聊）、`Signers/`、`Stores/`、`Models/`。
- `Sources/CaochaoxingMac/`：macOS SwiftUI 客户端，含 `MacBatchWatchWorker` 并发看课与内嵌 WebView。
- `Sources/CaochaoxingIOS/`：iOS/iPadOS 页面与状态机。
- `android/core/`：纯 JVM Kotlin 协议库（Windows 端也复用）；`android/app/`：Compose 应用。
- `windows/`：Compose Multiplatform 桌面端。
- `Tests/`、`docs/`：离线单元测试与各端验证记录；`THIRD_PARTY_NOTICES.md` 说明上游出处。

## 许可协议

AGPL-3.0-only，允许商用与再分发，但修改后的程序若提供网络服务也必须开源；上游 `aquamarine5/ChaoxingSignFaker` 的协议实现版权仍归原作者。README 另有「仅限学习研究、后果自负」的用途倡议，并说明该倡议不额外限制 AGPL 已授予的权利。注意：应用图标与封面素材来自《BLACK SOULS II》，授权状态作者自己标注为「待确认」。

## 风险提示

功能面覆盖代签、虚拟定位、防重复拍照、人脸底库核验与并发刷课，属于平台明文禁止的行为，风控与校规风险最高的一档。README 自己承认代签未经真实课堂验证，客户端提示成功不等于后台考勤有记录。iOS 端 `state.json` **未加密也未放 Keychain**，登录字段用的还是公开固定密钥，「不可当作密码保险箱」是作者原话；导出的「包含会话」JSON 备份是明文凭据。仓库体量大（Swift 与 Kotlin 两套协议实现并存），任何协议变更都要改两处，容易只改一端。
