# chettoy/FxxkStar

> 学习通 API + 命令行客户端的 Python 实现

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/chettoy/FxxkStar |
| Star | 66 |
| 主要语言 | Python（3.10+） |
| 许可协议 | AGPL-3.0 |
| 分类 | 协议自动化 |
| 本地镜像 | site/repos/chettoy__FxxkStar/ |

## 项目定位

FxxkStar 的自我定位不是「刷课脚本」而是「API + 非官方客户端」：它把学习通网页端新版协议和安卓端 SDK 协议封装成一组可复用的类（`MyAgent`、`FxxkStar`、`ActiveModule`、`SignInModule`、各 `*Module`），再提供一个交互式 CLI 做演示。作者明确区分了「测试版」与「学习版」：测试版（即本仓库）能自动签到、自动看完全部视频、自动做完课后题，但作者说「无法达到学习效果」；只同步已学进度、只看已完成题目的「学习版」需要赞助获得。这种把「合规版」做成付费分发的设计，在同批仓库里很少见。

## 实现原理

### 登录方式

`FxxkStar.sign_in()` 打 `https://passport2.chaoxing.com/fanyalogin`，表单 `fid=-1&uname=<手机号>&password=<密文>&refer=https%3A%2F%2Fi.chaoxing.com&t=true&forbidotherlogin=0&validate=`。**只有密码加密**：`encrypt_by_DES()` 用 `DES.MODE_ECB` + PKCS7，密钥是 `u2oh6Vu^`（8 字节，注意与其他项目里 AES 用的 `u2oh6Vu^HWe4_AES` 不是同一个东西），输出 hex。成功后从响应 Cookie 取 `_uid` 并写入 `MyAgent` 的 CookieJar；状态可落盘（`save_state`）。域名可配：`cx_home_path` / `cx_mooc1_path` / `cx_mooc2_path`，注释里给了 `*.mooc.whu.edu.cn` 这类校内部署的例子。

### 任务点处理

- **章节与附件**：`load_chapter()` 走 `read_cardcount()` 分页取 `knowledge/cards`，解析出 `attachments`，按 `module_type` 分派到 `VideoModule` / `DocumentModule` / `LiveModule` / `WorkModule`。
- **视频**（`VideoModule`）：先 `ananas/status/{objectId}?k=1606&flag=normal` 拿 `status`（`success`/`waiting`/`failed`）、`duration`、`dtoken`。`encode_enc()` 拼 `[clazzId][userid][jobid][objectId][playingMs][d_yHJ!$pdA~5][durationMs][0_duration]` 求 MD5；`gen_report_url()` 把 `dtoken`、`playingTime`、`duration`、`clipTime=0_duration`、`objectId`、`otherInfo`、`jobid`、`userid`、`isdrag`、`view=pc`、`enc`、`rt=0.9`、`dtype=Video`、`_t` 拼进 `defaults.reportUrl`。CLI 里会问「Sync video progress? (y/n)」，只同步用户已看过的进度。
- **文档**（`DocumentModule`）：先查 `ananas/status/{objectId}` 的 `status == success`，再 `GET /ananas/job/document?jobid=&knowledgeid=&courseid=&clazzid=&jtoken=` 上报完成，Referer 伪造为 `ananas/modules/pdf/index.html`。
- **直播回放**（`LiveModule`）：拼 `enc`、`utenc`、`livesetenc`、`livedragenc`、`liveswdsenc` 等一串直播专用参数。
- **章节测验/作业**（`WorkModule`）：取卷后由一个独立的 `CxUncovering` 类做字体还原——它把页面 `url('data:application/font-ttf;base64,...')` 解出来存成 `tmp.ttf`，`fontTools` 转 XML，对每个 `TTGlyph` 的子节点序列求 MD5，查内置的 `glyph_map`（zstd 压缩的 JSON，约 640 KB）得到真实码位，最后直接对 HTML 做字符串替换。`glyph_map` 由仓库里的 `思源黑体.ttf` + Unicode 13 的 `Equivalent-UnifiedIdeograph` 表离线生成（`CxUncovering.prepare()`），并对 `uni312A→uni4E07`、`uni312C→uni5E7F` 两个已知混淆做了硬编码修正。配置项 `experimental_fix_fonts` 可切换到 OCR 路径（依赖 `pytesseract`）。答案提交打 `POST /work/addStudentWorkNew?_classId=&courseid=&token={enc_work}&totalQuestionNum=&...`。
- **签到**（`SignInModule`）：`load_active_info()` + `load_attend_info()` 读 `otherId`（2 二维码 / 3 手势 / 4 位置 / 5 签到码）与考勤状态，然后 `deal_sign_in()` **只在 `otherId == 0 && ifphoto == 0` 时调 `/v2/apis/sign/signIn?activeId=`**；其他类型只打印一行「QR code sign in / Gesture sign in…」不执行。也就是说以代码为准，只实现了普通签到。

## 使用方式

要求 Python 3.10+，`pip install -r requirements.txt`（`beautifulsoup4`、`Brotli`、`cryptography`、`fonttools`、`lxml`、`pycryptodome`、`requests`、`urllib3`、`zstandard`；OCR 另需 `pytesseract`）。运行 `python fxxkstar.py`，交互式输入手机号与密码，然后按序号选课程、选章节。Windows 建议用 Windows Terminal。`G_CONFIG` 里可开 `debug`、`video_only_mode`、`work_only_mode`、`auto_review_mode`、`save_paper_to_file`、`auto_submit_work`、`test`，并控制 `save_state` 与缓存策略。

## 目录结构

- `fxxkstar.py`：全部实现（约 2900 行）——`MyAgent`（Cookie/请求）、`FxxkStar`（登录、课程、章节）、`ActiveModule`、`SignInModule`、`CxUncovering`（字体还原）、`AttachmentModule` 及 `Video/Document/Live/Work` 各 `*Module`。
- `glyph_map`：zstd 压缩的字形指纹→码位映射表。
- `images/`：CLI 截图。
- `requirements.txt`、`LICENSE`：依赖与 AGPL-3.0 全文。

## 许可协议

AGPL-3.0，允许商用与再分发，但修改版本若对外提供网络服务也须开源。README 里的功能表把「学习版」标为「赞助获得」，即部分能力并未随 AGPL 代码发布。

## 风险提示

登录密码用固定 DES 密钥加密，等同于明文传输保护级别很低，且账号密码通过 `getpass` 在终端输入。字体还原依赖离线生成的 `glyph_map`，学习通一旦更换字体子集或字形扰动策略就会失效，需要重新生成映射。签到只覆盖普通签到，二维码/手势/位置/拍照都只打印不执行——README 的「自动签到」容易被读成全部类型。仓库最后更新停在 2022-11，`k=1606`、`ananas/modules/*/index.html?v=2022-*` 这类版本号参数都是硬编码的。作者把「能达到学习效果」的版本做成赞助分发，本身就是对这类工具合规性的一个注脚。
