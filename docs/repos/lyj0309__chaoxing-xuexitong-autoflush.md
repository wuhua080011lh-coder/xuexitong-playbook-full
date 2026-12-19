# lyj0309/chaoxing-xuexitong-autoflush

> Node.js 命令行刷课器，含视频伪心跳与自建题库

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/lyj0309/chaoxing-xuexitong-autoflush |
| Star | 106 |
| 主要语言 | JavaScript（Node.js，`cheerio` + `node-fetch`） |
| 许可协议 | `package.json` 写 MIT，但仓库无 LICENSE 文件 |
| 分类 | 协议自动化 |
| 本地镜像 | site/repos/lyj0309__chaoxing-xuexitong-autoflush/ |

## 项目定位

这是一份**纯协议实现**的刷课器：不开浏览器，用 Cookie 直接打 `mooc1-1.chaoxing.com` 的接口，自己算 `enc`、自己伪造播放进度。它是 RainySY 那版的「重建」分支（readme 末尾明确致谢并说明原作者停更），差异主要有三处：换成 `passport2-api.chaoxing.com` 的快速登录接口、加了 `config.json` 无交互模式、以及新增了一个 P2P 题库服务用于自动过章节测验。仓库已被作者归档。

## 实现原理

### 登录方式

`loginer.js` 走两条路：首选 `GET https://passport2-api.chaoxing.com/v11/loginregister?uname=<手机号>&code=<密码>`，返回 `status` 为真即成功；失败则回退 `POST cxlogin`（`pid=-1&fid=9136&fidName=超星个人网&isCheckNumCode=1&uname=&password=&numcode=`），验证码图片从 `num/code` 拉下来存成 `verifycode.jpg` 让人工输入。成功后只保留 `vc3`、`_uid`、`_d` 三个 Cookie 组成请求头。

### 任务点处理

- **课程与章节**：`courselist.js`/`course.js` 先 `mycourse/studentstudycourselist?courseId=&clazzid=` 用 cheerio 解析 `h3/h4/h5` 三级章节树，再 `mycourse/studentstudyAjax` 进入章节，逐页拉 `knowledge/cards?clazzid=&courseid=&knowledgeid=&num=N`，用字符串截取 `   mArg = ` 到 `;\n}catch(e){` 之间取出 JSON，读 `attachments` 与 `defaults.reportUrl`。**判定未完成的依据就是 `job.job` 是否存在**。
- **视频**（`player.js`）：先 `ananas/status/{objectId}?k=9790&flag=normal` 拿 `duration` 与 `dtoken`；`duration` 为空就判为视频失效直接跳过。之后不真播放，而是在事件循环里每 100ms 让 `progress += speed * 100` 毫秒，每满 60 秒（`reportTimeInterval`）上报一次，播完时以 `isdrag=4` 再报一次，若返回 `isPassed=true` 立即结束。
- **enc 计算**（`logger.js` 的 `encode`）：明文为 `[clazzId][userid][jobid][objectId][current毫秒][d_yHJ!$pdA~5][duration毫秒][0_duration]`，MD5 取十六进制。上报地址是 `{reportUrl}/{dtoken}?clazzId=&playingTime=&duration=&clipTime=0_&objectId=&otherInfo=&jobid=&userid=&isdrag=&view=pc&enc=&rt=0.9&dtype=Video`。这就是学习通视频心跳的经典签名方案，作者在注释里把 magicCode 与字段含义都写清了。
- **章节测验**（`work/testList.js`）：先 `api/work?api=1&workId=&jobid=&needRedirect=true&knowledgeid=&ut=s&clazzId=&enc=` 取卷，解析 `#form1` 里 `enc_work`、`totalQuestionNum`、`workAnswerId` 等隐藏字段；按 `【单选题】/【填空题】/【判断题】/【简答题】/【多选题】` 判题型，分别构造 `answer{n}`/`answertype{n}`/`tiankongsize{n}`。提交打 `work/addStudentWorkNew?_classId=&courseid=&token={enc_work}&totalQuestionNum=&ua=pc&formType=post&saveStatus=1&version=1`。
- **题库**：`bank/quesbank.js` 连的是作者自建的 `http://quesbank.math.cat:6060/`，`bank/downloadBase64` 按题干批量取答案，`bank/uploadBase64` 把「已完成且答对」的题回传，构成人人为我式的共享题库。源码注释说明「题目选项被老师随机打乱」的情况暂时没处理。
- **文档与签到**：源码中未见文档任务点上报，也完全没有签到逻辑。

## 使用方式

`git clone` 后 `npm install && npm start`；也可 `docker build -t chaoxing .` 再 `docker run -v ${PWD}/config.json:/app/config.json -it chaoxing`。`config.example.json` 里 `uname`/`password` 是唯一必填项，另有 `speed`（默认 2 倍速）、`test`（是否自动过测验）、`pick`/`pickinfos`（课程筛选，程序首次运行会把全部课程写入该字段，之后只刷 `picked=true` 的）。不写配置文件则全部交互式输入。依赖 Node 与 `cheerio`、`node-fetch@2`、`tough-cookie`、`prompts`、`tty-table` 等。

## 目录结构

- `main.js`：入口，登录 → 选课 → 交给 `courseTask`。
- `loginer.js`：快速登录 + 验证码回退登录，裁剪出 `vc3/_uid/_d`。
- `net.js`：`node-fetch` + `tough-cookie` 的极简 HTTP 封装，固定 PC Chrome UA 与 Referer。
- `course.js` / `courselist.js` / `coursepicker.js`：章节树、课程列表与选课交互。
- `chapterTask.js` / `jobTask.js`：章节级、任务点级调度循环。
- `player.js` / `logger.js`：视频进度模拟与 enc 心跳上报。
- `work/testList.js`：测验取卷、判题、提交。
- `bank/quesbank.js`：外部 P2P 题库读写。
- `config.example.json`、`Dockerfile`、`android.sh`：配置样例与部署脚本。

## 许可协议

`package.json` 声明 MIT，但仓库未附 LICENSE 文件，严格说授权状态不完整；readme 只写「仅供学习研究程序工程原理」。使用前建议按 MIT 理解但自行承担风险。

## 风险提示

仓库已归档（最后更新 2022-06），接口路径大量依赖老版 `mooc1-1` 页面结构与 `mArg` 字符串定位，现在多半已失效。`config.json` 明文存放手机号与密码。题库指向作者个人域名 `quesbank.math.cat`（HTTP 明文），既会把你的题干上传，也可能被中间人篡改答案。`speed` 直接乘进模拟时间，16 倍速在 `debug()` 里是写死的默认值，配合秒刷进度极易触发风控；README 也承认会连上锁章节一起刷。
