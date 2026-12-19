# XilyFeAAAA/Chaoxing

> 前后端分离的多账号刷课平台

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/XilyFeAAAA/Chaoxing |
| Star | 50 |
| 主要语言 | Python（后端）/ Vue（前端） |
| 许可协议 | 未声明（仓库无 LICENSE 文件） |
| 分类 | 协议自动化 |
| 本地镜像 | site/repos/XilyFeAAAA__Chaoxing/ |

## 项目定位

把学习通刷课做成「平台」而不是个人脚本：后端用 FastAPI 提供账号、课程、下单、日志接口，前端用 Vue3 提供可视化面板，可绑定多个超星账号、下单后由后台异步跑任务点。作者在 README 里写的动机是「刷课平台成本极低，大部分同学都在被割韭菜」，因此开源一套自用。与单文件脚本的最大差别是引入了 MySQL + Redis + Celery 的工程化结构，适合多用户托管，代价是部署门槛高。

## 实现原理

### 登录方式

- 账号密码：`backend/app/extension/chaoxing/account.py` 的 `pwd_login()`，把密码做 DES 加密（固定密钥，`utils.encrypt_des`）后 `POST https://passport2.chaoxing.com/fanyalogin`，从响应 cookie 拼出会话串存库。
- 扫码：`get_qrcode()` 先 GET `passport2.chaoxing.com/login` 取 `uuid`/`enc`，再请求 `/createqr?uuid=...&fid=-1` 激活，最后由 `qrcode_login()` 轮询 `/getauthstatus`。

### 任务点处理

- 视频：`TaskPoints/media.py`。先 `GET https://mooc1-1.chaoxing.com/ananas/status/{objectid}` 取 `duration`、`dtoken`，再拼心脏跳地址：`reportUrl/{dtoken}?clazzId=&playingTime=&duration=&clipTime=0_{duration}&objectId=&otherInfo=&courseId=&jobid=&userid=&isdrag=&view=pc&enc=&rt=&dtype=Video&_t=`。`enc` 为 MD5(`[clazzId][userid][jobid][objectid][playingTime*1000][d_yHJ!$pdA~5][duration*1000][0_duration]`)。`isdrag` 用 4（直接完成）、3（起点）、0（心跳），心跳每 59.8 秒一次，返回 `isPassed` 即结束。
- 文档 / 阅读 / 图书 / 直播：`TaskPoints/document.py`、`read.py`、`book.py`、`live.py` 各自上报；直播走 `zhibo.chaoxing.com/saveTimePc`，状态取 `ananas/live/liveinfo`。
- 章节测验与作业：`TaskPoints/quiz.py`、`homework.py`。取卷后先过字体反爬——`decoder.py` 从 HTML 的 base64 字体里读 glyf 数据，用 sha1+md5 与内置 `asset/font-1.pkl`、`font-2.pkl` 做字形比对还原汉字；答案由 `Searcher/SearcherManager` 依次问多个题库（enncy、every、heibook、aidian、wanneng、cx、gpt），覆盖率不足时只调用 `temp_commit` 暂存，凑齐才 `precommit_form`（`work/validate`）+ `commit_form`。
- 签到：`extension/chaoxing/sign.py` 是只有注释的空文件，未实现；README 的 TODO 也把「签到」「自动考试」列为待办。

## 使用方式

后端 `pip install -r backend/requirements.txt`，先起 Redis 与 MySQL 并在 `app/core/config/__init__.py` 里改连接串，跑 `create_db.py` 建表，再 `python main.py`；前端 `npm install && npm run dev`（Vite）。题库 token 需填在 `app/common/constants.py` 的 `ENNCY_TOKEN` 等常量里。

## 目录结构

- `backend/main.py`、`create_db.py`：FastAPI 入口与建表脚本。
- `backend/app/api/endpoints/`：auth、user、chaoxing、admin、rbac 等路由。
- `backend/app/extension/chaoxing/`：协议层（account / course / homework / Searcher / TaskPoints / decoder）。
- `backend/app/core/`：配置、DB、鉴权依赖、限流、中间件。
- `backend/app/models/`：账号、课程、订单、日志 ORM。
- `frontend/`：Vue3 + Vite + Pinia + Element Plus 面板；`pictures/`：README 截图。

## 许可协议

仓库没有任何 LICENSE 文件，视为未授权：默认保留所有权利，他人不能合法复制、修改或再分发，商用更不行。README 也未补充授权声明。

## 风险提示

平台化设计意味着会集中存放大量他人账号，`models/account.py` 与数据库里是明文/可逆的登录凭据，一旦部署暴露就是批量泄露。默认配置项（MySQL 口令、`SECRET_KEY`）是写死的开发值，直接上线等于裸奔。必须自备多家题库 token，题目文本外发。后端还带订单、RBAC 与 Celery，属于「代刷服务」形态，法律与校规风险明显高于单机脚本。日志目录里残留 2023 年的运行日志，项目基本停更，接口很可能已失效。
