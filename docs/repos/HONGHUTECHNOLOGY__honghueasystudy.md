# HONGHUTECHNOLOGY/honghueasystudy

> 桌面端 + 浏览器扩展的多平台网课助手

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/HONGHUTECHNOLOGY/honghueasystudy |
| Star | 36 |
| 主要语言 | JavaScript / TypeScript（Electron + MV3 扩展） |
| 许可协议 | MIT |
| 分类 | 桌面客户端 |
| 本地镜像 | site/repos/HONGHUTECHNOLOGY__honghueasystudy/ |

## 项目定位

「鸿鹄易学」是一套双形态产品：Chrome MV3 扩展负责页面内自动刷课与 AI 答题，Electron 桌面端在此之上提供浏览器多开、定时任务、手机远程控制台、超星签到助手与蓝牙打卡。定位明显比个人脚本重——README 用「功能对比表」强调桌面端能做而扩展做不到的部分（签到、蓝牙、无人值守）。覆盖平台除了超星，还有智慧树、职教云、雨课堂、中国大学 MOOC、U 校园、讯飞智课等。

## 实现原理

### 登录方式

- 扩展：`extension/manifest.json` 以 `all_frames: true`、`world: "ISOLATED"` 注入 `content/bridge-key.js` + `content/isolated.js`，真正的业务逻辑在 `content/main-world.js`（约 1.87MB 构建产物）；`permissions` 含 `userScripts`、`scripting`、`tabs`，`host_permissions` 为 `*://*/*`。
- 桌面端：用 `playwright-core` 驱动浏览器。`scripts/automation/wk/cx.ts` 里有两个登录脚本——「学校/单位」走 `#inputunitname` + `#uname` + `#password`（注释说明新版页面 fid 固定 -1 即可，不必查学校接口），手机号走 `CXPhoneLoginScript`；验证码交给 `breakSliderVerify` / `breakVerifyCode`（本地 OCR 接口 `ocrApiUrl`）。
- 签到模块独立取 cookie：`scripts/automation/wk/signin.ts` 读 `_uid`/`_d`/`vc3`/`fid` 组装 `ChaoxingCookies`，不负责输入账号密码。

### 任务点处理

- 超星签到：`signin/core/api.ts` 列全了接口——`mobilelearn.chaoxing.com/v2/apis/active/student/activelist`（活动列表）、`getPPTActiveInfo`（活动详情）、`newsign/preSign`（预签）、`pptSign/analysis` 与 `analysis2`（位置鉴权）、`pptSign/stuSignajax`（提交）；群聊签到另走 `sign/preStuSign` 与 `sign/stuSignajax`，拍照签到图片先上传 `pan-yz.chaoxing.com/upload`。
- 签到类型：`signin/core/sign.ts` 覆盖普通、手势、签到码（`general_sign`）、位置（多地址逐个重试）、拍照、二维码（需 `enc`，群聊二维码要求人工）。登录态接口 `passport2.chaoxing.com/fanyalogin`、`/mooc/accountManage`，课程列表 `mooc1-1.chaoxing.com/visit/courselistdata`。
- 视频与答题：由扩展侧完成。`packages/core/src/core/` 提供题型处理器（`single.ts`、`multiple.ts`、`judgement.ts`、`completion.ts`）与 `answer.wrapper.handler.ts`，`question-images.ts` 支持图片题干、`web-search.ts` 支持联网搜题；`packages/easy-us/` 是注入式 UI 面板（浮窗、设置、自定义窗口）。
- 蓝牙打卡：`honghueasystudy_desktop/packages/app/src/bluetooth/`，模拟 iBeacon / Eddystone-UID / Eddystone-URL / AltBeacon 与自定义 AD 数据段；Windows 用 WinRT 广播发布者（`hhble.exe`，缺失时用 PowerShell 现编 C#），macOS 用 CoreBluetooth，Linux 用 BlueZ `LEAdvertisement1`。
- 视频上报细节（enc、心跳参数）在本仓库以打包产物形式存在，不逐帧核对，故不展开。

## 使用方式

从 Release 装安装包（Linux 推荐 AppImage），或源码构建：`pnpm install`、`pnpm build:ext`（产物在 `extension/`）、`pnpm build:desktop`；调试用 `pnpm -C honghueasystudy_desktop dev`。仅用扩展也可手动加载 `extension/` 目录（开开发者模式）。桌面端配置经 AES-256-GCM 加密落盘，密钥存系统密钥链。

## 目录结构

- `extension/`：MV3 构建产物（manifest、background、content 脚本）。
- `packages/core/`：答题核心（题型、搜题、图片题干、worker）。
- `packages/easy-us/`：注入式脚本 UI 组件库。
- `honghueasystudy_desktop/`：Electron 主程序（`signin/` 签到、`scripts/automation/wk/` 各平台自动化、`bluetooth/`）。
- `website/`、`icon/`、`spec/`、`scripts/`、`tests/`。

## 许可协议

MIT（根目录 LICENSE 为 MIT 全文）。README 未附额外商用限制，但各平台用户协议与校规仍是硬约束。

## 风险提示

扩展申请了 `*://*/*` 主机权限与 `userScripts`，等同于可读改任意站点，安装前应自行审计构建产物（`main-world.js` 体积大且非可读源码）。蓝牙打卡是伪造考勤信标，性质上属于作弊，不属于「自动化学习」。签到、远程控制台、多开都依赖玩家的真实账号，一旦被风控可能牵连课程成绩。桌面端会释放并自动升级扩展，供应链与更新通道值得关注。
