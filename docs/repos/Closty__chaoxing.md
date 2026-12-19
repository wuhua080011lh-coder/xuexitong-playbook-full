# Closty/chaoxing

> 用 GitHub Actions 跑的学习通云签到，零服务器

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/Closty/chaoxing |
| Star | 71 |
| 主要语言 | Python（单文件 `cx.py`） |
| 许可协议 | GPL-3.0 |
| 分类 | 签到专项 |
| 本地镜像 | site/repos/Closty__chaoxing/ |

## 项目定位

这是「不用买服务器」思路的代表作：把签到脚本丢进 GitHub Actions，靠 `schedule` 定时器每 5 分钟跑一次，Fork 一下、填几个 Secrets 就能用，签到结果通过 Server 酱推到微信。它基于 `mkdir700/chaoxing_auto_sign` 改写，做的事非常单一——遍历所有课程、抓正在进行的签到活动、按类型调不同接口、推送结果。2020 年的项目，已被归档。

## 实现原理

### 登录方式

`cx.py` 配置区全部从环境变量读：`CHAOXING_USERNAME`、`CHAOXING_PASSWORD`、`CHAOXING_SCHOOL`、`CHAOXING_SERVEROR`、`CHAOXING_SERVER`。`login()` 分两路——填了 `schoolid`（学号登录）就 `POST http://passport2.chaoxing.com/api/login?name=&pwd=&schoolid=&verify=0`，否则 `GET https://passport2.chaoxing.com/api/login?name=&pwd=&schoolid=&verify=0`，**账号密码明文拼进 query string**，读返回 JSON 的 `result` 判成败。Cookie 存到 `cookies.json`（按用户名分键），下次运行先用 `http://i.mooc.chaoxing.com/app/myapps.shtml` 检查是否仍返回 200，失效才重登。

### 任务点处理

只做签到，视频/文档/测验/作业/考试在源码中均无实现。

- **课程列表**：`GET http://mooc1-2.chaoxing.com/visit/interaction`，用一条超长正则从 HTML 里抠出 `courseId`、`classId` 与课程名（依赖固定的 `<li style="position:relative">` 表格结构）。
- **活动发现**：`GET https://mobilelearn.chaoxing.com/widget/pcpick/stu/index?courseId=&jclassId=`，正则匹配 `activeDetail\((.*),2,null\)` 的签到条目，同时抠出方括号里的签到类型文字（如「手势签到」「二维码签到」「位置签到」）。多个课程用 `asyncio.gather` 并发拉取。
- **去重**：`check_activeid()` 把已处理的 `activeid` 追加进 `activeid.txt`，命中则跳过——防止同一活动被重复提交。
- **按类型分发**（`sign_in()`）：
  - 普通签到：`GET https://mobilelearn.chaoxing.com/widget/sign/pcStuSignController/preSign?activeId=&classId=&fid=39037&courseId=`，从返回页 `<title>` 判断是否「签到成功」，从 `<em id="st">` 取签到时间；标题不含「签到成功」则转去拍照签到。
  - 手势：`GET .../pcStuSignController/signIn?courseId=&classId=&activeId=`。
  - 二维码：`GET https://mobilelearn.chaoxing.com/pptSign/stuSignajax`，参数 `activeId`、`uid`、`latitude=-1`、`longitude=-1`、`appType=15`——注意**没有 `enc`**，所以只能签到那些不需要二维码内容的场景。
  - 位置：同一 `stuSignajax`，`address='中国'`、`clientip='0.0.0.0'`、`latitude='-2'`、`ifTiJiao=1`，位置写在代码里，README 教用户自己改这两行。
  - 拍照：`stuSignajax` 带**硬编码的 `objectId='5712278e...'`**，也就是作者上传过的一张纯黑照片，所有人共用同一个 objectId，并不真正上传。
- **推送**：`server_chan_send()` 把「课程名 / 签到时间 / 签到状态」拼成 Markdown 表格，`GET https://sc.ftqq.com/{SCKEY}.send?text=&desp=`。

## 使用方式

Fork 仓库 → Settings → Secrets 添加上述五个变量（`CHAOXING_SCHOOL` 用手机号登录时填 `None`）→ 到 Actions 页点「I understand」启用 → **手动改一次 README 触发首个 commit**（README 特别强调 Fork 仓库的定时任务不会自动跑，必须先手动触发一次）→ 之后每 5 分钟自动执行。定时表达式在 `.github/workflows/*.yml` 的 `cron: '*/5 * * * *'`。也可本地 `python cx.py`（需先 `pip install requests`，并设好环境变量）。

## 目录结构

- `cx.py`：全部逻辑，`AutoSign` 类（登录、Cookie、课程、活动、五种签到）+ `server_chan_send()` + `local_run()`。
- `.github/workflows/*.yml`：Actions 定义，装 `requests` 后执行 `python cx.py`，注入五个 Secret。
- `README.md`：大量配图的分步 Fork 教程。
- `LICENSE`：GPL-3.0 全文。

## 许可协议

GPL-3.0。README 额外列了三条限制：不得商业使用、不得违反当地法规、不得损害他人或集团利益，并写明违反后果自负。

## 风险提示

账号密码以**明文 URL 参数**发给 `passport2.chaoxing.com/api/login`，容易被网关日志、代理与 GitHub Actions 日志留存（本仓库的实现不会打印，但依赖链路不可控）。Cookie 明文写进 `cookies.json` 并 commit 在 Actions 的工作目录里。核心逻辑全靠**正则匹配 HTML 表格结构**，超星改版即失效，这也是仓库被归档的直接原因。`fid=39037` 是写死的学校 ID，非该 fid 的账号签到会失败。每 5 分钟一次的定时签到在 README 里被作者自己警告「已被大量 fork 占用 GitHub 服务器资源」，属于典型的滥用式部署——平台侧与 GitHub 侧都有风险。位置签到伪造 `clientip=0.0.0.0`、拍照签到共用同一个 `objectId`，都是明显的伪造痕迹。
