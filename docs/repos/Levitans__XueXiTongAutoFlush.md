# Levitans/XueXiTongAutoFlush

> 用 Selenium 驱动浏览器的学习通刷课与查题程序

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/Levitans/XueXiTongAutoFlush |
| Star | 116 |
| 主要语言 | Python（依赖 Selenium 3.141.0） |
| 许可协议 | 未声明（仓库无 LICENSE 文件，README 明确「禁止进行任何商业化」） |
| 分类 | 浏览器脚本 |
| 本地镜像 | site/repos/Levitans__XueXiTongAutoFlush/ |

## 项目定位

2021—2022 年写的学习通「挂机助手」，思路和协议脚本完全不同：它启动一个真实的 Chrome，让 Selenium 去点页面上的播放按钮和答案选项，因此天然绕过了 enc 签名、心跳加密这些协议细节。面向的是会用命令行、装得起 Python 3.9 的学生。差异化在于**查题靠三个公开题库接口 + 本地字体解密字典**，并且把每个账号的刷课进度落盘。

## 实现原理

### 登录方式

`package/learn/userinterface.py` 提供三种入口：账号密码登录、二维码登录、历史登录。历史登录从 `user/cookies.json` 读回 Cookie 直接复用浏览器会话；账号密码方式是在真实页面上填表，等于人工登录的可视化版本。没有调用任何登录 API，也就不涉及 `fanyalogin` 的 AES 加密。

### 任务点处理

入口 `faithlearning.py` 是纯菜单（开始学习 / 查找答案 / 用户设置 / 系统设置），任务分派在 `package/learn/task/`：

- **视频**（`task/video.py`）：用 iframe 的 class `ans-attach-online ans-insertvideo-online` 判断是否视频；`finish()` 点 `.vjs-big-play-button`，之后每秒比对 `.vjs-current-time-display` 与 `.vjs-duration-display` 的文本直到相等。**不存在 enc 计算或心跳上报**，进度完全靠浏览器自己播放。播放中每轮尝试 `__answer()` 处理弹题：一版页面从 `.ans-videoquiz-title` 匹配「判断题/单选题」，点 `[type=radio][name=ans-videoquiz-opt][value=true]`；二版读 `.tkTopic_title` 的 `[单选题]/[多选题]/[判断题]`，同样只点 `value=true`，最后点 `.ans-videoquiz-submit`。
- **文档/PPT**（`task/ppt.py`）：README 说「自动识别 PPT 页数以 1 秒一页的速度点击」，实际就是按页点击翻页按钮，没有接口调用。
- **章节测验**（`task/quiz/quiz.py`）：按 `Zy_TItle clearfix` 取题干，用 `【】` 切出题型，只处理单选、多选、判断；选项 class 逐个尝试 `fl after` / `font-cxsecret fl after` / `fl before`，文本经 `decodeSecret.decode()` 还原后再与题库答案比对，点击匹配项。
- **字体混淆**（`task/quiz/no_secret.py`）：抓页面 `<style type="text/css">` 里 `base64,...` 的字体，写成 `temp.ttf` 后用 `fontTools` 转 XML，对每个 `TTGlyph` 的 contour 拼串求 MD5，再拿这份「字形指纹」去查预置字典 `package/font_dict.txt`（字形 MD5 → 真实 Unicode），得到明文。`config.ini` 的 `decode_secret_status` 支持 0 关闭 / 1 强制 / 2 自动判断。
- **查题**（`task/quiz/getanswer.py`）：三个外部接口轮询——`cx.icodef.com/wyn-nb`、`api.julym.com/class/damn.php`、`api.gochati.cn/jsapi.php`，线程池 5 并发，两次请求之间 `random.randint(2,7)` 秒防封。
- **作业**：主菜单里写着「作业（还未完善，暂时不要使用）」，`quiz.py` 注释也说作业页与章节答题差异大，模块不通用。
- **签到**：源码中未见任何签到实现。

## 使用方式

Windows 下双击 `运行程序.cmd`，程序先自检 Python ≥ 3.9，缺依赖会读 `package/requirements.txt` 用阿里云镜像自动 pip 安装（`selenium==3.141.0`、`requests`、`colorama`、`fontTools`）。`package/config.ini` 配浏览器与驱动路径、`no_head`、静音、字体解密策略、查题与点击的随机延时。账号与 Cookie 落盘在 `user/user_data.json`、`user/cookies.json`。

## 目录结构

- `faithlearning.py`：主入口与菜单。
- `package/learn/boot.py`：Python 版本、依赖、配置文件三项自检。
- `package/learn/task/`：`video.py`、`ppt.py`、`audio.py`、`quiz/`（拆卷、字体解密、查题、题型对象）。
- `package/learn/driver/`：Selenium driver 封装与 User-Agent 伪造。
- `package/learn/data_management/`：进度与异常日志的读写。
- `package/learn/school/`：按学校适配的模板（`template.py`/`concreteSchool.py`）。
- `user/`：账号、Cookie、进度存档（运行后生成）。
- `程序更新.cmd`、`运行程序.cmd`：Windows 启动脚本。

## 许可协议

未提供 LICENSE，法律上默认保留全部权利；README 额外声明「本项目禁止进行任何商业化」，作者也声明被官方检测、答题零分等后果自负。

## 风险提示

`user/user_data.json` 与 `user/cookies.json` **明文保存账号密码与 Cookie**，且这两个文件模板已随仓库提交。依赖 Selenium 3.141.0 这个 2020 年的老版本，与新版 Chrome 兼容性差，需要手动配 chromedriver。查题依赖三个第三方公开接口，随时可能失效或返回错误答案；README 自己也写了「答题零分自负」。另外 README 声称「答题……自动填写答案，完成后进行保存」，而 `quiz.py` 的 `__submitOrSave` 已把提交分支整段注释掉，实际只点「保存」（`noSubmit()`），并不会提交测验——这点 README 表述容易误导。仓库最后更新停在 2022 年。
