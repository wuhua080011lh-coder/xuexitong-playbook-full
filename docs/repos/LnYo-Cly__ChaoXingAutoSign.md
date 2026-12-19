# LnYo-Cly/ChaoXingAutoSign

> GitHub Actions 定时签到脚本

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/LnYo-Cly/ChaoXingAutoSign |
| Star | 210 |
| 主要语言 | Python |
| 许可协议 | 未声明（仓库内无 LICENSE 文件） |
| 分类 | 签到专项 |
| 本地镜像 | site/repos/LnYo-Cly__ChaoXingAutoSign/ |

## 项目定位

两个文件的极简签到脚本：登录、抓课程列表、逐个课程看有没有进行中的签到活动、有就提交，最后用 Server酱或 Telegram 机器人推送结果。它是「原作者停更后被人修登录模块」的二次维护版，作者自己说明手上没有课程，签到链路是否正确未被验证。设计取向是交给 GitHub Actions 定时跑，凭据全走仓库 Secrets。

## 实现原理

### 登录方式

账号密码。`login.py` 里的 `Login.encrypt()` 用 AES-CBC（密钥 `u2oh6Vu^HWe4_AES`，IV 同密钥）加 PKCS7 风格填充，再 base64；`AutoSign.login()` 把加密后的用户名与密码 POST 到 `http://passport2.chaoxing.com/fanyalogin`（`fid=-1`、`refer=http%253A%252F%252Fi.chaoxing.com`、`t=true`、`forbidotherlogin=0`）。Cookie 落地到同目录 `cookies.json`，下次优先复用；`course_dict` 为空则判定 Cookie 过期，删文件重登。

### 任务点处理

- 课程列表：`http://mooc1-2.chaoxing.com/visit/courses`，xpath 取 `li[@class='courseItem curFile']`，存课程名与形如 `...courseid=&clazzid=` 的链接。
- 签到活动发现：把课程链接改写成 `https://mobilelearn.chaoxing.com/widget/pcpick/stu/index?courseId=&jclassId=`，从返回页的 `div/@onclick` 里正则抠出 `activeDetail(<aid>,`，每个 aid 视为一个活动。
- enc 获取：`https://mobilelearn.chaoxing.com/v2/apis/sign/refreshQRCode?activeId=<aid>`，取 JSON 里的 `data.enc`，为 `null` 时留空。
- 提交：`https://mobilelearn.chaoxing.com/pptSign/stuSignajax?activeId=&clientip=&latitude=-1&longitude=-1&appType=15&fid=0&enc=&address=`，返回含「非签到活动」则跳过，`success` / `您已签到过了` 分别推送不同文案。
- 推送：`https://sctapi.ftqq.com/<key>.send`（Server酱）、`https://api.telegram.org/bot<token>/sendMessage`。
- 视频、文档、章节测验、作业/考试：README 未说明，源码中未见实现。
- 位置签到：脚本只把 `ADDRESS` 原样带进 `address` 参数，经纬度硬编码为 `-1`，并非真正的坐标定位。

## 使用方式

1. 在仓库 `Settings → Secrets` 里配置 `USERNAME`、`PASSWORD`，可选 `SENDKEY`（Server酱）、`TGCHATID`、`BOTTOKEN`、`ADDRESS`；
2. 启用 Actions，打开 `.github/workflows/main.yml` 里被注释的 `schedule`，`cron: '*/5 * * * *'` 即每 5 分钟跑一次（默认是关闭的，只能手动 dispatch）；
3. 本地运行需要 `pycryptodome`、`lxml`、`requests`，并自行 `export` 上述环境变量。

## 目录结构

- `login.py`：AES 加密与 `Login.get_information()`，只负责把账号密码变成加密串。
- `AutoSign.py`：`login()`、`getclass()`、`qiandao()`、`push()` 四个函数 + `__main__` 流程。
- `.github/workflows/main.yml`：Actions 定义，注入 Secrets 后 `pip install lxml` 再运行脚本。
- `requirements.txt`：只列了 `pycryptodome`（`lxml`、`requests` 靠工作流或环境自带）。

## 许可协议

仓库内无 LICENSE 文件，属未声明状态，保留所有权利，不可再分发或商用。README 也没有任何许可声明或免责条款。

## 风险提示

- README 与代码明显不一致：README 说「enc 已不能从接口直接获得，需要自己手填」，代码实际在调 `refreshQRCode` 接口自动取 `enc`；README 说 `sleepTime` 从环境变量读，代码里是硬编码 `sleepTime = 10`；README 的环境变量名写作 `ADDRSS`，代码读的是 `ADDRESS`；代码还会读 README 未提及的 `TGCHATID`、`BOTTOKEN`。
- 作者自述「原作者已不更新，我改了登录模块，但没有课程可以验证签到是否正常」——即核心链路未经验证，随时可能整段失效。
- 把账号密码放进 GitHub Secrets 由第三方 CI 定时执行，等于把凭据长期托管在云端；`cookies.json` 也会明文落盘。
- 每 5 分钟高频请求、`latitude/longitude` 固定 `-1`，容易被风控识别；无 LICENSE 也意味着不可合法二次分发。
