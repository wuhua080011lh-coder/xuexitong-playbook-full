# ziweni/ChaoXing

> 手机端接口自助刷课的小脚本

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/ziweni/ChaoXing |
| Star | 19 |
| 主要语言 | Python |
| 许可协议 | GPL-2.0（LICENSE 为 GPLv2 全文） |
| 分类 | 协议自动化 |
| 本地镜像 | site/repos/ziweni__ChaoXing/ |

## 项目定位

早期的一版「手机端协议」刷课程序：用 iOS 学习通客户端的 User-Agent 调 `passport2-api` 免验证码登录，再沿 `gas`/`knowledge` 系列接口拉课程目录与任务点，只完成视频与文档两类任务点。代码只有四个文件、不足千行，是理解「移动端接口比网页端宽松」这一思路的合适样本。README 很短，连仓库地址都指向据以派生的上游项目。

## 实现原理

### 登录方式

- 首选移动端免码登录：`ChaoXing.login_m()`，`GET https://passport2-api.chaoxing.com/v11/loginregister?code=<密码>&cx_xxt_passport=json&uname=<账号>&loginType=1&roleSelect=true`，读 `status` 判断成败。
- 备选网页登录：`login()` 请求 `http://passport2.chaoxing.com/login`，密码做 Base64（不是加密），带 `numcode` 图形验证码（`getCode()` 从 `passport2.chaoxing.com/num/code` 下载图片）。
- 登录态：`cookies.json` 缓存，`saveCookies: true` 时写入；启动先读缓存并用 `sso.chaoxing.com/apis/login/userLogin4Uname.do` 验证有效性。
- 全局 UA 伪装成 `ChaoXingStudy/ChaoXingStudy_3_4.4_ios_phone...`。

### 任务点处理

- 课程与目录：`get_course_list()` 用 `mooc1-api.chaoxing.com/mycourse/backclazzdata?view=json&rss=1`；`get_course_cata()` 用 `gas/clazz?...&fields=...knowledge.fields(...)`，再 `job/myjobsnodesmap` 取每章剩余任务点。
- 任务点判定：`get_task_page_level()` 从 `mooc1-api.chaoxing.com/knowledge/cards?...&isPhone=1` 抠出 `mArg`，用 `finish = not ("job" in item4 and item4["job"])` 判断是否已完成。
- 视频：`update_log_video()` 组装 `reportUrl/{dtoken}?clazzId=&playingTime=&duration=&clipTime=0_duration&objectId=&otherInfo=&jobid=&userid=&isdrag=0&view=pc&enc=&rt=0.9&dtype=Video&_t=`，`enc` 为 MD5(`[clazzId][userid][jobId][objectId][playingTime*1000][d_yHJ!$pdA~5][duration*1000][0_duration]`)；`main.py` 以 30 秒为步长循环上报，播完最后一段才 `break`，并配 `alive_progress` 进度条。
- 文档：`updata_log_ppt()` 直接 `GET https://mooc1-1.chaoxing.com/ananas/job/document?jobid=&knowledgeid=&courseid=&clazzid=&jtoken=&_dc=`。
- 章节测验：识别到 `type == "workid"` 后直接打印「已自动跳过」。
- 作业 / 考试 / 签到：均未实现。

## 使用方式

要求 Python 3.8（README 特意加粗提醒）。`cp config.default.yml config.yml` 后填 `member.user` / `member.pass`，`pip3 install -r requirements.txt`，然后：

```bash
python3 main.py            # 交互式：先列课程再输序号
python3 main.py --list     # 只列课程
python3 main.py --id 3     # 直接刷第 3 门
```

## 目录结构

- `ChaoXing.py`：协议类（登录、用户信息、课程列表、目录、任务分页、视频/文档上报）。
- `main.py`：命令行入口与 `eachProcessList()` 任务循环。
- `Util.py`：时间戳、字符串拼接、课程列表与目录树打印。
- `config.default.yml`：账号、Cookie 缓存开关，以及一段未被使用的「学小易」配置。

## 许可协议

GPL-2.0（LICENSE 为 GPLv2 全文）。README 加了「仅供学习参考、禁止商业或违法犯罪用途、请于 24 小时内删除」的免责声明，但这不构成法律上的额外许可条款。

## 风险提示

`config.yml` 明文存账号密码；捷径登录把密码以查询串形式放进 URL（`?code=`），会留在代理与日志里。代码里写死了平台级 `token` 与 DES 固定密钥，属于容易被平台识别的特征。值得注意的不一致：`config.default.yml` 里配有「学小易搜题 App 的账号」区块（`store.user` / `store.pass`），但 `main.py`、`ChaoXing.py` 全文没有任何读取该配置的代码，即搜题功能并未实现，别照着配置以为能自动答题。脚本仅适配旧版 iOS 接口与 `mooc1-api`，随时可能失效；`--id` 与课程序号的映射依赖接口返回顺序，课程增减后容易点错课程。
