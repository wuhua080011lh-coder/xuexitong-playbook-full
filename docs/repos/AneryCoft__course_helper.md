# AneryCoft/course_helper

> 学习通与雨课堂课堂互动客户端

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/AneryCoft/course_helper |
| Star | 720 |
| 主要语言 | Dart（Flutter） |
| 许可协议 | GPL-3.0（LICENSE 为 GPLv3 全文） |
| 分类 | 签到专项 |
| 本地镜像 | site/repos/AneryCoft__course_helper/ |

## 项目定位

一个 Flutter 写的手机客户端，同时管理学习通与雨课堂（含长江雨课堂）两套课程体系。它不做刷课，专注课堂内的高频操作：签到、选人、主题讨论、评分、投票、问卷、随堂练习，以及雨课堂的动态二维码签到、PPT 展示与课堂答题。README 用截图表格呈现四大页面，功能勾选表里只有「作业」未完成。

## 实现原理

### 登录方式

- 学习通：`lib/api/login.dart` 走网页登录 + 短信验证，验证码用腾讯验证码组件（`flutter_tencent_captcha` 走作者自己的 git fork）。
- 多账号：`lib/session/account.dart` 与 `lib/session/cookie.dart` 管理账号与 cookie 池，`sqflite` 持久化。
- 加密：`lib/utils/encrypt.dart` 内置多组固定常量密钥，分别用于网页登录、APP 登录、发验证码、设备指纹、IM 密码解密；实现 AES-CBC/ECB（`encrypt` + `pointycastle`）、3DES-ECB 解密、RSA 分段加解密。请求统一追加 `_c_0_`、`token`、`_time`，并计算 `inf_enc = md5(queryString + "&DESKey=...")`；设备指纹 `getDeviceCode()` 用随机 UUID 再 AES-ECB 生成，等同伪造 OAID。

### 任务点处理

本仓库不碰课程任务点，只处理课堂活动：

- **签到**（`lib/api/sign_in.dart`）：`normalSign` / `qrCodeSign` 打 `https://mobilelearn.chaoxing.com/pptSign/stuSignajax`，参数含 `activeId`、`uid`、`enc`、`enc2`、`validate`、`objectId`（拍照）、地址与经纬度；签到码先 `widget/sign/pcStuSignController/checkSignCode` 校验；群聊签到走 `/sign/stuSignajax` 与 `/sign/signReceipt2`；另有 `getSignDetail`、`getAttendInfo`。
- **随堂练习 / 投票 / 问卷**（`lib/api/quiz.dart`）：`pptTestPaperStu/checkActiveStatus`、`v2/apis/studentQuestion/doQuestionAnswering`、`pptTestPaperStu/answerReceipt`、`v2/apis/quiz/quizDetail`、`widget/quickvote/doQuestion`、`v2/apis/studentQuestion/doQuestion`。
- **选人 / 讨论 / 评分**：`pick.dart`、`topic_discuss.dart`、`evaluate.dart`。
- **雨课堂**（`lib/platform.dart`、`lib/api/api_service.dart`）：区分 `yuketang`/`pro`/`changjiang`/`huanghe` 四个域名，动态二维码签到走 `/api/v3/lesson/check-in/dynamic-qr-code`，直播与课堂状态用 `wss://*/wsapp/`；`lib/pages/presentation/` 实现 PPT 浏览、时间轴与课堂答题。
- **IM**：`lib/push/easemob.dart` 用 `im_flutter_sdk`（环信）接收群消息，触发签到提醒与群签到列表。

## 使用方式

Flutter 3.41 / Dart 3.11；`flutter pub get` 后按平台构建。Android 直接用 Release 安装包；iOS 未签名需自行签名；Windows 与 HarmonyOS 需自行构建（README 指出 Windows 扫码等功能不可用）。百度地图相关功能依赖 `flutter_baidu_mapapi_*` 与 `flutter_bmflocation`，需自备地图 key。

## 目录结构

- `lib/api/`：协议层，含 `api_service.dart`（域名与公共参数）、`sign_in.dart`、`quiz.dart`、`login.dart`、`face.dart`、`image.dart`、`captcha.dart`、`map_tencent.dart`。
- `lib/pages/`：`accounts.dart`、`courses/`、`actives/`（投票、问卷、评分、选人、讨论）、`presentation/`、`push/`、`widget/`。
- `lib/session/`、`lib/models/`、`lib/setting/`、`lib/push/`、`lib/utils/`。
- `android/`、`ios/`、`images/`、`test/`、`pubspec.yaml`、`AGENTS.md`、`CONTRIBUTING.md`。

## 许可协议

GPL-3.0。README 补充：可以自由使用、修改、分发，但任何分发（含提供二进制、托管源码、作为服务运行）都必须同时提供完整对应源码并保留原始版权声明。

## 风险提示

内置多组平台常量密钥，并实现了设备指纹伪造、随机坐标、照片/人脸复用，功能本身即绕过考勤真实性。`AGENTS.md` 明确限制 AI 贡献、核心协议 `lib/api/` 不接受 AI 生成代码，说明协议层被视为高可信资产，改动风险高。多账号切换意味着一台设备上集中保存多人凭据；`flutter_tencent_captcha` 用的是个人 git fork，供应链需谨慎。GPL 传染性强，二次分发必须开源。
