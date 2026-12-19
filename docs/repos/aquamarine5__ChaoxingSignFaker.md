# aquamarine5/ChaoxingSignFaker

> 安卓多账号签到客户端（随地大小签）

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/aquamarine5/ChaoxingSignFaker |
| Star | 1970 |
| 主要语言 | Kotlin |
| 许可协议 | AGPL-3.0（LICENSE 为 AGPLv3 全文） |
| 分类 | 签到专项 |
| 本地镜像 | site/repos/aquamarine5__ChaoxingSignFaker/ |

## 项目定位

面向安卓端的签到工具，覆盖普通、拍照、手势、位置、二维码、签到码六类签到，支持一台设备登录多账号、为他人「代签」、群聊签到、人脸签到与校园定制版。差异化在于完整的 Compose UI、二维码扫码/相册识别，以及针对风控的对抗处理（设备码、坐标偏移、接口域名）。README 明确不支持 iOS 与鸿蒙 NEXT。

## 实现原理

### 登录方式

`/fanyalogin` 登录（手机号 + 密码），请求前用固定传输密钥做 AES-CBC（`ChaoxingHttpClient.encryptByAES`）。登录会话写入 protobuf DataStore（`proto/datastore.proto` 的 `ChaoxingLoginSession`，含 `phoneNumber`、`password`），密码以密文形式保存，并可通过二维码链接里的 `pwd` 参数传给另一台设备完成代签绑定。网络层 `ChaoxingSignRoute` 拦截器把 `mobilelearn.chaoxing.com` 的请求改写到 `data-xxt.aichaoxing.com` 并补 `Host` 头，失败或 404 时回退原域名，用于规避「网络异常，访问被拒绝」。

### 任务点处理

本仓库不处理课程任务点，只做课堂活动。签到实现分布在 `signer/`：

- **手势签到** `ChaoxingGestureSigner`、**签到码** `ChaoxingPasswordSigner`：把用户提供的手势/签到码原样提交；README 明确「暂不支持破解手势码和签到码」。
- **位置签到** `ChaoxingLocationSigner`：地图选点或收藏地点，提交经纬度与地址，并对坐标做随机偏移。
- **拍照签到** `ChaoxingPhotoSigner`：先上传到超星云盘取 `objectId`，README/更新日志提到会对重复照片做风格化处理以免被教师端识别。
- **二维码签到** `ChaoxingQRCodeSigner`：扫码或相册解析 `enc`（也支持 `id`/`aid`/`c` 参数），持续扫描以应对 10 秒刷新；带位置、人脸时一并提交。
- **群聊签到 / 人脸**：`ChaoxingIMHelper`、`ChaoxingIMListener` 用环信 SDK 拉群内签到活动；`ChaoxingFaceHelper` 复用或下载人脸照片。
- **验证码**：`ChaoxingCaptchaPredictor` + `assets/captcha.ort`（onnxruntime 模型）自动识别图形验证。

## 使用方式

Android 8.0+（`minSdk 26`），从作者 CDN 或 Releases 下载 APK 安装，自带 Stackbricks 自更新。开发需 Android SDK 37、JDK 21，签名依赖 `chaoxingsignfaker.jks` 与 `keystorePassword` 环境变量，Sentry 与 CDN 上传凭据通过 gradle 属性注入（见 `CONTRIBUTING.md`）。

## 目录结构

- `app/src/main/java/.../api/`：协议层，`ChaoxingHttpClient`、`ChaoxingSignHelper`、`ChaoxingActivityHelper`、`ChaoxingFaceHelper`、`ChaoxingIM*`、`ChaoxingCaptchaPredictor`。
- `.../signer/`：六类签到的具体实现。
- `.../screen/`、`.../components/`：Compose 界面（课程列表、二维码、位置、拍照、手势、设置等）。
- `.../entity/`：数据实体；`app/src/main/proto/`：DataStore 与环信 proto。
- `analysis/`：统计图表产物；`webpage/`：项目主页；`gradle/`、`build.gradle`、`AGENTS.md`、`CONTRIBUTING.md`。

## 许可协议

AGPL-3.0。README 另加声明：不欢迎修改代码或名称后二次分发、换皮和商业化。这一限制比 AGPL 本身更严，与 AGPL 允许修改分发存在张力。

## 风险提示

核心功能就是伪造签到：任意位置、复用照片、代他人签到、二维码代扫，均违反平台规则与考勤诚信，属本站方法论明令禁止的范畴。凭据虽以密文保存，但用的是硬编码传输密钥，可逆；二维码分享链接里也带密码密文。应用集成 Sentry，`ChaoxingSignRoute` 在 HTTP 异常时会把响应体（截断 512KB）上报，可能含账号信息。自更新从作者 CDN 拉取，需信任其分发链。AGPL 与作者「禁止换皮分发」的声明需自行权衡。
